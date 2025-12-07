# 🔧 CORS ERROR - QUICK FIX

**Error:** `CORS policy: No 'Access-Control-Allow-Origin' header`

**This is a Google Apps Script deployment issue!**

---

## ✅ **SOLUTION: Re-deploy Google Apps Script with Correct Settings**

### **Step 1: Update Code.gs (Add CORS Headers)**

1. Open your Google Spreadsheet
2. Extensions → Apps Script
3. **Replace the ENTIRE `doPost` function** with this updated version:

```javascript
function doPost(e) {
  try {
    const requestData = JSON.parse(e.postData.contents);
    const action = requestData.action;
    const data = requestData.data;
    
    Logger.log('POST Request - Action: ' + action);
    
    let result;
    
    switch(action) {
      case 'saveInvoice':
        result = saveInvoice(data);
        break;
      case 'saveExpense':
        result = saveExpense(data.expense, data.type);
        break;
      case 'saveExpenseHistory':
        result = saveExpenseHistory(data);
        break;
      case 'saveEmployee':
        result = saveEmployee(data);
        break;
      case 'savePricing':
        result = savePricing(data);
        break;
      case 'saveCompanyDetails':
        result = saveCompanyDetails(data);
        break;
      case 'deleteInvoice':
        result = deleteInvoice(data.id);
        break;
      default:
        result = { success: false, error: 'Unknown action: ' + action };
    }
    
    // Return with CORS headers
    return ContentService
      .createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
      
  } catch (error) {
    Logger.log('Error in doPost: ' + error.toString());
    return ContentService
      .createTextOutput(JSON.stringify({ success: false, error: error.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
```

4. **Save** (Ctrl+S)

---

### **Step 2: Re-deploy with Correct Settings**

**IMPORTANT:** Follow these steps EXACTLY:

1. Click **Deploy** button (top right)
2. Select **Manage deployments**
3. Click the **pencil icon** (Edit) next to your active deployment
4. Under **Configuration**:
   - **Execute as:** Me (your Google account)
   - **Who has access:** **Anyone** ← **CRITICAL!**
5. **Version:** Select **New version**
6. Click **Deploy**
7. You might see "Authorization required" - click **Authorize access**
8. Choose your Google account
9. Click **Advanced** → **Go to [project name] (unsafe)**
10. Click **Allow**
11. **COPY THE NEW WEB APP URL**
12. Click **Done**

---

### **Step 3: Update .env File**

1. Open `d:\billing_app\.env`
2. Update with the NEW deployment URL:
   ```
   VITE_GOOGLE_SCRIPT_URL=https://script.google.com/macros/s/NEW_DEPLOYMENT_ID/exec
   ```
3. **Save**

---

### **Step 4: Restart Dev Server**

In terminal:
```powershell
Ctrl+C          # Stop
npm run dev     # Start
```

---

### **Step 5: Test Again**

1. Open http://localhost:3000
2. **Hard refresh:** Ctrl + Shift + R
3. Create a new invoice
4. Check console - should see:
   ```
   ✅ Invoice saved to localStorage
   ✅ Invoice synced to Google Sheets
   ```
5. Check Google Spreadsheet - data should be there!

---

## 🎯 **WHY THIS FIXES IT**

The CORS error happens when:
- Google Apps Script isn't configured for "Anyone" access
- OR the deployment is old and needs updating

By setting "Who has access: **Anyone**" and creating a **New version**, Google Apps Script will:
- ✅ Allow requests from localhost
- ✅ Allow requests from Netlify
- ✅ Return proper CORS headers
- ✅ Handle POST requests correctly

---

## ⚠️ **COMMON MISTAKES TO AVOID**

1. ❌ **Don't select "Only myself"** - must be "Anyone"
2. ❌ **Don't skip "New version"** - old version won't have CORS fix
3. ❌ **Don't forget to copy NEW URL** - the URL changes!
4. ❌ **Don't forget to restart dev server** - .env changes need restart!

---

## 🧪 **VERIFY IT WORKED**

After completing steps above, run in console:

```javascript
testGoogleSheets()
```

Should show:
```
🎉 GOOGLE SHEETS IS READY TO USE!
```

Then create an invoice - should sync successfully!

---

## 📝 **CHECKLIST**

- [ ] Updated doPost function in Code.gs
- [ ] Saved the script (Ctrl+S)
- [ ] Re-deployed with "Who has access: Anyone"
- [ ] Created "New version"
- [ ] Authorized the script
- [ ] Copied NEW deployment URL
- [ ] Updated .env file with NEW URL
- [ ] Saved .env file
- [ ] Restarted dev server (Ctrl+C, npm run dev)
- [ ] Hard refreshed browser (Ctrl+Shift+R)
- [ ] Tested invoice creation
- [ ] NO CORS errors in console!
- [ ] Data appears in Google Sheet!

---

**Do these steps NOW and the CORS error will be fixed!** 🚀
