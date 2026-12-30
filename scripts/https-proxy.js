const fs = require('fs');
const path = require('path');
const os = require('os');
const https = require('https');
const http = require('http');
const net = require('net');
const selfsigned = require('selfsigned');

const HTTPS_PORT = parseInt(process.env.HTTPS_PORT || '3443', 10);
const TARGET_HOST = process.env.TARGET_HOST || '127.0.0.1';
const TARGET_PORT = parseInt(process.env.TARGET_PORT || '3000', 10);
const CERTS_DIR = path.join(__dirname, '..', '.certs');

function getLanIpv4Addresses() {
  const interfaces = os.networkInterfaces();
  const ips = new Set();
  for (const entries of Object.values(interfaces)) {
    if (!entries) continue;
    for (const entry of entries) {
      if (
        entry.family === 'IPv4' &&
        !entry.internal &&
        !entry.address.startsWith('169.254.')
      ) {
        ips.add(entry.address);
      }
    }
  }
  return Array.from(ips).sort();
}

async function ensureCertificates(lanIps) {
  fs.mkdirSync(CERTS_DIR, { recursive: true });

  const caCertPath = path.join(CERTS_DIR, 'labwise-ca.crt');
  const caKeyPath = path.join(CERTS_DIR, 'labwise-ca.key');
  const srvCertPath = path.join(CERTS_DIR, 'labwise-server.crt');
  const srvKeyPath = path.join(CERTS_DIR, 'labwise-server.key');
  const ipsMetaPath = path.join(CERTS_DIR, 'labwise-ips.json');

  let caCert;
  let caKey;

  if (fs.existsSync(caCertPath) && fs.existsSync(caKeyPath)) {
    caCert = fs.readFileSync(caCertPath, 'utf8');
    caKey = fs.readFileSync(caKeyPath, 'utf8');
  } else {
    const notBefore = new Date();
    const notAfter = new Date(notBefore.getTime() + 5 * 365 * 86400 * 1000);
    const caPem = await selfsigned.generate(
      [{ name: 'commonName', value: 'LabWise Local Root CA' }],
      {
        keySize: 2048,
        algorithm: 'sha256',
        notBeforeDate: notBefore,
        notAfterDate: notAfter,
        extensions: [
          { name: 'basicConstraints', cA: true, critical: true },
          { name: 'keyUsage', keyCertSign: true, cRLSign: true, critical: true },
        ],
      }
    );
    caCert = caPem.cert;
    caKey = caPem.private;
    fs.writeFileSync(caCertPath, caCert, { encoding: 'utf8', mode: 0o644 });
    fs.writeFileSync(caKeyPath, caKey, { encoding: 'utf8', mode: 0o600 });
  }

  let existingIps = null;
  if (fs.existsSync(ipsMetaPath)) {
    try {
      existingIps = JSON.parse(fs.readFileSync(ipsMetaPath, 'utf8'));
    } catch {
      existingIps = null;
    }
  }

  const needsNewServerCert =
    !fs.existsSync(srvCertPath) ||
    !fs.existsSync(srvKeyPath) ||
    JSON.stringify(existingIps) !== JSON.stringify(lanIps);

  if (!needsNewServerCert) {
    return {
      key: fs.readFileSync(srvKeyPath, 'utf8'),
      cert: fs.readFileSync(srvCertPath, 'utf8'),
      caCertPath,
    };
  }

  const altNames = [
    { type: 2, value: 'localhost' },
    { type: 7, ip: '127.0.0.1' },
    ...lanIps.map((ip) => ({ type: 7, ip })),
  ];

  const notBefore = new Date();
  const notAfter = new Date(notBefore.getTime() + 365 * 86400 * 1000);
  const serverPem = await selfsigned.generate(
    [{ name: 'commonName', value: lanIps[0] || 'localhost' }],
    {
      keySize: 2048,
      algorithm: 'sha256',
      notBeforeDate: notBefore,
      notAfterDate: notAfter,
      ca: { key: caKey, cert: caCert },
      extensions: [
        { name: 'basicConstraints', cA: false, critical: true },
        { name: 'keyUsage', digitalSignature: true, keyEncipherment: true, critical: true },
        { name: 'extKeyUsage', serverAuth: true, clientAuth: true },
        { name: 'subjectAltName', altNames },
      ],
    }
  );

  fs.writeFileSync(srvCertPath, serverPem.cert, { encoding: 'utf8', mode: 0o644 });
  fs.writeFileSync(srvKeyPath, serverPem.private, { encoding: 'utf8', mode: 0o600 });
  fs.writeFileSync(ipsMetaPath, JSON.stringify(lanIps, null, 2), 'utf8');

  return {
    key: serverPem.private,
    cert: serverPem.cert,
    caCertPath,
  };
}

