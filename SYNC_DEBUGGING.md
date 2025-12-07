# 🔍 SYNC ISSUE DEBUGGING GUIDE

**Problem:** Invoice saves locally but doesn't sync to Google Sheets

---

## 📋 **STEP-BY-STEP DEBUG**

### **Step 1: Check Browser Console**

**Do this RIGHT NOW:**

1. Open your app: http://localhost:3000
2. Press **F12** to open DevTools
3. Go to **Console** tab
4. **Clear all messages** (trash can icon)
5. **Create a new test invoice**
6. **Watch the console closely**

---

### **What Messages Do You See?**

#### **✅ GOOD - Should See:**
```
✅ Invoice saved to localStorage
✅ Invoice synced to Google Sheets
```

#### **⚠️ WARNING - Might See:**
```
✅ Invoice saved to localStorage
⚠️ Invoice saved locally but not synced to cloud: [error message]
```

#### **❌ ERROR - Might See:**
```
✅ Invoice saved to localStorage
❌ Google Sheets sync error (invoice still saved locally): [error details]
```

---

## 🔍 **Based on Console Message:**

### **Case A: You See "✅ Invoice synced to Google Sheets"**

**This means the sync WAS successful!**

**But data not in sheet? Check:**

1. **Are you looking at the RIGHT spreadsheet?**
   - Open the spreadsheet you configured in Apps Script
   - Check the SPREADSHEET_ID in `Code.gs` line 20
   - Make sure it matches the sheet you're looking at

2. **Check the "Invoices" sheet tab**
   - Is there a sheet named exactly "Invoices"?
   - Look in Row 2 and below (Row 1 is headers)
   - Scroll right to see all columns

3. **Check Apps Script Execution Log**
   - In Apps Script editor
   - View → Execution log
   - See if there are any errors

**→ If still no data, go to Section B below**

---

### **Case B: You See Warning or Error Message**

**Copy the EXACT error message and check below:**

#### **Error: "Cannot read property 'env' of undefined"**
**Fix:** Environment variable issue
```javascript
// In console, check:
import.meta.env.VITE_GOOGLE_SCRIPT_URL
```
Should show URL, not undefined

#### **Error: "Failed to fetch"**
**Fix:** Network or CORS issue
- Check internet connection
- Google Apps Script might not be deployed properly
- Re-deploy the script

#### **Error: "Unexpected token" or JSON parse error**
**Fix:** Google Apps Script response issue
- Test the script directly: Open in browser
  ```
  YOUR_SCRIPT_URL?action=ping
  ```
- Should return: `{"success":true,"message":"Google Sheets API is working!"}`

---

### **Case C: You See NOTHING After "Invoice saved to localStorage"**

**This means the Google Sheets service isn't being called!**

**Debug:**

1. **Check if service is imported:**
   ```javascript
   // In console:
   import('../services/googleSheetsService.js').then(m => console.log(m))
   ```
   Should load without errors

2. **Check if service has URL:**
   ```javascript
   // In console:
   import('../services/googleSheetsService.js').then(m => console.log('URL:', m.default.scriptURL))
   ```
   Should show your Google Apps Script URL

3. **Manually test sync:**
   ```javascript
   // Get the last invoice
   const invoices = JSON.parse(localStorage.getItem('maanWaterServiceInvoices'));
   const lastInvoice = invoices[invoices.length - 1];
   console.log('Last invoice:', lastInvoice);
   
   // Try to sync it
   import('../services/googleSheetsService.js').then(async m => {
     const result = await m.default.saveInvoice(lastInvoice);
     console.log('Manual sync result:', result);
   });
   ```

---

## 🧪 **DETAILED NETWORK CHECK**

### **Check Network Tab:**

1. Open DevTools (F12)
2. Go to **Network** tab
3. **Clear** (trash icon)
4. **Create invoice**
5. **Look for request** to `script.google.com`

**What do you see?**

#### **✅ If you see the request:**
- Click on it
- Check **Status**: Should be 200
- Check **Response** tab: Should show `{"success":true,...}`
- Check **Preview** tab: Should show data

