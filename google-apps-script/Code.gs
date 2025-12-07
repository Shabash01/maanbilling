/**
 * Google Apps Script - Maan Water Service Station Backend
 * 
 * This script acts as a serverless backend for the billing app
 * Deploy this as a Web App in Google Apps Script
 * 
 * SETUP INSTRUCTIONS:
 * 1. Go to https://script.google.com/
 * 2. Create a new project: "Maan Service Station Backend"
 * 3. Copy this code into Code.gs
 * 4. Create a new Google Spreadsheet
 * 5. Copy the spreadsheet ID (from the URL)
 * 6. Paste it below in SPREADSHEET_ID
 * 7. Deploy > New deployment > Web app
 * 8. Execute as: Me (maanservicestation@gmail.com)
 * 9. Who has access: Anyone
 * 10. Copy the deployment URL to your React app
 */

// ========================================
// CONFIGURATION
// ========================================

const SPREADSHEET_ID = '1OvG3LjsOb_sZvB_JXY9kdjkdA234d_r8boyd5w3Cixcs'; // Maan Service Station Database

// Sheet names
const SHEETS = {
  INVOICES: 'Invoices',
  DAILY_EXPENSES: 'DailyExpenses',
  MONTHLY_EXPENSES: 'MonthlyExpenses',
  EXPENSE_HISTORY: 'ExpenseHistory',
  EMPLOYEES: 'Employees',
  PRICING: 'Pricing',
  COMPANY_DETAILS: 'CompanyDetails',
  HELD_INVOICES: 'HeldInvoices',
  EXPENSE_PRODUCTS: 'ExpenseProducts',
  MONTHLY_ITEMS: 'MonthlyItems'
};

// ========================================
// MAIN HANDLERS
// ========================================

/**
 * Handle GET requests
 */
function doGet(e) {
  try {
    const action = e.parameter.action;
    const data = e.parameter.data ? JSON.parse(e.parameter.data) : null;
    
    Logger.log('GET Request - Action: ' + action);
    
    let result;
    
    switch(action) {
      case 'ping':
        result = { success: true, message: 'Google Sheets API is working!' };
        break;
      case 'getInvoices':
        result = getInvoices();
        break;
      case 'getExpenses':
        result = getExpenses(data?.type || 'daily');
        break;
      case 'getEmployees':
        result = getEmployees();
        break;
      case 'getPricing':
        result = getPricing();
        break;
      case 'getCompanyDetails':
        result = getCompanyDetails();
        break;
      case 'getExpenseHistory':
        result = getExpenseHistory();
        break;
      default:
        result = { success: false, error: 'Unknown action: ' + action };
    }
    
    return createJsonResponse(result);
  } catch (error) {
    Logger.log('Error in doGet: ' + error.toString());
    return createJsonResponse({ success: false, error: error.toString() });
  }
}

/**
 * Handle POST requests
 */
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
      case 'deleteInvoice':
        result = deleteInvoice(data.id);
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
      case 'syncAll':
        result = syncAll(data);
        break;
      default:
        result = { success: false, error: 'Unknown action: ' + action };
    }
    
    return createJsonResponse(result);
  } catch (error) {
    Logger.log('Error in doPost: ' + error.toString());
    return createJsonResponse({ success: false, error: error.toString() });
  }
}

// ========================================
// INVOICE OPERATIONS
// ========================================

function getInvoices() {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName(SHEETS.INVOICES);
    
    // Create sheet if it doesn't exist
    if (!sheet) {
      sheet = ss.insertSheet(SHEETS.INVOICES);
      // Add headers
      sheet.appendRow([
        'Invoice ID', 'Date', 'Customer Name', 'Phone', 'Email', 
        'Vehicle Type', 'Vehicle Subtype', 'License Plate', 'Services', 
        'Subtotal', 'Tax', 'Total', 'Tips', 'Discount', 'Additional Charge',
        'Notes', 'Employees', 'Status', 'Signature', 'Created At', 'Updated At'
      ]);
    }
    
    const data = sheet.getDataRange().getValues();
    
    if (data.length <= 1) {
      return { success: true, data: [] };
    }
    
    // Convert to array of objects
    const headers = data[0];
    const invoices = [];
    
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const invoice = {
        id: row[0],
        date: row[1],
        customerName: row[2],
        phone: row[3],
        email: row[4],
        vehicleType: row[5],
        vehicleSubtype: row[6],
        licensePlate: row[7],
        services: row[8] ? JSON.parse(row[8]) : [],
        subtotal: parseFloat(row[9]) || 0,
        tax: parseFloat(row[10]) || 0,
        total: parseFloat(row[11]) || 0,
        tips: parseFloat(row[12]) || 0,
        discount: parseFloat(row[13]) || 0,
        additionalCharge: parseFloat(row[14]) || 0,
        notes: row[15],
        employees: row[16] ? JSON.parse(row[16]) : [],
        status: row[17] || 'pending',
        signature: row[18],
        createdAt: row[19],
        updatedAt: row[20]
      };
      invoices.push(invoice);
    }
    
    return { success: true, data: invoices };
  } catch (error) {
    Logger.log('Error in getInvoices: ' + error.toString());
    return { success: false, error: error.toString() };
  }
}

