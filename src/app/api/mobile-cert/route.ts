import fs from 'fs';
import path from 'path';
import { NextResponse } from 'next/server';

export async function GET() {
  const caCertPath = path.join(process.cwd(), '.certs', 'labwise-ca.crt');

  if (!fs.existsSync(caCertPath)) {
    return NextResponse.json(
      { error: 'Local CA certificate not generated yet. Run npm run dev:https first.' },
      { status: 404 }
    );
  }

  const certContent = fs.readFileSync(caCertPath);
  return new NextResponse(certContent, {
    status: 200,
    headers: {
      'Content-Type': 'application/x-x509-ca-cert',
      'Content-Disposition': 'attachment; filename="labwise-ca.crt"',
      'Cache-Control': 'no-store',
    },
  });
}