**If status is:**
- `Failed` or `(pending)` → Network issue
- `403` or `401` → Permission issue
- `404` → Wrong URL
- `500` → Server error in Apps Script

#### **❌ If you DON'T see any request:**
**The service isn't being called!**

**Fix:**
- Refresh page (Ctrl+F5)
- Clear browser cache
- Try in incognito mode

---

## 🔧 **COMMON FIXES**

### **Fix 1: Clear Cache & Hard Refresh**
```
Ctrl + Shift + R  (Windows/Linux)
Cmd + Shift + R   (Mac)
```

### **Fix 2: Check Apps Script Deployment**

1. Open Google Apps Script editor
2. Click **Deploy** → **Manage deployments**
3. Make sure status is **Active**
4. Copy the **Web app URL**
5. Verify it matches your `.env` file

### **Fix 3: Re-deploy Apps Script**

1. Apps Script editor
2. **Deploy** → **Manage deployments**
3. Click pencil icon (edit)
4. **Version**: Select **New** version
5. Click **Deploy**
6. **Test** the new URL

### **Fix 4: Check Spreadsheet Headers**

Make sure "Invoices" sheet has these headers in Row 1:
```
Invoice ID | Date | Customer Name | Customer Phone | Customer Email | ...
```

(See `SETUP_GUIDE.md` for complete list)

---

## 🎯 **QUICK DIAGNOSTIC COMMAND**

**Run this in browser console:**

```javascript
// Complete diagnostic
async function diagnoseSyncIssue() {
  console.log('🔍 SYNC DIAGNOSTIC');
  console.log('==================\n');
  
  // 1. Check environment
  console.log('1️⃣ Environment:');
  const url = import.meta.env.VITE_GOOGLE_SCRIPT_URL;
  console.log('   URL:', url || '❌ NOT SET');
  
  // 2. Load service
  console.log('\n2️⃣ Loading service...');
  try {
    const { default: service } = await import('../services/googleSheetsService.js');
    console.log('   ✅ Service loaded');
    console.log('   Service URL:', service.scriptURL);
    console.log('   Is Online:', service.isOnline);
    
    // 3. Get last invoice
    console.log('\n3️⃣ Getting last invoice...');
    const invoices = JSON.parse(localStorage.getItem('maanWaterServiceInvoices') || '[]');
    if (invoices.length === 0) {
      console.log('   ❌ No invoices found! Create one first.');
      return;
    }
    const lastInvoice = invoices[invoices.length - 1];
    console.log('   ✅ Found invoice:', lastInvoice.id);
    
    // 4. Test sync
    console.log('\n4️⃣ Testing sync...');
    const result = await service.saveInvoice(lastInvoice);
    console.log('   Result:', result);
    
    if (result.success) {
      console.log('\n✅ SYNC SUCCESSFUL!');
      console.log('Check your Google Sheet now!');
    } else {
      console.log('\n❌ SYNC FAILED!');
      console.log('Error:', result.error);
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

diagnoseSyncIssue();
```

**Copy this entire block, paste in console, and press Enter!**

---

## 📞 **WHAT TO DO NEXT**

### **1. Run the diagnostic command above**

### **2. Tell me:**
- What messages appeared in console when creating invoice?
- Did you see a request in Network tab to `script.google.com`?
- What did the diagnostic command show?

### **3. Check your Google Sheet:**
- Are you looking at the correct spreadsheet?
- Is there an "Invoices" sheet tab?
- Does Row 1 have headers?

---

## 🎯 **MOST LIKELY ISSUES**

1. **Wrong Spreadsheet ID** (90% of cases)
   - Check `Code.gs` line 20
   - Make sure it matches the sheet you're viewing

2. **Missing Headers** (5% of cases)
   - "Invoices" sheet needs headers in Row 1
   - See SETUP_GUIDE.md for exact headers

3. **Network/Deployment Issue** (5% of cases)
   - Apps Script not deployed correctly
   - CORS or network blocking

---

**🔍 Run the diagnostic command and tell me the results!**