function saveInvoice(invoice) {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName(SHEETS.INVOICES);
    
    if (!sheet) {
      sheet = ss.insertSheet(SHEETS.INVOICES);
      sheet.appendRow([
        'Invoice ID', 'Date', 'Customer Name', 'Phone', 'Email', 
        'Vehicle Type', 'Vehicle Subtype', 'License Plate', 'Services', 
        'Subtotal', 'Tax', 'Total', 'Tips', 'Discount', 'Additional Charge',
        'Notes', 'Employees', 'Status', 'Signature', 'Created At', 'Updated At'
      ]);
    }
    
    const data = sheet.getDataRange().getValues();
    let rowIndex = -1;
    
    // Find existing invoice
    for (let i = 1; i < data.length; i++) {
      if (data[i][0] === invoice.id) {
        rowIndex = i + 1; // +1 because sheet rows are 1-indexed
        break;
      }
    }
    
    const row = [
      invoice.id,
      invoice.date,
      invoice.customerName || '',
      invoice.phone || '',
      invoice.email || '',
      invoice.vehicleType || '',
      invoice.vehicleSubtype || '',
      invoice.licensePlate || '',
      JSON.stringify(invoice.services || []),
      invoice.subtotal || 0,
      invoice.tax || 0,
      invoice.total || 0,
      invoice.tips || 0,
      invoice.discount || 0,
      invoice.additionalCharge || 0,
      invoice.notes || '',
      JSON.stringify(invoice.employees || []),
      invoice.status || 'pending',
      invoice.signature || '',
      invoice.createdAt || new Date().toISOString(),
      new Date().toISOString()
    ];
    
    if (rowIndex > 0) {
      // Update existing row
      sheet.getRange(rowIndex, 1, 1, row.length).setValues([row]);
    } else {
      // Add new row
      sheet.appendRow(row);
    }
    
    return { success: true, message: 'Invoice saved successfully' };
  } catch (error) {
    Logger.log('Error in saveInvoice: ' + error.toString());
    return { success: false, error: error.toString() };
  }
}

function deleteInvoice(invoiceId) {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName(SHEETS.INVOICES);
    
    if (!sheet) {
      return { success: false, error: 'Invoices sheet not found' };
    }
    
    const data = sheet.getDataRange().getValues();
    
    for (let i = 1; i < data.length; i++) {
      if (data[i][0] === invoiceId) {
        sheet.deleteRow(i + 1);
        return { success: true, message: 'Invoice deleted successfully' };
      }
    }
    
    return { success: false, error: 'Invoice not found' };
  } catch (error) {
    Logger.log('Error in deleteInvoice: ' + error.toString());
    return { success: false, error: error.toString() };
  }
}

// ========================================
// EXPENSE OPERATIONS
// ========================================

function getExpenses(type) {
  try {
    const sheetName = type === 'daily' ? SHEETS.DAILY_EXPENSES : SHEETS.MONTHLY_EXPENSES;
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName(sheetName);
    
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
      sheet.appendRow([
        'ID', 'Date', 'Name', 'Price', 'Quantity', 'Total', 'Type', 'Notes', 'Created At'
      ]);
    }
    
    const data = sheet.getDataRange().getValues();
    
    if (data.length <= 1) {
      return { success: true, data: [] };
    }
    
    const expenses = [];
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      expenses.push({
        id: row[0],
        date: row[1],
        name: row[2],
        price: parseFloat(row[3]) || 0,
        quantity: parseFloat(row[4]) || 1,
        total: parseFloat(row[5]) || 0,
        type: row[6],
        notes: row[7],
        createdAt: row[8]
      });
    }
    
    return { success: true, data: expenses };
  } catch (error) {
    Logger.log('Error in getExpenses: ' + error.toString());
    return { success: false, error: error.toString() };
  }
}

