# 📘 Complete Setup Guide - Google Sheets Integration & Free Hosting

## 🎯 Overview
This guide will help you set up your Maan Water Service Station app with:
- ✅ Google Sheets cloud storage
- ✅ Free hosting on Netlify
- ✅ Zero payment, forever!

---

## 📋 Prerequisites
- ✅ Google Account: maanservicestation@gmail.com
- ✅ GitHub account (free)
- ✅ Basic understanding of copy-paste 😊

---

## 🚀 PART 1: Google Sheets Setup (30 minutes)

### Step 1: Create Google Spreadsheet

1. Go to [Google Sheets](https://sheets.google.com)
2. Sign in with `maanservicestation@gmail.com`
3. Click **+ Blank** to create a new spreadsheet
4. Rename it to: **"Maan Service Station Database"**

### Step 2: Create Sheet Structure

Create the following sheets (tabs) in your spreadsheet:

#### **Sheet 1: Invoices**
Click **+** to add a new sheet, name it **"Invoices"**

Add these headers in Row 1:
```
Invoice ID | Date | Customer Name | Phone | Email | Vehicle Type | Vehicle Subtype | License Plate | Services | Subtotal | Tax | Total | Tips | Discount | Additional Charge | Notes | Employees | Status | Signature | Created At | Updated At
```

#### **Sheet 2: DailyExpenses**
Create sheet named **"DailyExpenses"**

Headers:
```
ID | Date | Name | Price | Quantity | Total | Type | Notes | Created At
```

#### **Sheet 3: MonthlyExpenses**
Create sheet named **"MonthlyExpenses"**

Headers:
```
ID | Date | Name | Price | Quantity | Total | Type | Notes | Created At
```

#### **Sheet 4: ExpenseHistory**
Create sheet named **"ExpenseHistory"**

Headers:
```
ID | Date | Type | Items | Total Amount | Month/Day | Timestamp
```

#### **Sheet 5: Employees**
Create sheet named **"Employees"**

Headers:
```
ID | Name | Username | Password | Role | Image URL | Status | Created At
```

#### **Sheet 6: Pricing**
Create sheet named **"Pricing"**

Headers:
```
Vehicle Type | Service Name | Price | Last Updated
```

#### **Sheet 7: CompanyDetails**
Create sheet named **"CompanyDetails"**

Headers:
```
ID | Name | Address | Phone | Email | GST | Logo URL | Other Details | Updated At
```

#### **Sheet 8: HeldInvoices**
Create sheet named **"HeldInvoices"**

Headers:
```
Invoice ID | Status | Hold Date | Customer | Amount | Notes
```

### Step 3: Get Spreadsheet ID

1. Look at your browser URL: 
   ```
   https://docs.google.com/spreadsheets/d/YOUR_SPREADSHEET_ID/edit
   ```
2. Copy the **YOUR_SPREADSHEET_ID** part
3. Save it in a notepad - you'll need it soon!

---

## 🔧 PART 2: Google Apps Script Setup (20 minutes)

### Step 1: Open Apps Script Editor

1. In your Google Sheet, click **Extensions** → **Apps Script**
2. A new tab will open with a code editor

### Step 2: Replace Code

1. Delete the default `function myFunction() {}` code
2. Open the file `d:\billing_app\google-apps-script\Code.gs`
3. Copy ALL the code from that file
4. Paste it into the Apps Script editor

### Step 3: Configure Spreadsheet ID

1. Find this line in the code (around line 20):
   ```javascript
   const SPREADSHEET_ID = 'YOUR_SPREADSHEET_ID_HERE';
   ```
2. Replace `YOUR_SPREADSHEET_ID_HERE` with the Spreadsheet ID you copied earlier
3. Should look like:
   ```javascript
   const SPREADSHEET_ID = '1aBcDeFgHiJkLmNoPqRsTuVwXyZ1234567890abcdef';
   ```

### Step 4: Save the Project

1. Click the **disk icon** or press `Ctrl+S`
2. Name the project: **"Maan Service Station Backend"**
3. Click **Save**

### Step 5: Deploy as Web App

1. Click **Deploy** → **New deployment**
2. Click the **gear icon** next to "Select type"
3. Choose **Web app**
4. Configure settings:
   - **Description**: "Maan Service Station API v1"
   - **Execute as**: **Me** (maanservicestation@gmail.com)
   - **Who has access**: **Anyone**
5. Click **Deploy**
6. You'll see a **Web app URL** - COPY THIS! It looks like:
   ```
   https://script.google.com/macros/s/AKfycbz.../exec
   ```
7. Save this URL in your notepad!

### Step 6: Test the API

1. Open a new browser tab
2. Paste your Web app URL and add `?action=ping` to the end:
   ```
   https://script.google.com/macros/s/YOUR_SCRIPT_ID/exec?action=ping
   ```
3. Press Enter
4. You should see:
   ```json
   {"success":true,"message":"Google Sheets API is working!"}
   ```
5. If you see this, **CONGRATS!** Your backend is working! 🎉

---

## 💻 PART 3: Configure React App (10 minutes)

### Step 1: Create Environment File

1. In your project folder (`d:\billing_app`), create a new file: `.env`
2. Add this content:
   ```
   VITE_GOOGLE_SCRIPT_URL=YOUR_WEB_APP_URL_HERE
   ```
3. Replace `YOUR_WEB_APP_URL_HERE` with the Web app URL you copied
4. Example:
   ```
   VITE_GOOGLE_SCRIPT_URL=https://script.google.com/macros/s/AKfycbz.../exec
   ```
5. Save the file

### Step 2: Update .gitignore

1. Open `d:\billing_app\.gitignore`
2. Add this line at the end:
   ```
   .env
   ```
3. Save the file (this keeps your URL secret)

### Step 3: Install Dependencies

Open PowerShell in your project folder and run:

```powershell
npm install
```

Wait for it to complete.

### Step 4: Test Locally

Run the development server:

```powershell
npm run dev
```

Open your browser to `http://localhost:5173` and test the app!

---

## 🌐 PART 4: Deploy to Netlify (15 minutes)

### Step 1: Prepare for Deployment

1. Make sure all your changes are saved
2. Build the project to check for errors:
   ```powershell
   npm run build
   ```
3. If successful, you'll see a `dist` folder created

### Step 2: Push to GitHub

If you don't have a GitHub repository yet:

1. Go to [GitHub](https://github.com)
2. Sign in or create an account
3. Click **+** → **New repository**
4. Name it: `maan-service-station`
5. Keep it **Private** (recommended)
6. Click **Create repository**

Now push your code:

```powershell
# Initialize git (if not already done)
git init

# Add all files
git add .

# Commit
git commit -m "Initial commit with Google Sheets integration"

# Add remote (replace USERNAME with your GitHub username)
git remote add origin https://github.com/USERNAME/maan-service-station.git

# Push to GitHub
git branch -M main
git push -u origin main
```

### Step 3: Deploy on Netlify

1. Go to [Netlify](https://www.netlify.com/)
2. Click **Sign up** and choose **GitHub** to sign in
3. After signing in, click **Add new site** → **Import an existing project**
4. Click **GitHub**
5. Authorize Netlify to access your GitHub
6. Select your repository: `maan-service-station`
7. Configure build settings:
   - **Branch to deploy**: `main`
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
8. Click **Advanced build settings**
9. Click **New variable** and add:
   - **Key**: `VITE_GOOGLE_SCRIPT_URL`
   - **Value**: Your Google Apps Script URL
10. Click **Deploy site**

Wait 2-3 minutes for deployment to complete!

### Step 4: Get Your Live URL

1. Once deployed, you'll see a URL like: `https://random-name-123.netlify.app`
2. Click on it to open your live app!
3. **BOOM! Your app is live!** 🚀

### Step 5: Customize Domain (Optional)

1. Click **Site settings** → **Change site name**
2. Enter: `maan-service-station`
3. Your new URL: `https://maan-service-station.netlify.app`

---

## 🎯 PART 5: Testing Everything (10 minutes)

### Test 1: Create Invoice
1. Open your live app
2. Login (use your credentials)
3. Create a new invoice
4. Check your Google Sheet - the invoice should appear!

### Test 2: Add Expense
1. Go to Expense Management
2. Add a daily expense
3. Check Google Sheet - should be there!

### Test 3: Offline Mode
1. Disconnect your internet
2. Try adding an invoice
3. It should work and save locally
4. Reconnect internet
5. The data should sync automatically!

---

## 🔄 PART 6: Automatic Sync Setup

Your app now has automatic syncing:

### How it Works:
1. **Online**: All changes instantly sync to Google Sheets
2. **Offline**: Changes are saved locally and queued
3. **Back Online**: Queue automatically processes and syncs

### Monitoring Sync:
- Check browser console (F12) for sync logs
- Look for ✅ and 📥 emoji indicators

---

## 📊 PART 7: Viewing Your Data

### In Google Sheets:
1. Go to your spreadsheet
2. Click on any sheet tab
3. See all your data in real-time!
4. You can edit directly in Sheets (advanced)

### In the App:
- All data is also accessible in the app
- Use the various management pages

---

## 🛠️ Troubleshooting

### Issue: "Script URL not configured"
**Solution**: Check your `.env` file has the correct URL

### Issue: "403 Forbidden" when calling API
**Solution**: 
1. Go back to Apps Script
2. Deploy → **Manage deployments**
3. Edit deployment
4. Change "Who has access" to **Anyone**
5. Update deployment

### Issue: Data not syncing
**Solution**:
1. Open browser console (F12)
2. Look for error messages
3. Check if you're online
4. Try refreshing the page

### Issue: Google Apps Script not found
**Solution**:
1. Make sure you're logged in to the correct Google account
2. Verify the spreadsheet ID is correct in Code.gs
3. Redeploy the script

---

## 🎉 Congratulations!

You now have:
- ✅ A fully functional business management app
- ✅ Cloud storage with Google Sheets
- ✅ Free hosting on Netlify
- ✅ Automatic sync (online/offline)
- ✅ Accessible from anywhere!
- ✅ **ZERO COST FOREVER!**

---

## 📞 Next Steps

1. **Customize**: Add your logo, company details
2. **Share**: Share the Netlify URL with your team
3. **Monitor**: Check Google Sheets regularly
4. **Backup**: Google Sheets auto-saves, but you can export to Excel anytime

---

## 🔐 Security Notes

1. **Never share** your Apps Script URL publicly
2. **Never commit** `.env` file to GitHub
3. **Use strong** passwords for employee accounts
4. **Regular backups**: Export Google Sheet monthly

---

## 📚 Useful Links

- **Your Google Sheet**: [Open from Google Drive]
- **Your Apps Script**: [Extensions → Apps Script]
- **Your Netlify Dashboard**: [app.netlify.com]
- **Your Live App**: [Your Netlify URL]

---

## 💡 Tips

1. **Auto-deploy**: Every time you push to GitHub, Netlify auto-deploys!
2. **Rollback**: Can rollback to previous versions in Netlify
3. **Analytics**: Enable Netlify Analytics to track visitors
4. **Forms**: Can add Netlify Forms for contact

---

**Need help?** Check the browser console (F12) for detailed error messages!

**Made with ❤️ for Maan Water Service Station**
