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
    fs.writeFileSync(caCertPath, caCert, 'utf8');
    fs.writeFileSync(caKeyPath, caKey, 'utf8');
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

  fs.writeFileSync(srvCertPath, serverPem.cert, 'utf8');
  fs.writeFileSync(srvKeyPath, serverPem.private, 'utf8');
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

  const server = https.createServer({ key, cert }, (clientReq, clientRes) => {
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

    const proxyHeaders = {
      ...clientReq.headers,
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
      if (!clientRes.headersSent) {
        clientRes.writeHead(502, { 'Content-Type': 'text/plain; charset=utf-8' });
      }
      clientRes.end(`LabWise HTTP upstream unavailable on ${TARGET_HOST}:${TARGET_PORT}: ${err.message}`);
    });

    clientReq.pipe(proxyReq, { end: true });
  });

  // Tunnel WebSocket upgrades (Next.js HMR / live reload)
  server.on('upgrade', (req, clientSocket, head) => {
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

  server.listen(HTTPS_PORT, '0.0.0.0', () => {
    console.log(`\n[LabWise Mobile HTTPS Proxy] Listening on https://0.0.0.0:${HTTPS_PORT} -> http://${TARGET_HOST}:${TARGET_PORT}`);
    if (lanIps.length > 0) {
      console.log('Open on your phone/tablet:');
      lanIps.forEach((ip) => console.log(`  - https://${ip}:${HTTPS_PORT}`));
      console.log(`CA Certificate download: https://${lanIps[0]}:${HTTPS_PORT}/api/mobile-cert\n`);
    }
  });
}

start().catch((err) => {
  console.error('Failed to start LabWise HTTPS proxy:', err);
  process.exit(1);
});
