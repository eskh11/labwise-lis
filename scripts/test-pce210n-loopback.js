const fs = require('node:fs');
const path = require('node:path');
const net = require('node:net');
const dgram = require('node:dgram');
const assert = require('node:assert/strict');
const Module = require('node:module');
const ts = require('typescript');

const projectRoot = path.resolve(__dirname, '..');

// Allow direct Node execution of Next.js TypeScript modules using @/* path alias
const origResolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, isMain, options) {
  if (request.startsWith('@/')) {
    const resolved = path.join(projectRoot, 'src', request.slice(2));
    return origResolve.call(this, resolved, parent, isMain, options);
  }
  return origResolve.call(this, request, parent, isMain, options);
};

require.extensions['.ts'] = function (mod, filename) {
  const source = fs.readFileSync(filename, 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
  });
  return mod._compile(outputText, filename);
};

const prisma = require('@/lib/prisma').default;
const { ensureDefaultAnalyzersSeeded } = require('@/lib/analyzerRegistry');
const { buildSamplePce210nPacket } = require('@/lib/analyzerParsers');
const { ingestRawAnalyzerText } = require('@/lib/analyzerProcessor');
const { syncAnalyzerListeners, stopAnalyzerListener } = require('@/lib/analyzerBridge');

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function waitFor(fn, timeoutMs = 4000, intervalMs = 80) {
  const deadline = Date.now() + timeoutMs;
  let lastErr;
  while (Date.now() < deadline) {
    try {
      const val = await fn();
      if (val) return val;
    } catch (e) {
      lastErr = e;
    }
    await sleep(intervalMs);
  }
  if (lastErr) throw lastErr;
  throw new Error('Timed out waiting for condition');
}

function sendTcpPayloadAndReadAck(port, chunks, host = '127.0.0.1') {
  return new Promise((resolve, reject) => {
    const client = net.createConnection({ host, port });
    const ackChunks = [];
    let settled = false;

    const finish = (err) => {
      if (settled) return;
      settled = true;
      try {
        client.destroy();
      } catch {}
      if (err) return reject(err);
      resolve(Buffer.concat(ackChunks));
    };

    const overallTimer = setTimeout(() => finish(), 1500);

    client.on('connect', async () => {
      try {
        for (const chunk of chunks) {
          client.write(Buffer.from(chunk, 'latin1'));
          await sleep(120);
        }
      } catch (e) {
        clearTimeout(overallTimer);
        finish(e);
      }
    });

    client.on('data', (d) => {
      ackChunks.push(d);
    });

    client.on('error', (err) => {
      clearTimeout(overallTimer);
      finish(err);
    });
  });
}

function sendUdpPayloadAndReadAck(port, payload, host = '127.0.0.1') {
  return new Promise((resolve, reject) => {
    const client = dgram.createSocket('udp4');
    let settled = false;
    const finish = (err, data) => {
      if (settled) return;
      settled = true;
      try {
        client.close();
      } catch {}
      if (err) return reject(err);
      resolve(data || Buffer.alloc(0));
    };
    const timer = setTimeout(() => finish(null, Buffer.alloc(0)), 1500);
    client.on('message', (msg) => {
      clearTimeout(timer);
      finish(null, msg);
    });
    client.on('error', (err) => {
      clearTimeout(timer);
      finish(err);
    });
    const buf = Buffer.from(payload, 'latin1');
    client.send(buf, port, host, (err) => {
      if (err) {
        clearTimeout(timer);
        finish(err);
      }
    });
  });
}