async function start() {
  const lanIps = getLanIpv4Addresses();
  const { key, cert, caCertPath } = await ensureCertificates(lanIps);

  const httpsServer = https.createServer({ key, cert }, (clientReq, clientRes) => {
    if (clientReq.url === '/__labwise-ca.crt') {
      const caBytes = fs.readFileSync(caCertPath);
      clientRes.writeHead(200, {
        'Content-Type': 'application/x-x509-ca-cert',
        'Content-Disposition': 'attachment; filename="labwise-ca.crt"',
        'Content-Length': caBytes.length,
      });
      clientRes.end(caBytes);
      return;
    }

    const clientIp = clientReq.socket?.remoteAddress || '';
    const proxyHeaders = {
      ...clientReq.headers,
      'x-forwarded-for': clientIp,
      'x-real-ip': clientIp,
      'x-forwarded-proto': 'https',
      'x-forwarded-host': clientReq.headers.host || '',
    };

    const proxyReq = http.request(
      {
        hostname: TARGET_HOST,
        port: TARGET_PORT,
        path: clientReq.url,
        method: clientReq.method,
        headers: proxyHeaders,
      },
      (proxyRes) => {
        clientRes.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
        proxyRes.pipe(clientRes, { end: true });
      }
    );

    proxyReq.on('error', (err) => {
      console.error(`[LabWise HTTPS Proxy] Upstream error (${TARGET_HOST}:${TARGET_PORT}):`, err.message);
      if (!clientRes.headersSent) {
        clientRes.writeHead(502, { 'Content-Type': 'text/plain; charset=utf-8' });
      }
      clientRes.end('LabWise backend service is temporarily unavailable.');
    });

    clientReq.pipe(proxyReq, { end: true });
  });

  httpsServer.on('tlsClientError', (err, tlsSocket) => {
    console.warn(`[LabWise HTTPS Proxy] TLS warning from ${tlsSocket?.remoteAddress || 'client'}: ${err.message}`);
  });

  // Tunnel WebSocket upgrades (Next.js HMR / live reload)
  httpsServer.on('upgrade', (req, clientSocket, head) => {
    const upstreamSocket = net.connect(TARGET_PORT, TARGET_HOST, () => {
      const headerLines = [`${req.method} ${req.url} HTTP/${req.httpVersion}`];
      for (let i = 0; i < req.rawHeaders.length; i += 2) {
        headerLines.push(`${req.rawHeaders[i]}: ${req.rawHeaders[i + 1]}`);
      }
      upstreamSocket.write(headerLines.join('\r\n') + '\r\n\r\n');
      if (head && head.length > 0) upstreamSocket.write(head);
      clientSocket.pipe(upstreamSocket);
      upstreamSocket.pipe(clientSocket);
    });

    upstreamSocket.on('error', () => clientSocket.destroy());
    clientSocket.on('error', () => upstreamSocket.destroy());
  });

  // Listen with httpsServer on an internal loopback ephemeral port so tcpMuxServer
  // can sniff byte 0 without corrupting Node's C++ TLSWrap stream state.
  await new Promise((resolve, reject) => {
    httpsServer.once('error', reject);
    httpsServer.listen(0, '127.0.0.1', () => {
      httpsServer.removeListener('error', reject);
      resolve();
    });
  });

  const internalHttpsAddress = httpsServer.address();
  const internalHttpsPort = typeof internalHttpsAddress === 'object' && internalHttpsAddress
    ? internalHttpsAddress.port
    : 0;

  // Sniff the first byte on port 3443 so plain http:// requests auto-redirect to https://
  // instead of dropping with ERR_EMPTY_RESPONSE ("didn't send any data").
  const tcpMuxServer = net.createServer({ pauseOnConnect: true }, (socket) => {
    socket.on('error', () => {});
    socket.setTimeout(10000, () => {
      socket.destroy();
    });

    socket.once('data', (firstChunk) => {
      socket.setTimeout(0);
      if (firstChunk.length > 0 && firstChunk[0] === 0x16) {
        socket.pause();
        const upstream = net.connect(internalHttpsPort, '127.0.0.1', () => {
          upstream.write(firstChunk);
          socket.pipe(upstream);
          upstream.pipe(socket);
          socket.resume();
        });
        upstream.on('error', () => socket.destroy());
        socket.on('close', () => upstream.destroy());
        upstream.on('close', () => socket.destroy());
        return;
      }

      const rawText = firstChunk.toString('latin1');
      const reqLine = rawText.split(/\r?\n/)[0] || '';
      const pathMatch = reqLine.match(/^[A-Z]+\s+(\S+)\s+HTTP\//i);
      const reqPath = pathMatch && pathMatch[1]?.startsWith('/') ? pathMatch[1] : '/';
      const hostMatch = rawText.match(/^Host:\s*([^\r\n]+)/im);
      const rawHost = hostMatch ? hostMatch[1].trim() : `${lanIps[0] || 'localhost'}:${HTTPS_PORT}`;
      const safeHost = /^[a-zA-Z0-9._:\[\]-]+$/.test(rawHost)
        ? rawHost
        : `${lanIps[0] || 'localhost'}:${HTTPS_PORT}`;
      const location = `https://${safeHost}${reqPath}`;
      socket.end(
        `HTTP/1.1 302 Found\r\nLocation: ${location}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`
      );
    });

    socket.resume();
  });

  tcpMuxServer.on('close', () => {
    try {
      httpsServer.close();
    } catch {}
  });

  return new Promise((resolve, reject) => {
    tcpMuxServer.once('error', reject);
    tcpMuxServer.listen(HTTPS_PORT, '0.0.0.0', () => {
      tcpMuxServer.removeListener('error', reject);
      console.log(`\n[LabWise Mobile HTTPS Proxy] Listening on https://0.0.0.0:${HTTPS_PORT} -> http://${TARGET_HOST}:${TARGET_PORT}`);
      if (lanIps.length > 0) {
        console.log('Open on your phone/tablet/2nd PC:');
        lanIps.forEach((ip) => console.log(`  - https://${ip}:${HTTPS_PORT}`));
        console.log(`CA Certificate download: https://${lanIps[0]}:${HTTPS_PORT}/api/mobile-cert\n`);
      }
      resolve({ server: tcpMuxServer, lanIps, httpsPort: HTTPS_PORT });
    });
  });
}

if (require.main === module) {
  start().catch((err) => {
    console.error('Failed to start LabWise HTTPS proxy:', err);
    process.exit(1);
  });
}

module.exports = { startHttpsProxy: start };
