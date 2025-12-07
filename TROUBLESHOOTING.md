# 🔧 TROUBLESHOOTING GUIDE - Quick Fix

**Updated:** December 7, 2024, 1:17 PM IST

---

## 🚨 **YOUR CURRENT ISSUES**

### ✅ **Issue 1: Port Number - ALREADY CORRECT**
- Your app runs on `http://localhost:5173` (Vite default)
- The documentation is correct
- ✅ No fix needed

### ❌ **Issue 2: Data Not Syncing to Google Sheets**
This is the main issue we need to fix!

---

## 🔍 **DIAGNOSTIC STEPS**

I've just added a diagnostic tool to your app. Follow these steps:

### **Step 1: Open Your App**
```
http://localhost:5173
```

### **Step 2: Open Browser Console**
Press `F12` or:
- **Chrome/Edge**: Right-click → Inspect → Console
- **Firefox**: Right-click → Inspect Element → Console

### **Step 3: Run Diagnostic**
In the console, type:
```javascript
testGoogleSheets()
```

This will tell you EXACTLY what's wrong!

---

## 📋 **COMMON ISSUES & FIXES**

### **Problem A: "VITE_GOOGLE_SCRIPT_URL is NOT configured"**

**Fix:**
1. Check if `.env` file exists in `d:\billing_app\`
2. Open `.env` file
3. Make sure it has this line:
   ```
   VITE_GOOGLE_SCRIPT_URL=https://script.google.com/macros/s/YOUR_SCRIPT_ID/exec
   ```
4. Replace `YOUR_SCRIPT_ID` with your actual Google Apps Script deployment URL
5. **IMPORTANT**: After editing `.env`, you MUST restart the dev server:
   ```powershell
   # Press Ctrl+C in terminal to stop
   npm run dev
   ```

---

### **Problem B: "Cannot connect to Google Apps Script"**

This means the `.env` is configured but the URL is wrong or script isn't deployed.

**Fix:**

#### **Check 1: Is Google Apps Script Deployed?**
1. Open Google Sheets
2. Extensions → Apps Script
3. Click **Deploy** → **Manage deployments**
4. Is there an "Active" deployment?
   - ✅ YES: Copy the Web app URL
   - ❌ NO: Follow deployment steps below

#### **Check 2: Deploy Google Apps Script**
1. In Apps Script editor, click **Deploy** → **New deployment**
2. Click gear icon ⚙️ next to "Select type"
3. Choose **Web app**
4. Settings:
   - Description: "Maan Service API v1"
   - Execute as: **Me** (your Google account)
   - Who has access: **Anyone**
5. Click **Deploy**
6. **COPY the Web app URL** (looks like: `https://script.google.com/macros/s/AKfycbz.../exec`)
7. You might need to authorize - click "Authorize access"
8. Choose your Google account
9. Click "Advanced" → "Go to <project name> (unsafe)" → "Allow"
10. Copy the deployment URL

#### **Check 3: Update .env**
1. Open `d:\billing_app\.env`
2. Update the URL:
   ```
   VITE_GOOGLE_SCRIPT_URL=https://script.google.com/macros/s/YOUR_ACTUAL_ID/exec
   ```
3. Save file
4. **Restart dev server**: Stop (`Ctrl+C`) and run `npm run dev`

---

### **Problem C: "Google Apps Script returned error"**

**Fix:**
1. Check if you updated the Spreadsheet ID in `Code.gs` (line ~20):
   ```javascript
   const SPREADSHEET_ID = 'YOUR_SPREADSHEET_ID_HERE';
   ```
2. Get your Spreadsheet ID from the URL:
   ```
   https://docs.google.com/spreadsheets/d/COPY_THIS_PART/edit
   ```
3. Update `Code.gs` and save
4. **Redeploy**: Deploy → Manage deployments → Edit (pencil icon) → Version: New version → Deploy

---

## 🎯 **COMPLETE SETUP CHECKLIST**

Use this to verify everything is correct:

### **✅ Google Spreadsheet**
- [ ] Created spreadsheet: "Maan Service Station Database"
- [ ] Has 8 sheets: Invoices, DailyExpenses, MonthlyExpenses, ExpenseHistory, Employees, Pricing, CompanyDetails, HeldInvoices
- [ ] Each sheet has headers in Row 1