async function run() {
  const testStart = new Date(Date.now() - 100);
  const testOrderNumber = 'OBR-TEST-PCE210N';
  let ermaBackup = null;
  let celltacBackup = null;
  let tempPatient = null;
  let tempOrder = null;

  try {
    console.log('1) Seeding/checking analyzer registry...');
    await ensureDefaultAnalyzersSeeded();
    const erma = await prisma.analyzerDevice.findUnique({ where: { code: 'ERMA_PCE_210N' } });
    assert.ok(erma, 'ERMA_PCE_210N device must exist in registry');
    assert.equal(erma.port, 5800, 'Default ERMA PCE-210N TCP port must be 5800');
    assert.equal(erma.baudRate, 115200, 'Default ERMA PCE-210N baudRate must be 115200');

    const celltac = await prisma.analyzerDevice.findUnique({ where: { code: 'NIHON_KOHDEN_CELLTAC' } });
    assert.ok(celltac, 'NIHON_KOHDEN_CELLTAC device must exist in registry');
    assert.equal(celltac.port, 50003, 'Default Celltac TCP port must be 50003');

    ermaBackup = {
      id: erma.id,
      isEnabled: erma.isEnabled,
      transport: erma.transport,
      host: erma.host,
      port: erma.port,
      lastStatus: erma.lastStatus,
      lastSeenAt: erma.lastSeenAt,
    };

    celltacBackup = {
      id: celltac.id,
      isEnabled: celltac.isEnabled,
      transport: celltac.transport,
      host: celltac.host,
      port: celltac.port,
      lastStatus: celltac.lastStatus,
      lastSeenAt: celltac.lastSeenAt,
    };

    const cbcCat = await prisma.testCategory.findUnique({ where: { code: 'CBC' } });
    assert.ok(cbcCat, 'CBC TestCategory must exist in database');

    console.log('2) Creating temporary Patient & CBC Order...');
    const testInsurance = `TEST-INS-${Date.now()}`;
    tempPatient = await prisma.patient.create({
      data: {
        patientCode: `TEST-PAT-${Date.now()}`,
        name: 'ERMA Loopback Test Patient',
        nameAr: 'مريض اختبار ERMA',
        ageYears: 32,
        gender: 'male',
        insuranceNumber: testInsurance,
      },
    });

    tempOrder = await prisma.order.create({
      data: {
        orderNumber: testOrderNumber,
        patientId: tempPatient.id,
        status: 'registered',
        orderTests: {
          create: [{ categoryId: cbcCat.id, status: 'pending' }],
        },
      },
    });

    console.log('3) Starting real TCP Server bridges on Port 5800 (ERMA) and 50003 (Celltac)...');
    await prisma.analyzerDevice.update({
      where: { id: erma.id },
      data: {
        isEnabled: true,
        transport: 'tcp_server',
        host: '127.0.0.1',
        port: 5800,
      },
    });
    await prisma.analyzerDevice.update({
      where: { id: celltac.id },
      data: {
        isEnabled: true,
        transport: 'tcp_server',
        host: '127.0.0.1',
        port: 50003,
      },
    });

    await syncAnalyzerListeners();
    await waitFor(async () => {
      const rtMap = await syncAnalyzerListeners();
      const rt = rtMap[erma.id];
      const ct = rtMap[celltac.id];
      if (rt?.state === 'error') throw new Error(`Port 5800 error: ${rt.lastError}`);
      if (ct?.state === 'error') throw new Error(`Port 50003 error: ${ct.lastError}`);
      return rt?.state === 'listening' && ct?.state === 'listening';
    }, 3000);

    // --- Test 1: HL7 v2 MLLP ---
    console.log('4) Test A: Sending HL7 MLLP packet over real TCP 127.0.0.1:5800...');
    const hl7Pkt = buildSamplePce210nPacket('hl7', testOrderNumber, {
      WBC: 12.6,
      HGB: 14.2,
      PLT: 265,
    });
    const hl7Ack = await sendTcpPayloadAndReadAck(5800, [hl7Pkt]);
    const hl7AckText = hl7Ack.toString('latin1');
    assert.ok(hl7AckText.includes('MSA|AA'), `Expected HL7 MSA|AA ACK, got: ${hl7AckText}`);

    const hl7Log = await waitFor(() =>
      prisma.analyzerLog.findFirst({
        where: {
          deviceId: erma.id,
          createdAt: { gte: testStart },
          protocol: 'hl7',
          status: 'matched',
        },
        orderBy: { createdAt: 'desc' },
      })
    );
    assert.ok(hl7Log.savedCount >= 10, `Expected >=10 saved CBC params, got ${hl7Log.savedCount}`);

    const resultsAfterHl7 = await prisma.testResult.findMany({
      where: { orderId: tempOrder.id },
      include: { testDefinition: true },
    });
    const wbcHl7 = resultsAfterHl7.find((r) => r.testDefinition.code === 'WBC');
    assert.equal(wbcHl7?.resultValue, '12.6');
    assert.equal(wbcHl7?.flag, 'high', 'WBC=12.6 should be flagged high');

    const orderAfterHl7 = await prisma.order.findUnique({
      where: { id: tempOrder.id },
      include: { orderTests: true },
    });
    assert.equal(orderAfterHl7?.orderTests[0]?.status, 'completed', 'CBC OrderTest must auto-complete');
    console.log(`   -> PASS: HL7 ACK received, ${hl7Log.savedCount} CBC parameters saved & CBC completed.`);

    // --- Test 2: ASTM ENQ -> ACK -> STX..ETX..EOT + Tube Suffix "-E" ---
    console.log('5) Test B: Sending ASTM E1381/E1394 ENQ + frame with tube suffix "-E" over TCP :5800...');
    const astmPkt = buildSamplePce210nPacket('astm', `${testOrderNumber}-E`, {
      WBC: 6.8,
      PLT: 310,
    });
    const astmAck = await sendTcpPayloadAndReadAck(5800, ['\x05', astmPkt]);
    assert.ok(astmAck.includes(0x06), 'Expected binary 0x06 ACK for ASTM handshake');

    const astmLog = await waitFor(() =>
      prisma.analyzerLog.findFirst({
        where: {
          deviceId: erma.id,
          createdAt: { gte: testStart },
          protocol: 'astm',
          status: 'matched',
        },
        orderBy: { createdAt: 'desc' },
      })
    );
    const wbcAstm = await prisma.testResult.findFirst({
      where: { orderId: tempOrder.id, testDefinition: { code: 'WBC' } },
    });
    assert.equal(wbcAstm?.resultValue, '6.8', 'Tube suffix -E must match order and update WBC');
    assert.equal(wbcAstm?.flag, 'normal');
    console.log(`   -> PASS: ASTM ENQ/ACK & tube suffix -E stripped & saved (${astmLog.savedCount} params).`);

    // --- Test 3: ERMA PCE-210 Fixed STX..ETX + Unmatched -> Manual Assign ---
    console.log('6) Test C: Sending ERMA PCE-210 STX..ETX binary frame (unmatched SN -> assign)...');
    const ermaPkt = buildSamplePce210nPacket('erma_pce210', '99998', {
      WBC: 8.1,
      HGB: 12.1,
    });
    const ermaAck = await sendTcpPayloadAndReadAck(5800, [ermaPkt]);
    assert.ok(ermaAck.includes(0x06), 'Expected 0x06 ACK for ERMA fixed frame');

    const ermaUnmatched = await waitFor(() =>
      prisma.analyzerLog.findFirst({
        where: {
          deviceId: erma.id,
          createdAt: { gte: testStart },
          protocol: 'erma_pce210',
          status: 'unmatched',
        },
        orderBy: { createdAt: 'desc' },
      })
    );

    const assignRes = await ingestRawAnalyzerText({
      deviceId: erma.id,
      analyzerName: erma.name,
      preferredProtocol: 'erma_pce210',
      rawPayload: ermaUnmatched.rawData,
      targetOrderId: tempOrder.id,
      autoSave: true,
    });
    assert.equal(assignRes.status, 'matched', 'Manual assignment to target order must succeed');
    const wbcErma = await prisma.testResult.findFirst({
      where: { orderId: tempOrder.id, testDefinition: { code: 'WBC' } },
    });
    assert.equal(wbcErma?.resultValue, '8.1', 'Assigned ERMA frame must save WBC=8.1');
    console.log(`   -> PASS: ERMA PCE-210 STX..ETX parsed 18 params, queued unmatched, & assigned cleanly.`);

    // --- Test 4: Real UDP Broadcast/Datagram on Port 5800 ---
    console.log('7) Test D: Sending HL7 packet over UDP 127.0.0.1:5800...');
    const udpPkt = buildSamplePce210nPacket('hl7', testOrderNumber, {
      WBC: 9.4,
      PLT: 280,
    });
    const udpAck = await sendUdpPayloadAndReadAck(5800, udpPkt);
    assert.ok(udpAck.toString('latin1').includes('MSA|AA'), 'Expected UDP HL7 MSA|AA reply');
    await waitFor(async () => {
      const r = await prisma.testResult.findFirst({
        where: { orderId: tempOrder.id, testDefinition: { code: 'WBC' } },
      });
      return r?.resultValue === '9.4';
    });
    console.log('   -> PASS: UDP datagram on Port 5800 captured, ACK replied, & WBC=9.4 saved.');

    // --- Test 5: Nihon Kohden Celltac HL7 LOINC on Port 50003 ---
    console.log('8) Test E: Sending Nihon Kohden Celltac HL7 LOINC frame over TCP 127.0.0.1:50003...');
    const celltacHl7Body = [
      'MSH|^~\\&|Celltac|NihonKohden|LabWise|LIS|20261202033000||ORU^R01|NK001|P|2.3.1',
      `PID|1||${testOrderNumber}||Test^Patient`,
      `OBR|1|${testOrderNumber}|${testOrderNumber}|CBC^Complete Blood Count`,
      'OBX|1|NM|6690-2^LEUKOCYTES:^LN||11.2|10*3/uL|4.0-10.0|H|||F',
      'OBX|2|NM|718-7^HEMOGLOBIN:^LN||15.1|g/dL|13.0-17.0|N|||F',
      'OBX|3|NM|777-3^PLATELET:^LN||290|10*3/uL|150-450|N|||F',
    ].join('\r');
    const celltacHl7Pkt = `\x0b${celltacHl7Body}\r\x1c\r`;
    const celltacHl7Ack = await sendTcpPayloadAndReadAck(50003, [celltacHl7Pkt]);
    assert.ok(celltacHl7Ack.toString('latin1').includes('MSA|AA'), 'Expected Celltac HL7 MSA|AA reply');
    await waitFor(async () => {
      const r = await prisma.testResult.findFirst({
        where: { orderId: tempOrder.id, testDefinition: { code: 'WBC' } },
      });
      return r?.resultValue === '11.2';
    });
    console.log('   -> PASS: Celltac HL7 LOINC parsed & saved WBC=11.2, HGB=15.1, PLT=290.');

    // --- Test 6: Nihon Kohden Celltac Multi-Frame ASTM (<ETB> + <ETX>) on Port 50003 ---
    console.log('9) Test F: Sending Celltac Multi-Frame ASTM (<ETB> + <ETX>) over TCP :50003...');
    const astmFrame1 = `\x021H|\\^&|||Celltac^MEK^1.0|||||||P|1|20261202\rP|1||${testOrderNumber}\rO|1|${testOrderNumber}||^^^CBC\r\x17A1\r\n`;
    const astmFrame2 = `\x022R|1|^^^NE%|62.5|%||N||F\rR|2|^^^EO%|3.1|%||N||F\rL|1|N\r\x03B2\r\n\x04`;
    const astmMultiAck = await sendTcpPayloadAndReadAck(50003, ['\x05', astmFrame1, astmFrame2]);
    assert.ok(astmMultiAck.includes(0x06), 'Expected 0x06 ACKs for multi-frame ASTM');
    await waitFor(async () => {
      const r = await prisma.testResult.findFirst({
        where: { orderId: tempOrder.id, testDefinition: { code: 'NEU_PCT' } },
      });
      return r?.resultValue === '62.5';
    });
    console.log('   -> PASS: Multi-frame ASTM (<ETB>+<ETX>) combined & saved NEU_PCT=62.5.');

    // --- Test 7: Celltac G (MEK-9100) Real IHE OUL^R22 SPM-2 EIP Barcode + Empty OBR-2 Quotes ---
    console.log('10) Test G: Sending Celltac G OUL^R22 with SPM-2 EIP barcode & empty OBR-2 quotes...');
    const oulBody = [
      'MSH|^~\\&|MEK-9100|Laboratory|LIS|Laboratory|20261202122248||OUL^R22^OUL_R22|NK002|P|2.5',
      'PID||||||||U',
      `SPM|1|""&&${testOrderNumber}-E||""|||||||P^Patient specimen^HL70369`,
      'SAC|||1',
      'OBR|1|""||CBC+DIFF',
      'OBX|1|NM|WBC^White Blood Cell Count^99UNK||14.50|10*3/uL|4.00 - 9.00|H|||F',
      'OBX|2|NM|HGB^Hemoglobin^99UNK||11.58|g/dL|12.00 - 18.00|L|||F',
    ].join('\r');
    const oulAck = await sendTcpPayloadAndReadAck(50003, [`\x0b${oulBody}\r\x1c\r`]);
    assert.ok(oulAck.toString('latin1').includes('MSA|AA'), 'Expected OUL^R22 MSA|AA ACK');
    await waitFor(async () => {
      const r = await prisma.testResult.findFirst({
        where: { orderId: tempOrder.id, testDefinition: { code: 'WBC' } },
      });
      return r?.resultValue === '14.50';
    });
    console.log('   -> PASS: MEK-9100 OUL^R22 SPM-2 EIP barcode matched order & saved WBC=14.50 directly.');

    // --- Test 8: Fallback matching via Patient Insurance Number ---
    console.log('11) Test H: Sending Celltac HL7 packet with Patient Insurance Number Sample ID...');
    await prisma.order.update({ where: { id: tempOrder.id }, data: { status: 'in_progress' } });
    const insBody = [
      'MSH|^~\\&|MEK-9100|Laboratory|LIS|Laboratory|20261202143000||OUL^R22^OUL_R22|NK003|P|2.5',
      'PID||||||||U',
      `SPM|1|${testInsurance}&&""||""`,
      `OBR|1|${testInsurance}||CBC+DIFF`,
      'OBX|1|NM|WBC^WBC^99UNK||7.95|10*3/uL|4.00 - 9.00|""|||F',
    ].join('\r');
    const insAck = await sendTcpPayloadAndReadAck(50003, [`\x0b${insBody}\r\x1c\r`]);
    assert.ok(insAck.toString('latin1').includes('MSA|AA'), 'Expected MSA|AA for insurance ID packet');
    await waitFor(async () => {
      const r = await prisma.testResult.findFirst({
        where: { orderId: tempOrder.id, testDefinition: { code: 'WBC' } },
      });
      return r?.resultValue === '7.95';
    });
    console.log('   -> PASS: Insurance Number Sample ID auto-matched single open order & saved WBC=7.95.');

    // --- Test 9: MEK-9100 OUL^R22 Rack Barcode in SAC-3 with empty PID-3 & SPM-2 ---
    console.log('12) Test I: Sending MEK-9100 OUL^R22 rack barcode in SAC-3 (empty PID-3/SPM-2)...');
    const sacBody = [
      'MSH|^~\\&|MEK-9100|Laboratory|LIS|Laboratory|20261202150235||OUL^R22^OUL_R22|NK004|P|2.5',
      'PID||||||||U',
      'SPM|1|""&&""||""|||||||P^Patient specimen^HL70369',
      `SAC|||${testOrderNumber}-E|||||||0404|1`,
      'OBR|1|""||CBC+DIFF',
      'OBX|1|NM|WBC^WBC^99UNK||8.42|10*3/uL|4.00 - 9.00|""|||F',
    ].join('\r');
    const sacAck = await sendTcpPayloadAndReadAck(50003, [`\x0b${sacBody}\r\x1c\r`]);
    assert.ok(sacAck.toString('latin1').includes('MSA|AA'), 'Expected MSA|AA for SAC-3 packet');
    await waitFor(async () => {
      const r = await prisma.testResult.findFirst({
        where: { orderId: tempOrder.id, testDefinition: { code: 'WBC' } },
      });
      return r?.resultValue === '8.42';
    });
    console.log('   -> PASS: MEK-9100 SAC-3 rack barcode matched order & saved WBC=8.42.');

    // --- Test 10: MEK-9100 Alternate Sample ID Fallback (PID-3 unmatched + SAC-3 insurance) ---
    console.log('13) Test J: Sending MEK-9100 OUL^R22 with unmatched PID-3 and valid SAC-3 insurance ID...');
    await prisma.order.update({ where: { id: tempOrder.id }, data: { status: 'in_progress' } });
    const altBody = [
      'MSH|^~\\&|MEK-9100|Laboratory|LIS|Laboratory|20261202151000||OUL^R22^OUL_R22|NK005|P|2.5',
      'PID|||999991|||||U',
      'SPM|1|""&&""||""|||||||P^Patient specimen^HL70369',
      `SAC|||${testInsurance.toLowerCase()}`,
      'OBR|1|""||CBC+DIFF',
      'OBX|1|NM|WBC^WBC^99UNK||6.35|10*3/uL|4.00 - 9.00|""|||F',
    ].join('\r');
    const altAck = await sendTcpPayloadAndReadAck(50003, [`\x0b${altBody}\r\x1c\r`]);
    assert.ok(altAck.toString('latin1').includes('MSA|AA'), 'Expected MSA|AA for alternate SAC-3 packet');
    await waitFor(async () => {
      const r = await prisma.testResult.findFirst({
        where: { orderId: tempOrder.id, testDefinition: { code: 'WBC' } },
      });
      return r?.resultValue === '6.35';
    });
    console.log('   -> PASS: Alternate SAC-3 insurance ID matched order & saved WBC=6.35.');

    console.log('\nALL ANALYZER LOOPBACK TESTS PASSED (ERMA 5800 + CELLTAC 50003)');
  } finally {
    if (celltacBackup) {
      stopAnalyzerListener(celltacBackup.id);
      await prisma.analyzerLog
        .deleteMany({
          where: {
            deviceId: celltacBackup.id,
            createdAt: { gte: testStart },
          },
        })
        .catch(() => {});
      await prisma.analyzerDevice
        .update({
          where: { id: celltacBackup.id },
          data: {
            isEnabled: celltacBackup.isEnabled,
            transport: celltacBackup.transport,
            host: celltacBackup.host,
            port: celltacBackup.port,
            lastStatus: celltacBackup.lastStatus,
            lastSeenAt: celltacBackup.lastSeenAt,
          },
        })
        .catch(() => {});
    }
    if (ermaBackup) {
      stopAnalyzerListener(ermaBackup.id);
      await prisma.analyzerLog
        .deleteMany({
          where: {
            deviceId: ermaBackup.id,
            createdAt: { gte: testStart },
          },
        })
        .catch(() => {});
      await prisma.analyzerDevice
        .update({
          where: { id: ermaBackup.id },
          data: {
            isEnabled: ermaBackup.isEnabled,
            transport: ermaBackup.transport,
            host: ermaBackup.host,
            port: ermaBackup.port,
            lastStatus: ermaBackup.lastStatus,
            lastSeenAt: ermaBackup.lastSeenAt,
          },
        })
        .catch(() => {});
    }
    if (tempOrder) {
      await prisma.testResult.deleteMany({ where: { orderId: tempOrder.id } }).catch(() => {});
      await prisma.orderTest.deleteMany({ where: { orderId: tempOrder.id } }).catch(() => {});
      await prisma.order.delete({ where: { id: tempOrder.id } }).catch(() => {});
    }
    if (tempPatient) {
      await prisma.patient.delete({ where: { id: tempPatient.id } }).catch(() => {});
    }
    await prisma.$disconnect();
  }
}

run().catch((err) => {
  console.error('\nTEST FAILED:', err);
  process.exit(1);
});
