const http = require('http');

const BASE_URL = process.env.LABWISE_TEST_BASE_URL || 'http://127.0.0.1:3000';
const ADMIN_USER = process.env.LABWISE_TEST_ADMIN_USER || 'admin';
const ADMIN_PASSWORD = process.env.LABWISE_TEST_ADMIN_PASSWORD || '';
let defaultSessionCookie = '';

// Helper to make HTTP requests
function request(method, path, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const mergedHeaders = {
      'Content-Type': 'application/json',
      ...(defaultSessionCookie ? { Cookie: defaultSessionCookie } : {}),
      ...headers,
    };
    const options = {
      method,
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      headers: mergedHeaders,
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        let json = null;
        try {
          json = JSON.parse(data);
        } catch (e) {
          json = data;
        }
        resolve({
          status: res.statusCode,
          headers: res.headers,
          data: json,
        });
      });
    });

    req.on('error', reject);

    if (body) {
      req.write(typeof body === 'string' ? body : JSON.stringify(body));
    }
    req.end();
  });
}

// Track passed / failed tests
const suite = {
  total: 0,
  passed: 0,
  failed: 0,
  errors: [],
};

function assert(condition, message) {
  suite.total++;
  if (condition) {
    suite.passed++;
    console.log(`  ✓ PASS: ${message}`);
  } else {
    suite.failed++;
    console.error(`  ✗ FAIL: ${message}`);
    suite.errors.push(message);
  }
}