function saveExpense(expense, type) {
  try {
    const sheetName = type === 'daily' ? SHEETS.DAILY_EXPENSES : SHEETS.MONTHLY_EXPENSES;
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName(sheetName);
    
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
      sheet.appendRow([
        'ID', 'Date', 'Name', 'Price', 'Quantity', 'Total', 'Type', 'Notes', 'Created At'
      ]);
    }
    
    const data = sheet.getDataRange().getValues();
    let rowIndex = -1;
    
    for (let i = 1; i < data.length; i++) {
      if (data[i][0] === expense.id) {
        rowIndex = i + 1;
        break;
      }
    }
    
    const row = [
      expense.id,
      expense.date || new Date().toISOString(),
      expense.name || '',
      expense.price || 0,
      expense.quantity || 1,
      expense.total || expense.subtotal || 0,
      expense.type || type,
      expense.notes || '',
      expense.createdAt || new Date().toISOString()
    ];
    
    if (rowIndex > 0) {
      sheet.getRange(rowIndex, 1, 1, row.length).setValues([row]);
    } else {
      sheet.appendRow(row);
    }
    
    return { success: true, message: 'Expense saved successfully' };
  } catch (error) {
    Logger.log('Error in saveExpense: ' + error.toString());
    return { success: false, error: error.toString() };
  }
}

function getExpenseHistory() {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName(SHEETS.EXPENSE_HISTORY);
    
    if (!sheet) {
      sheet = ss.insertSheet(SHEETS.EXPENSE_HISTORY);
      sheet.appendRow([
        'ID', 'Date', 'Type', 'Items', 'Total Amount', 'Month/Day', 'Timestamp'
      ]);
    }
    
    const data = sheet.getDataRange().getValues();
    
    if (data.length <= 1) {
      return { success: true, data: [] };
    }
    
    const history = [];
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      history.push({
        id: row[0],
        date: row[1],
        type: row[2],
        items: row[3] ? JSON.parse(row[3]) : [],
        totalAmount: parseFloat(row[4]) || 0,
        monthOrDay: row[5],
        timestamp: row[6]
      });
    }
    
    return { success: true, data: history };
  } catch (error) {
    Logger.log('Error in getExpenseHistory: ' + error.toString());
    return { success: false, error: error.toString() };
  }
}

function saveExpenseHistory(history) {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName(SHEETS.EXPENSE_HISTORY);
    
    if (!sheet) {
      sheet = ss.insertSheet(SHEETS.EXPENSE_HISTORY);
      sheet.appendRow([
        'ID', 'Date', 'Type', 'Items', 'Total Amount', 'Month/Day', 'Timestamp'
      ]);
    }
    
    // Clear existing data (except headers)
    if (sheet.getLastRow() > 1) {
      sheet.deleteRows(2, sheet.getLastRow() - 1);
    }
    
    // Add all history records
    if (Array.isArray(history)) {
      for (const record of history) {
        const row = [
          record.id,
          record.date,
          record.type,
          JSON.stringify(record.items || []),
          record.totalAmount || 0,
          record.month || record.day || '',
          record.timestamp || new Date().toISOString()
        ];
        sheet.appendRow(row);
      }
    }
    
    return { success: true, message: 'Expense history saved successfully' };
  } catch (error) {
    Logger.log('Error in saveExpenseHistory: ' + error.toString());
    return { success: false, error: error.toString() };
  }
}

// ========================================
// EMPLOYEE OPERATIONS
// ========================================

function getEmployees() {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName(SHEETS.EMPLOYEES);
    
    if (!sheet) {
      sheet = ss.insertSheet(SHEETS.EMPLOYEES);
      sheet.appendRow([
        'ID', 'Name', 'Username', 'Password', 'Role', 'Image URL', 'Status', 'Created At'
      ]);
    }
    
    const data = sheet.getDataRange().getValues();
    
    if (data.length <= 1) {
      return { success: true, data: [] };
    }
    
    const employees = [];
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      employees.push({
        id: row[0],
        name: row[1],
        username: row[2],
        password: row[3], // Should be hashed
        role: row[4],
        imageUrl: row[5],
        status: row[6],
        createdAt: row[7]
      });
    }
    
    return { success: true, data: employees };
  } catch (error) {
    Logger.log('Error in getEmployees: ' + error.toString());
    return { success: false, error: error.toString() };
  }
}

function saveEmployee(employee) {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName(SHEETS.EMPLOYEES);
    
    if (!sheet) {
      sheet = ss.insertSheet(SHEETS.EMPLOYEES);
      sheet.appendRow([
        'ID', 'Name', 'Username', 'Password', 'Role', 'Image URL', 'Status', 'Created At'
      ]);
    }
    
    const data = sheet.getDataRange().getValues();
    let rowIndex = -1;
    
    for (let i = 1; i < data.length; i++) {
      if (data[i][0] === employee.id) {
        rowIndex = i + 1;
        break;
      }
    }
    
    const row = [
      employee.id,
      employee.name || '',
      employee.username || '',
      employee.password || '',
      employee.role || 'user',
      employee.imageUrl || employee.image || '',
      employee.status || 'active',
      employee.createdAt || new Date().toISOString()
    ];
    
    if (rowIndex > 0) {
      sheet.getRange(rowIndex, 1, 1, row.length).setValues([row]);
    } else {
      sheet.appendRow(row);
    }
    
    return { success: true, message: 'Employee saved successfully' };
  } catch (error) {
    Logger.log('Error in saveEmployee: ' + error.toString());
    return { success: false, error: error.toString() };
  }
}

