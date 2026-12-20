/**
 * Google Sheets Integration - Quick Diagnostic Tool
 * 
 * Open browser console (F12) and run: window.testGoogleSheets()
 */

// Test if Google Sheets service is configured
window.testGoogleSheets = async function () {
    console.log('🔍 GOOGLE SHEETS DIAGNOSTIC TEST');
    console.log('================================\n');

    // 1. Check if .env is configured
    console.log('1️⃣ Checking Environment Configuration...');
    const scriptURL = import.meta.env.VITE_GOOGLE_SCRIPT_URL;

    if (!scriptURL) {
        console.error('❌ VITE_GOOGLE_SCRIPT_URL is NOT configured!');
        console.log('\n📋 TO FIX:');
        console.log('1. Create .env file in project root');
        console.log('2. Add: VITE_GOOGLE_SCRIPT_URL=YOUR_APPS_SCRIPT_URL');
        console.log('3. Restart dev server: npm run dev\n');
        return;
    }

    console.log('✅ Environment configured');
    console.log('   URL:', scriptURL, '\n');

    if (scriptURL.endsWith('/dev')) {
        console.warn('⚠️ WARNING: Using a /dev URL suffix.');
        console.warn('   /dev URLs require active Google login and often cause CORS errors.');
        console.warn('   For public access, use a versioned /exec URL.\n');
    }

    // 2. Check if service loads
    console.log('2️⃣ Checking Google Sheets Service...');
    try {
        const { default: googleSheetsService } = await import('../services/googleSheetsService.js');
        console.log('✅ Google Sheets service loaded');

        // 3. Check service status
        console.log('\n3️⃣ Checking Service Status...');
        const status = googleSheetsService.getSyncStatus();
        console.log('📊 Status:', status);

        // 4. Test ping
        console.log('\n4️⃣ Testing Connection to Google Apps Script...');
        console.log('   Pinging:', scriptURL + '?action=ping');

        try {
            const response = await fetch(scriptURL + '?action=ping');
            const data = await response.json();

            if (data.success) {
                console.log('✅ SUCCESS! Connected to Google Apps Script');
                console.log('   Response:', data);
                console.log('\n🎉 GOOGLE SHEETS IS READY TO USE!\n');
            } else {
                console.error('❌ Google Apps Script returned error:', data);
                console.log('\n📋 TO FIX:');
                console.log('1. Check your Google Apps Script deployment');
                console.log('2. Make sure it\'s deployed as Web App');
                console.log('3. Access should be set to "Anyone"\n');
            }
        } catch (fetchError) {
            console.error('❌ Cannot connect to Google Apps Script');
            console.error('   Error:', fetchError.message);
            console.log('\n📋 POSSIBLE ISSUES:');
            console.log('1. Google Apps Script URL is incorrect');
            console.log('2. Script not deployed or deployment URL expired');
            console.log('3. CORS issues - check script deployment settings');
            console.log('4. No internet connection\n');
        }

    } catch (serviceError) {
        console.error('❌ Cannot load Google Sheets service');
        console.error('   Error:', serviceError);
    }
};

// Test localStorage data
window.checkLocalData = function () {
    console.log('💾 LOCAL STORAGE DATA CHECK');
    console.log('============================\n');

    const keys = [
        'maanWaterServiceInvoices',
        'heldInvoices',
        'maanWaterServiceEmployees',
        'maanWaterServicePricing',
        'maanWaterCompanyDetails'
    ];

    keys.forEach(key => {
        const data = localStorage.getItem(key);
        if (data) {
            try {
                const parsed = JSON.parse(data);
                const count = Array.isArray(parsed) ? parsed.length : Object.keys(parsed).length;
                console.log(`✅ ${key}: ${count} items`);
            } catch (e) {
                console.log(`⚠️ ${key}: exists but cannot parse`);
            }
        } else {
            console.log(`❌ ${key}: not found`);
        }
    });

    console.log('\n');
};

// Auto-run basic check
console.log('📦 Google Sheets Diagnostic Tool Loaded');
console.log('🔧 Commands available:');
console.log('   - window.testGoogleSheets()  - Full diagnostic');
console.log('   - window.checkLocalData()    - Check local data');
console.log('\n💡 Run: testGoogleSheets() to start\n');
