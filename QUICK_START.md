# ⚡ QUICK START - 30 SECOND CHECKLIST

---

## ✅ **RIGHT NOW - DO THESE 4 THINGS:**

### **1️⃣ Check .env File (10 sec)**
```powershell
cat .env
```
Should show: `VITE_GOOGLE_SCRIPT_URL=https://script...`

❌ **If empty/missing:** Create it with your Google Apps Script URL

---

### **2️⃣ Restart Dev Server (10 sec)**
```powershell
Ctrl+C          # Stop
npm run dev     # Start
```

⚠️ **MUST restart after editing .env!**

---

### **3️⃣ Test Setup (5 sec)**
1. Open: http://localhost:5173  
2. Press F12 (console)
3. Type: `testGoogleSheets()`

✅ **Should see:** "🎉 GOOGLE SHEETS IS READY TO USE!"
❌ **If error:** Read the error message - it tells you what to fix!

---

### **4️⃣ Create Invoice (5 sec)**
1. Create test invoice
2. Check console
3. See: ✅ Invoice synced to Google Sheets
4. Check Google Spreadsheet

---

## 🐛 **MOST COMMON ISSUES:**

| Problem | Why | Fix |
|---------|-----|-----|
| `undefined` URL | `.env` not loaded | Restart dev server |
| "Cannot connect" | Script not deployed | Deploy Google Apps Script |
| No sync message | Old code cached | Hard refresh (Ctrl+F5) |
| Wrong port | Docs show :3000 | Use :5173 (Vite default) |

---

## 📖 **NEED HELP?**

1. **FIXES_APPLIED.md** - What we just fixed
2. **TROUBLESHOOTING.md** - Detailed help
3. **SETUP_GUIDE.md** - Full setup

---

**🎯 Run `testGoogleSheets()` - It will tell you exactly what's wrong!**
