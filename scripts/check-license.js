'use strict';

const { formatLicenseErrorBox, verifyLicense } = require('./license-core');

const result = verifyLicense();

if (!result.valid) {
  console.error('');
  console.error(formatLicenseErrorBox(result));
  console.error('');
  process.exit(1);
}

console.log('=========================================================================');
console.log('  [OK] LabWise License Verified (Hardware-Locked Ed25519)');
console.log(`  - Machine ID : ${result.machineId}`);
console.log(`  - Lab        : ${result.lab || 'Authorized Lab'}`);
console.log(`  - Expires    : ${result.expiresAt || 'LIFETIME'}`);
console.log('=========================================================================');