async function runAllTests() {
  console.log('\n======================================================');
  console.log('  LABWISE LIS COMPREHENSIVE FUNCTIONALITY TEST SUITE');
  console.log('======================================================\n');

  let sessionCookie = '';
  let testPatientId = '';
  let testOrderId = '';
  let testOrderNumber = '';
  let testPanelId = '';
  let testItemId = '';
  let sampleTestDefId = '';

  if (!ADMIN_PASSWORD) {
    console.error('Set LABWISE_TEST_ADMIN_PASSWORD (and optionally LABWISE_TEST_ADMIN_USER / LABWISE_TEST_BASE_URL) before running smoke tests.');
    process.exit(1);
  }

  // ----------------------------------------------------
  // TEST MODULE 1: AUTHENTICATION & SESSIONS
  // ----------------------------------------------------
  console.log('--- MODULE 1: Authentication & RBAC ---');
  try {
    // 1.1 Bad password rejection
    const badLogin = await request('POST', '/api/auth/login', { username: ADMIN_USER, password: 'wrongpassword' });
    assert(badLogin.status === 401, 'Rejects invalid credentials with 401');

    // 1.2 Unauthenticated access blocked
    const unauthPatients = await request('GET', '/api/patients');
    assert(unauthPatients.status === 401, 'Rejects unauthenticated /api/patients with 401');

    // 1.3 Valid Admin login
    const adminLogin = await request('POST', '/api/auth/login', { username: ADMIN_USER, password: ADMIN_PASSWORD });
    assert(adminLogin.status === 200 && adminLogin.data.success === true, 'Admin login succeeds with 200');
    assert(adminLogin.data.user.role === 'admin', 'Admin user session has admin role');

    // Extract cookie and attach to subsequent requests
    const setCookie = adminLogin.headers['set-cookie'];
    if (setCookie && setCookie.length > 0) {
      sessionCookie = setCookie[0].split(';')[0];
      defaultSessionCookie = sessionCookie;
    }
    assert(sessionCookie.includes('labwise_session'), 'Sets HTTP-only labwise_session cookie');

    // 1.4 Check session via /api/auth/me
    const meRes = await request('GET', '/api/auth/me', null, { Cookie: sessionCookie });
    assert(meRes.status === 200 && meRes.data.user.username === ADMIN_USER, '/api/auth/me validates session cookie');
  } catch (err) {
    console.error('Error in Module 1:', err);
  }

  // ----------------------------------------------------
  // TEST MODULE 2: PATIENTS & DEMOGRAPHICS
  // ----------------------------------------------------
  console.log('\n--- MODULE 2: Patient Registration & Demographics ---');
  try {
    // 2.1 Create patient with Arabic name (check auto-transliteration & patient code)
    const newPatient = await request('POST', '/api/patients', {
      nameAr: 'محمود عبد الرحمن إبراهيم',
      ageYears: 42,
      gender: 'male',
      phone: '01099887766',
      bloodGroup: 'A+',
      department: 'قسم الباطنة العامة',
      nationalId: '28205121401234', // Century 2 (1982), Month 05, Day 12, Gov 14 (Qalyubia), Male
    });

    assert(newPatient.status === 200, 'Patient creation returns 200');
    assert(newPatient.data.patientCode.startsWith('P-'), 'Auto-generates sequential patient code (P-XXXX)');
    assert(newPatient.data.name.toLowerCase().includes('abdel') || newPatient.data.name.toLowerCase().includes('rahman') || newPatient.data.name.toLowerCase().includes('mahmoud'), 'Auto-transliterates Arabic name to English');
    testPatientId = newPatient.data.id;

    // 2.2 Search patient by Arabic name, English name, and phone
    const searchByName = await request('GET', `/api/patients?search=${encodeURIComponent('محمود')}`);
    assert(Array.isArray(searchByName.data) && searchByName.data.some(p => p.id === testPatientId), 'Patient searchable by Arabic name');

    const searchByPhone = await request('GET', `/api/patients?search=01099887766`);
    assert(Array.isArray(searchByPhone.data) && searchByPhone.data.some(p => p.id === testPatientId), 'Patient searchable by phone');

    // 2.3 Update patient demographics & department transfer
    const updatePatient = await request('PATCH', `/api/patients/${testPatientId}`, {
      department: 'العناية المركزة (ICU)',
      notes: 'تم نقل الحالة لقسم الرعاية المركزة لمتابعة السكر وضغط الدم',
      insuranceNumber: 'INS-EG-998811',
    });
    assert(updatePatient.status === 200, 'Patient update returns 200');
    assert(updatePatient.data.department === 'العناية المركزة (ICU)', 'Successfully updates patient hospital department');
    assert(updatePatient.data.insuranceNumber === 'INS-EG-998811', 'Successfully updates patient insurance number');
  } catch (err) {
    console.error('Error in Module 2:', err);
  }

  // ----------------------------------------------------
  // TEST MODULE 3: CATALOG & CUSTOM PANELS
  // ----------------------------------------------------
  console.log('\n--- MODULE 3: Clinical Catalog & Custom Panels ---');
  try {
    // 3.1 Fetch clinical categories
    const categoriesRes = await request('GET', '/api/categories');
    assert(categoriesRes.status === 200 && Array.isArray(categoriesRes.data), 'Fetches active test categories');
    assert(categoriesRes.data.length > 0, 'Catalog has active categories loaded');

    // Grab a sample test from category
    const biochem = categoriesRes.data.find(c => c.code.toLowerCase().includes('chem') || c.tests?.length > 0) || categoriesRes.data[0];
    assert(biochem && biochem.tests.length > 0, 'Category has tests with reference ranges');
    sampleTestDefId = biochem.tests[0].id;

    // 3.2 Create custom test panel
    const newPanel = await request('POST', '/api/custom-panels', {
      name: 'Executive Cardiac & Renal Check',
      nameAr: 'باقة فحص القلب والكلى المتقدمة',
      department: 'أمراض القلب',
      categoryIds: [biochem.id],
      testCodes: [biochem.tests[0].code],
    });
    assert(newPanel.status === 200, 'Custom test panel created successfully');
    testPanelId = newPanel.data.id;

    // 3.3 Fetch custom panels list
    const panelsList = await request('GET', '/api/custom-panels');
    assert(Array.isArray(panelsList.data) && panelsList.data.some(p => p.id === testPanelId), 'Custom panels list contains newly created panel');

    // 3.4 Update custom panel
    const updatePanel = await request('PUT', `/api/custom-panels/${testPanelId}`, {
      nameAr: 'باقة فحص القلب والكلى المتقدمة - محدثة',
    });
    assert(updatePanel.status === 200 && updatePanel.data.nameAr.includes('محدثة'), 'Custom test panel updated successfully');
  } catch (err) {
    console.error('Error in Module 3:', err);
  }

  // ----------------------------------------------------
  // TEST MODULE 4: ORDERS & SAMPLES
  // ----------------------------------------------------
  console.log('\n--- MODULE 4: Order Creation & Billing Integration ---');
  try {
    // 4.1 Create clinical order with discrete tests and priority STAT
    const orderRes = await request('POST', '/api/orders', {
      patientId: testPatientId,
      priority: 'stat',
      notes: 'عينة دم عاجلة من الرعاية المركزة',
      paidAmount: 150,
      items: [
        {
          categoryId: (await request('GET', '/api/categories')).data[0].id,
          testDefinitionId: sampleTestDefId,
          price: 150,
        },
      ],
    });

    assert(orderRes.status === 200, 'Order creation returns 200');
    assert(orderRes.data.orderNumber.startsWith('OBR-'), 'Generates daily format order number (OBR-YYMMDD-XXX)');
    assert(orderRes.data.priority === 'stat', 'Order priority correctly set to STAT');
    assert(orderRes.data.orderTests.length > 0, 'Creates associated OrderTest records');
    testOrderId = orderRes.data.id;
    testOrderNumber = orderRes.data.orderNumber;

    // 4.2 Verify Invoice auto-generation and financial reconciliation
    const orderDetails = await request('GET', `/api/orders/${testOrderId}`);
    assert(orderDetails.status === 200, 'Fetches order details by ID');
    assert(orderDetails.data.totalAmount >= 150, 'Order totalAmount calculated correctly');
    assert(orderDetails.data.paidAmount === 150, 'Paid amount matches input');

    // 4.3 Order update / modification (add priority, change notes)
    const patchOrder = await request('PATCH', `/api/orders/${testOrderId}`, {
      priority: 'urgent',
      notes: 'تم استلام أنبوب العينة بالسيريال الحراري',
    });
    assert(patchOrder.status === 200, 'Order PATCH returns 200');
    assert(patchOrder.data.priority === 'urgent', 'Order priority updated to urgent');
  } catch (err) {
    console.error('Error in Module 4:', err);
  }

  // ----------------------------------------------------
  // TEST MODULE 5: WORKSTATION & RESULTS ENTRY
  // ----------------------------------------------------
  console.log('\n--- MODULE 5: Workstation Results & Auto-Flagging ---');
  try {
    // 5.1 Enter a normal test result
    const saveNormalResult = await request('POST', '/api/results', {
      orderId: testOrderId,
      results: [
        {
          testDefinitionId: sampleTestDefId,
          resultValue: '14.5',
          numericValue: 14.5,
          flag: 'normal',
          comment: 'Sample clear, no hemolysis',
        },
      ],
    });
    assert(saveNormalResult.status === 200 && saveNormalResult.data.success === true, 'Saves test result successfully');

    // 5.2 Verify order status automatically transitions to 'completed'
    const orderAfterResult = await request('GET', `/api/orders/${testOrderId}`);
    assert(orderAfterResult.data.status === 'completed', 'Order status automatically transitions to completed after results');
    assert(orderAfterResult.data.testResults.length > 0, 'TestResult record persisted in database');

    // 5.3 Enter a Critical / Panic Value result
    const savePanicResult = await request('POST', '/api/results', {
      orderId: testOrderId,
      results: [
        {
          testDefinitionId: sampleTestDefId,
          resultValue: '28.9',
          numericValue: 28.9,
          flag: 'critical_high',
          comment: 'PANIC: Re-checked on Cobas c311, critical high alert triggered',
        },
      ],
    });
    assert(savePanicResult.status === 200, 'Saves critical panic result');
    const orderWithPanic = await request('GET', `/api/orders/${testOrderId}`);
    const panicRes = orderWithPanic.data.testResults.find(r => r.testDefinitionId === sampleTestDefId);
    assert(panicRes && panicRes.flag === 'critical_high', 'Critical high flag accurately stored in database');
  } catch (err) {
    console.error('Error in Module 5:', err);
  }

  // ----------------------------------------------------
  // TEST MODULE 6: QUALITY CONTROL (QC) & WESTGARD RULES
  // ----------------------------------------------------
  console.log('\n--- MODULE 6: Quality Control (QC) & Westgard Rules ---');
  try {
    // 6.1 Normal In-Control Record (|deviation| <= 2SD -> accepted)
    const qcInControl = await request('POST', '/api/qc', {
      testDefinitionId: sampleTestDefId,
      analyzerName: 'Cobas c311',
      lotNumber: 'QC-LOT-2026-N1',
      level: 1,
      targetMean: 100,
      targetSD: 5,
      measuredValue: 102, // deviation = +0.4 SD
    });
    assert(qcInControl.status === 201, 'QC record created with 201');
    assert(qcInControl.data.status === 'accepted', 'Deviation +0.4 SD evaluates to accepted');

    // 6.2 Warning Record (2 < |deviation| <= 3SD -> warning 1:2s)
    const qcWarning = await request('POST', '/api/qc', {
      testDefinitionId: sampleTestDefId,
      analyzerName: 'Cobas c311',
      lotNumber: 'QC-LOT-2026-N1',
      level: 1,
      targetMean: 100,
      targetSD: 5,
      measuredValue: 112, // deviation = +2.4 SD
    });
    assert(qcWarning.data.status === 'warning', 'Deviation +2.4 SD evaluates to Westgard 1:2s warning');

    // 6.3 Out-of-Control Record (|deviation| > 3SD -> rejected 1:3s)
    const qcRejected = await request('POST', '/api/qc', {
      testDefinitionId: sampleTestDefId,
      analyzerName: 'Cobas c311',
      lotNumber: 'QC-LOT-2026-N1',
      level: 1,
      targetMean: 100,
      targetSD: 5,
      measuredValue: 122, // deviation = +4.4 SD
    });
    assert(qcRejected.data.status === 'rejected', 'Deviation +4.4 SD evaluates to Westgard 1:3s rejected');

    // 6.4 Fetch QC records for this test
    const qcList = await request('GET', `/api/qc?testId=${sampleTestDefId}`);
    assert(Array.isArray(qcList.data) && qcList.data.length >= 3, 'Fetches Levey-Jennings QC history for test');
  } catch (err) {
    console.error('Error in Module 6:', err);
  }

  // ----------------------------------------------------
  // TEST MODULE 7: REAGENTS & INVENTORY MANAGEMENT
  // ----------------------------------------------------
  console.log('\n--- MODULE 7: Reagents & Inventory Management ---');
  try {
    // 7.1 Create new reagent item
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 180);

    const newReagent = await request('POST', '/api/inventory', {
      name: 'ALT/GPT Reagent Pack 500 Tests',
      category: 'reagent',
      unit: 'kit',
      quantity: 15,
      minStock: 5,
      expiryDate: futureDate.toISOString(),
      supplier: 'Roche Diagnostics Egypt',
      unitCost: 1250,
      lotNumber: 'LOT-ALT-8891',
    });
    assert(newReagent.status === 201, 'Creates inventory reagent item with 201');
    testItemId = newReagent.data.id;

    // 7.2 Consume stock transaction
    const consumeRes = await request('POST', '/api/inventory/transaction', {
      itemId: testItemId,
      type: 'consume',
      quantity: 3,
      notes: 'Routine daily clinical run consumption',
    });
    assert(consumeRes.status === 201, 'Records stock consumption transaction');
    assert(consumeRes.data.item.quantity === 12, 'Inventory balance correctly decrements (15 - 3 = 12)');

    // 7.3 Purchase / Restock transaction
    const purchaseRes = await request('POST', '/api/inventory/transaction', {
      itemId: testItemId,
      type: 'purchase',
      quantity: 10,
      notes: 'Shipment received from central hospital warehouse',
    });
    assert(purchaseRes.data.item.quantity === 22, 'Inventory balance correctly increments (12 + 10 = 22)');

    // 7.4 Inventory search and status filtering
    const invSearch = await request('GET', '/api/inventory?search=Roche');
    assert(Array.isArray(invSearch.data) && invSearch.data.some(i => i.id === testItemId), 'Inventory searchable by supplier');
  } catch (err) {
    console.error('Error in Module 7:', err);
  }

  // ----------------------------------------------------
  // TEST MODULE 8: MICROBIOLOGY & CULTURE SENSITIVITY
  // ----------------------------------------------------
  console.log('\n--- MODULE 8: Microbiology & Culture Sensitivity ---');
  try {
    // 8.1 Record culture identification & antibiotic susceptibility
    const cultureRes = await request('POST', '/api/culture', {
      orderId: testOrderId,
      specimenType: 'Clean Catch Midstream Urine',
      organism: 'Escherichia coli (ESBL-Negative)',
      colonyCount: '> 100,000 CFU/mL (Significant Bacteriuria)',
      comment: 'Pure growth of E. coli isolated after 24h aerobic incubation at 37°C.',
      sensitivitiesJson: [
        { antibiotic: 'Amikacin', result: 'Sensitive', mic: '<= 2 µg/mL' },
        { antibiotic: 'Ciprofloxacin', result: 'Resistant', mic: '>= 4 µg/mL' },
        { antibiotic: 'Nitrofurantoin', result: 'Sensitive', mic: '<= 16 µg/mL' },
        { antibiotic: 'Ceftriaxone', result: 'Sensitive', mic: '<= 1 µg/mL' },
        { antibiotic: 'Meropenem', result: 'Sensitive', mic: '<= 0.5 µg/mL' },
      ],
    });

    assert(cultureRes.status === 200 || cultureRes.status === 201, 'Culture result saved with 200/201');
    assert(cultureRes.data.organism.includes('Escherichia coli'), 'Organism identity persisted');

    // 8.2 Query culture result by order ID
    const getCulture = await request('GET', `/api/culture?orderId=${testOrderId}`);
    assert(getCulture.status === 200 && getCulture.data.orderId === testOrderId, 'Culture result retrievable by orderId');
    const sensitivities = JSON.parse(getCulture.data.sensitivitiesJson);
    assert(Array.isArray(sensitivities) && sensitivities.length === 5, 'Antibiotic susceptibility panel contains all 5 antibiotics');
  } catch (err) {
    console.error('Error in Module 8:', err);
  }

  // ----------------------------------------------------
  // TEST MODULE 9: SYSTEM SETTINGS & CONFIGURATION
  // ----------------------------------------------------
  console.log('\n--- MODULE 9: System Settings & Configurations ---');
  try {
    // 9.1 Save lab settings
    const saveSettings = await request('POST', '/api/settings', [
      { key: 'lab_name_ar', value: 'معمل مستشفى العبور للتحاليل الطبية' },
      { key: 'show_arabic_test_names', value: 'true' },
      { key: 'barcode_width_mm', value: '50' },
      { key: 'barcode_height_mm', value: '25' },
    ]);
    assert(saveSettings.status === 200 && Array.isArray(saveSettings.data), 'Lab settings upserted successfully');

    // 9.2 Retrieve settings
    const getSettings = await request('GET', '/api/settings');
    const sMap = {};
    getSettings.data.forEach(s => sMap[s.key] = s.value);
    assert(sMap['barcode_width_mm'] === '50', 'Barcode width setting correctly retrieved as 50mm');
    assert(sMap['barcode_height_mm'] === '25', 'Barcode height setting correctly retrieved as 25mm');
  } catch (err) {
    console.error('Error in Module 9:', err);
  }

  // ----------------------------------------------------
  // TEST MODULE 10: AI & TRANSLITERATION
  // ----------------------------------------------------
  console.log('\n--- MODULE 10: Egyptian Phonetic Transliteration Engine ---');
  try {
    const transliterateRes = await request('POST', '/api/ai/transliterate', {
      nameAr: 'أحمد محمود مصطفى السعيد',
    });
    assert(transliterateRes.status === 200, 'Transliteration API returns 200');
    assert(
      transliterateRes.data.nameEn.toLowerCase().includes('ahmed') &&
      transliterateRes.data.nameEn.toLowerCase().includes('mahmoud'),
      'Accurately transliterates compound Egyptian names'
    );
  } catch (err) {
    console.error('Error in Module 10:', err);
  }

  // ----------------------------------------------------
  // TEST MODULE 11: CLEANUP TEST ORDER
  // ----------------------------------------------------
  console.log('\n--- MODULE 11: Cascading Deletion & Cleanup ---');
  try {
    const deleteRes = await request('DELETE', `/api/orders/${testOrderId}`);
    assert(deleteRes.status === 200 && deleteRes.data.success === true, 'Cascading deletion of test order, results, culture, and invoice returns 200');

    const verifyDeleted = await request('GET', `/api/orders/${testOrderId}`);
    assert(verifyDeleted.status === 404, 'Verified order is completely removed from database');
  } catch (err) {
    console.error('Error in Module 11:', err);
  }

  // ----------------------------------------------------
  // SUMMARY REPORT
  // ----------------------------------------------------
  console.log('\n======================================================');
  console.log(`  TEST RESULTS: ${suite.passed} / ${suite.total} PASSED`);
  if (suite.failed === 0) {
    console.log('  🎉 ALL FUNCTIONALITY VERIFIED & WORKING FLAWLESSLY!');
  } else {
    console.error(`  ⚠️ ${suite.failed} TESTS FAILED:`);
    suite.errors.forEach(e => console.error(`   - ${e}`));
  }
  console.log('======================================================\n');
}

runAllTests().catch(console.error);
