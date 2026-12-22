const fs = require('fs');
const http = require('http');
const net = require('net');
const path = require('path');
const { spawn } = require('child_process');
const { startHttpsProxy } = require('./https-proxy');
const { formatLicenseErrorBox, verifyLicense } = require('./license-core');

const LABWISE_DIR = path.resolve(__dirname, '..');

function loadEnvFile() {
  const envPath = path.join(LABWISE_DIR, '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

function isPortListening(port, host = '127.0.0.1') {
  return new Promise((resolve) => {
    const socket = net.createConnection({ port, host });
    socket.setTimeout(600);
    socket.on('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.on('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    socket.on('error', () => {
      resolve(false);
    });
  });
}

function waitForHttpReady(port, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  return new Promise((resolve, reject) => {
    const check = () => {
      const req = http.get(`http://127.0.0.1:${port}/login`, (res) => {
        res.resume();
        resolve();
      });
      req.on('error', () => {
        if (Date.now() >= deadline) {
          reject(new Error(`Timed out waiting for Next.js on 127.0.0.1:${port}`));
          return;
        }
        setTimeout(check, 350);
      });
      req.setTimeout(1500, () => req.destroy());
    };
    check();
  });
}

async function main() {
  loadEnvFile();

  const license = verifyLicense({ rootDir: LABWISE_DIR });
  if (!license.valid) {
    console.error(`\n${formatLicenseErrorBox(license)}\n`);
    process.exit(1);
  }
  console.log(
    `[LabWise] License verified for ${license.lab || 'Authorized Lab'} (${license.machineId})`
  );

  const httpPort = parseInt(process.env.PORT || '3000', 10);
  const httpsPort = parseInt(process.env.HTTPS_PORT || '3443', 10);
  process.env.TARGET_HOST = '127.0.0.1';
  process.env.TARGET_PORT = String(httpPort);
  process.env.HTTPS_PORT = String(httpsPort);

  if (await isPortListening(httpPort, '127.0.0.1')) {
    console.error(`\n[ERROR] Port ${httpPort} is already in use by another process.`);
    console.error('Close any old LabWise windows and run Start-LabWise-HTTPS.bat again.\n');
    process.exit(1);
  }
  if (await isPortListening(httpsPort, '127.0.0.1')) {
    console.error(`\n[ERROR] Port ${httpsPort} is already in use by another process.`);
    console.error('Close any old LabWise windows and run Start-LabWise-HTTPS.bat again.\n');
    process.exit(1);
  }

  const nextBin = path.join(LABWISE_DIR, 'node_modules', 'next', 'dist', 'bin', 'next');
  const nextChild = spawn(process.execPath, [nextBin, 'start', '-H', '127.0.0.1', '-p', String(httpPort)], {
    cwd: LABWISE_DIR,
    env: process.env,
    stdio: 'inherit',
  });

  let proxyServer = null;
  let shuttingDown = false;

  const shutdown = (code = 0) => {
    if (shuttingDown) return;
    shuttingDown = true;
    try {
      if (proxyServer) proxyServer.close();
    } catch {}
    try {
      if (!nextChild.killed) nextChild.kill();
    } catch {}
    process.exit(code);
  };

  process.on('SIGINT', () => shutdown(0));
  process.on('SIGTERM', () => shutdown(0));

  nextChild.on('exit', (code) => {
    if (!shuttingDown) {
      console.error(`\n[LabWise] Internal Next.js server exited with code ${code ?? 0}. Stopping HTTPS proxy...`);
      shutdown(code || 1);
    }
  });

  await waitForHttpReady(httpPort);
  const { server, lanIps } = await startHttpsProxy();
  proxyServer = server;

  console.log('=========================================================================');
  console.log('  [LIVE] LabWise Secure HTTPS Server is READY!');
  console.log(`  - Main PC (Local)   : http://localhost:${httpPort}`);
  for (const ip of lanIps) {
    console.log(`  - Phone / LAN / VPN : https://${ip}:${httpsPort}`);
  }
  console.log('  Keep THIS single window open while using LabWise.');
  console.log('=========================================================================\n');
}

main().catch((err) => {
  console.error('[LabWise] Startup failed:', err);
  process.exit(1);
});