// ========================================
// PRICING OPERATIONS
// ========================================

function getPricing() {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName(SHEETS.PRICING);
    
    if (!sheet) {
      sheet = ss.insertSheet(SHEETS.PRICING);
      sheet.appendRow(['Vehicle Type', 'Service Name', 'Price', 'Last Updated']);
    }
    
    const data = sheet.getDataRange().getValues();
    
    if (data.length <= 1) {
      return { success: true, data: {} };
    }
    
    const pricing = {};
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const vehicleType = row[0];
      
      if (!pricing[vehicleType]) {
        pricing[vehicleType] = [];
      }
      
      pricing[vehicleType].push({
        name: row[1],
        price: parseFloat(row[2]) || 0
      });
    }
    
    return { success: true, data: pricing };
  } catch (error) {
    Logger.log('Error in getPricing: ' + error.toString());
    return { success: false, error: error.toString() };
  }
}

function savePricing(pricing) {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName(SHEETS.PRICING);
    
    if (!sheet) {
      sheet = ss.insertSheet(SHEETS.PRICING);
      sheet.appendRow(['Vehicle Type', 'Service Name', 'Price', 'Last Updated']);
    }
    
    // Clear existing data
    if (sheet.getLastRow() > 1) {
      sheet.deleteRows(2, sheet.getLastRow() - 1);
    }
    
    // Add all pricing data
    for (const vehicleType in pricing) {
      const services = pricing[vehicleType];
      if (Array.isArray(services)) {
        for (const service of services) {
          sheet.appendRow([
            vehicleType,
            service.name,
            service.price || 0,
            new Date().toISOString()
          ]);
        }
      }
    }
    
    return { success: true, message: 'Pricing saved successfully' };
  } catch (error) {
    Logger.log('Error in savePricing: ' + error.toString());
    return { success: false, error: error.toString() };
  }
}

// ========================================
// COMPANY DETAILS OPERATIONS
// ========================================

function getCompanyDetails() {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName(SHEETS.COMPANY_DETAILS);
    
    if (!sheet) {
      sheet = ss.insertSheet(SHEETS.COMPANY_DETAILS);
      sheet.appendRow([
        'ID', 'Name', 'Address', 'Phone', 'Email', 'GST', 'Logo URL', 'Other Details', 'Updated At'
      ]);
    }
    
    const data = sheet.getDataRange().getValues();
    
    if (data.length <= 1) {
      return { success: true, data: [] };
    }
    
    const details = [];
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      details.push({
        id: row[0],
        name: row[1],
        address: row[2],
        phone: row[3],
        email: row[4],
        gst: row[5],
        logoUrl: row[6],
        otherDetails: row[7],
        updatedAt: row[8]
      });
    }
    
    return { success: true, data: details };
  } catch (error) {
    Logger.log('Error in getCompanyDetails: ' + error.toString());
    return { success: false, error: error.toString() };
  }
}

function saveCompanyDetails(details) {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName(SHEETS.COMPANY_DETAILS);
    
    if (!sheet) {
      sheet = ss.insertSheet(SHEETS.COMPANY_DETAILS);
      sheet.appendRow([
        'ID', 'Name', 'Address', 'Phone', 'Email', 'GST', 'Logo URL', 'Other Details', 'Updated At'
      ]);
    }
    
    // Clear existing data
    if (sheet.getLastRow() > 1) {
      sheet.deleteRows(2, sheet.getLastRow() - 1);
    }
    
    // Add all company details
    if (Array.isArray(details)) {
      for (const detail of details) {
        sheet.appendRow([
          detail.id,
          detail.name || '',
          detail.address || '',
          detail.phone || '',
          detail.email || '',
          detail.gst || '',
          detail.logoUrl || '',
          detail.otherDetails || '',
          new Date().toISOString()
        ]);
      }
    }
    
    return { success: true, message: 'Company details saved successfully' };
  } catch (error) {
    Logger.log('Error in saveCompanyDetails: ' + error.toString());
    return { success: false, error: error.toString() };
  }
}

// ========================================
// UTILITY FUNCTIONS
// ========================================

function createJsonResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

function syncAll(data) {
  try {
    // This would sync all data from the client
    // Not implemented yet - would require processing all data types
    return { success: true, message: 'Sync all not fully implemented yet' };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}