### **✅ Google Apps Script**
- [ ] Opened: Extensions → Apps Script
- [ ] Pasted code from `d:\billing_app\google-apps-script\Code.gs`
- [ ] Updated `SPREADSHEET_ID` on line 20
- [ ] Saved project (Ctrl+S)
- [ ] Deployed as Web app
- [ ] Execute as: Me
- [ ] Who has access: Anyone
- [ ] Authorized permissions
- [ ] Copied deployment URL

### **✅ Local Project**
- [ ] `.env` file exists in `d:\billing_app\`
- [ ] `.env` contains: `VITE_GOOGLE_SCRIPT_URL=<your_url>`
- [ ] Restarted dev server after editing `.env`
- [ ] App opens at `http://localhost:5173`

---

## 🧪 **TEST YOUR SETUP**

### **Test 1: Check Console on Load**
1. Open `http://localhost:5173`
2. Open Console (F12)
3. Run: `testGoogleSheets()`
4. Should see: `🎉 GOOGLE SHEETS IS READY TO USE!`

### **Test 2: Create Invoice**
1. Create a new invoice
2. Check console - should see:
   ```
   ✅ Invoice saved to localStorage
   ✅ Invoice synced to Google Sheets
   ```
3. Open your Google Spreadsheet
4. Check "Invoices" sheet
5. Your invoice should be there!

### **Test 3: Check Local Data**
In console, run:
```javascript
checkLocalData()
```

Should show your invoices count.

---

## 🔑 **QUICK REFERENCE**

### **Important URLs:**
- **Dev Server**: http://localhost:5173
- **Google Sheets**: [Your spreadsheet URL]
- **Apps Script**: https://script.google.com

### **Important Files:**
- **Environment**: `d:\billing_app\.env`
- **Backend Script**: `d:\billing_app\google-apps-script\Code.gs`
- **Frontend Service**: `d:\billing_app\src\services\googleSheetsService.js`

### **Console Commands:**
```javascript
// Test Google Sheets connection
testGoogleSheets()

// Check local data
checkLocalData()

// Check service status (requires service import)
import('./services/googleSheetsService.js').then(m => console.log(m.default.getSyncStatus()))
```

---

## 🆘 **STILL NOT WORKING?**

### **Step-by-Step Debug:**

1. **Check .env file:**
   ```powershell
   cat .env
   ```
   Should show: `VITE_GOOGLE_SCRIPT_URL=https://...`

2. **Check if environment loaded:**
   - Open Console
   - Type: `import.meta.env.VITE_GOOGLE_SCRIPT_URL`
   - Should show your URL
   - If shows `undefined`, your `.env` isn't loaded → Restart dev server!

3. **Test Google Apps Script directly:**
   - Copy your Google Apps Script URL
   - Add `?action=ping` to the end
   - Paste in browser address bar
   - Should see: `{"success":true,"message":"Google Sheets API is working!"}`

4. **Check Network Tab:**
   - Open DevTools (F12)
   - Go to Network tab
   - Create an invoice
   - Look for request to `script.google.com`
   - Check the response

---

## 💡 **MOST COMMON MISTAKE**

**❌ Forgot to restart dev server after editing `.env`**

**Fix:**
```powershell
# In terminal running npm run dev
Ctrl+C    # Stop server
npm run dev   # Start again
```

Environment variables are only loaded when the server starts!

---

## ✅ **SUCCESS INDICATORS**

You'll know it's working when:

1. ✅ Console shows: "✅ Invoice synced to Google Sheets"
2. ✅ No error messages in console
3. ✅ `testGoogleSheets()` passes all checks
4. ✅ Data appears in Google Spreadsheet within seconds

---

## 📞 **NEXT STEPS**

Once you see "✅ Invoice synced to Google Sheets" in console:

1. ✅ Create a few test invoices
2. ✅ Verify they appear in Google Sheets
3. ✅ Test on mobile (use your local IP)
4. ✅ Follow `DEPLOYMENT_CHECKLIST.md` to deploy to Netlify

---

**🎯 Run `testGoogleSheets()` in console right now to see what's wrong!**
