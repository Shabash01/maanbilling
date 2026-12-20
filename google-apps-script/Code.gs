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

const SPREADSHEET_ID = '1OvG3LjsOb_sZvB_JXY9sgiA78X3d_r8boyd5w3Cixcs'; // Maan Service Station Database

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
  COLLECTED_INVOICES: 'CollectedInvoices',
  EXPENSE_PRODUCTS: 'ExpenseProducts',
  MONTHLY_ITEMS: 'MonthlyItems',
  USERS: 'Users',
  SALARIES: 'Salaries',
  BILLING_EVALUATION: 'BillingEvaluation',
  PRICING_DATA: 'PricingData',
  BUSINESS_SETTINGS: 'BusinessSettings',
  CLIENTS: 'Clients'
};

// ========================================
// MAIN HANDLERS
// ========================================

/**
 * Handle GET requests
 */
function doOptions(e) {
  return createJsonResponse({ success: true, message: 'CORS preflight handled' });
}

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
      case 'getClients':
        result = getClients();
        break;
      case 'getUsers':
        result = getUsers();
        break;
      case 'getHeldInvoices':
        result = getHeldInvoices();
        break;
      case 'getSalaries':
        result = getSalaries();
        break;
      case 'getExpenseHistory':
        result = getExpenseHistory();
        break;
      case 'getBillingEvaluation':
        result = getBillingEvaluation();
        break;
      case 'getBusinessSettings':
        result = getBusinessSettings();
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
      case 'saveClients':
        result = saveClients(data);
        break;
      case 'saveUser':
        result = saveUser(data);
        break;
      case 'registerUser':
        result = { success: false, error: 'Public account registration is disabled. Use the administrator setup page.' };
        break;
      case 'bootstrapAdmin':
        result = bootstrapAdmin(data.user, data.token);
        break;
      case 'saveSalary':
        result = saveSalary(data);
        break;
      case 'saveHeldInvoices':
        result = saveHeldInvoices(data);
        break;
      case 'saveCollectedInvoices':
        result = saveCollectedInvoices(data);
        break;
      case 'saveBillingEvaluation':
        result = saveBillingEvaluation(data);
        break;
      case 'saveBusinessSettings':
        result = saveBusinessSettings(data);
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
    
    const customer = invoice.customer || {};
    const vehicle = invoice.vehicle || {};
    const row = [
      invoice.id,
      invoice.date || invoice.createdAt || new Date().toISOString(),
      customer.name || invoice.customerName || '',
      customer.phone || invoice.phone || '',
      customer.email || invoice.email || '',
      vehicle.typeName || invoice.vehicleType || vehicle.type || '',
      vehicle.subtypeName || invoice.vehicleSubtype || vehicle.subtype || '',
      vehicle.license || invoice.licensePlate || '',
      JSON.stringify(invoice.items || invoice.services || []),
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

function getEmployeeColumnMap_(headers) {
  const normalizedHeaders = headers.map(header =>
    header.toString().trim().toLowerCase().replace(/[^a-z0-9]/g, '')
  );
  const findColumn = aliases => normalizedHeaders.findIndex(header => aliases.includes(header));
  return {
    id: findColumn(['id', 'employeeid']),
    name: findColumn(['name', 'employeename', 'fullname']),
    code: findColumn(['code', 'employeecode']),
    profilePic: findColumn(['profilepic', 'imageurl', 'image']),
    phone: findColumn(['phone', 'phonenumber', 'mobile']),
    email: findColumn(['email', 'emailaddress']),
    address: findColumn(['address']),
    joinDate: findColumn(['joindate', 'joiningdate']),
    username: findColumn(['username']),
    password: findColumn(['password']),
    role: findColumn(['role']),
    status: findColumn(['status', 'active']),
    createdAt: findColumn(['createdat', 'created', 'lastupdated'])
  };
}

function getOrCreateEmployeeSheet_() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet = ss.getSheetByName(SHEETS.EMPLOYEES);
  if (!sheet) {
    sheet = ss.insertSheet(SHEETS.EMPLOYEES);
    sheet.appendRow(['ID', 'Name', 'Code', 'Profile Pic', 'Phone', 'Email', 'Address', 'Join Date', 'Username', 'Password', 'Role', 'Status', 'Created At']);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(['ID', 'Name', 'Code', 'Profile Pic', 'Phone', 'Email', 'Address', 'Join Date', 'Username', 'Password', 'Role', 'Status', 'Created At']);
  }

  let headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  let columns = getEmployeeColumnMap_(headers);
  const requiredHeaders = [
    ['code', 'Code'],
    ['profilePic', 'Profile Pic'],
    ['phone', 'Phone'],
    ['email', 'Email'],
    ['address', 'Address'],
    ['joinDate', 'Join Date']
  ];
  requiredHeaders.forEach(([key, header]) => {
    if (columns[key] < 0) {
      sheet.getRange(1, sheet.getLastColumn() + 1).setValue(header);
      headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
      columns = getEmployeeColumnMap_(headers);
    }
  });
  if (columns.id < 0 || columns.name < 0) {
    throw new Error('Employees sheet must include ID and Name columns.');
  }
  return { sheet: sheet, columns: columns };
}

function getEmployees() {
  try {
    const employeeSheet = getOrCreateEmployeeSheet_();
    const data = employeeSheet.sheet.getDataRange().getValues();
    const columns = employeeSheet.columns;
    const employees = data.slice(1).filter(row => row[columns.id]).map(row => ({
      id: row[columns.id].toString(),
      name: row[columns.name] || '',
      code: columns.code >= 0 ? row[columns.code] || '' : '',
      profilePic: columns.profilePic >= 0 ? row[columns.profilePic] || '' : '',
      phone: columns.phone >= 0 ? row[columns.phone] || '' : '',
      email: columns.email >= 0 ? row[columns.email] || '' : '',
      address: columns.address >= 0 ? row[columns.address] || '' : '',
      joinDate: columns.joinDate >= 0 ? row[columns.joinDate] || '' : '',
      username: columns.username >= 0 ? row[columns.username] || '' : '',
      role: columns.role >= 0 ? row[columns.role] || '' : '',
      status: columns.status >= 0 ? row[columns.status] || 'active' : 'active',
      createdAt: columns.createdAt >= 0 ? row[columns.createdAt] || '' : ''
    }));
    return { success: true, data: employees };
  } catch (error) {
    Logger.log('Error in getEmployees: ' + error.toString());
    return { success: false, error: error.toString() };
  }
}

function saveEmployee(employee) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    if (!employee.id || !(employee.name || '').toString().trim() || !(employee.code || '').toString().trim()) {
      return { success: false, error: 'Employee ID, name, and code are required.' };
    }

    const employeeSheet = getOrCreateEmployeeSheet_();
    const sheet = employeeSheet.sheet;
    const columns = employeeSheet.columns;
    const data = sheet.getDataRange().getValues();
    const normalizedCode = employee.code.toString().trim().normalize('NFKC').toLowerCase();
    const employeeId = employee.id.toString();
    const duplicateCode = data.slice(1).some(row =>
      row[columns.code] &&
      row[columns.code].toString().trim().normalize('NFKC').toLowerCase() === normalizedCode &&
      row[columns.id].toString() !== employeeId
    );
    if (duplicateCode) {
      return { success: false, code: 'EMPLOYEE_CODE_EXISTS', error: 'That employee code is already in use.' };
    }

    const existingIndex = data.slice(1).findIndex(row => row[columns.id].toString() === employeeId);
    const rowIndex = existingIndex < 0 ? -1 : existingIndex + 2;
    const row = rowIndex > 0 ? data[rowIndex - 1].slice() : new Array(sheet.getLastColumn()).fill('');
    const setValue = (column, value) => { if (column >= 0) row[column] = value; };
    setValue(columns.id, employeeId);
    setValue(columns.name, employee.name.toString().trim());
    setValue(columns.code, employee.code.toString().trim());
    setValue(columns.profilePic, employee.profilePic || employee.imageUrl || employee.image || '');
    setValue(columns.phone, employee.phone || '');
    setValue(columns.email, employee.email || '');
    setValue(columns.address, employee.address || '');
    setValue(columns.joinDate, employee.joinDate || '');
    setValue(columns.username, employee.username || '');
    setValue(columns.password, employee.password || '');
    setValue(columns.role, employee.role || '');
    setValue(columns.status, employee.status || 'active');
    setValue(columns.createdAt, employee.createdAt || new Date().toISOString());
    if (rowIndex > 0) sheet.getRange(rowIndex, 1, 1, row.length).setValues([row]);
    else sheet.appendRow(row);
    return { success: true, message: 'Employee saved successfully' };
  } catch (error) {
    Logger.log('Error in saveEmployee: ' + error.toString());
    return { success: false, error: error.toString() };
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}

// ========================================
// PRICING OPERATIONS
// ========================================

function getPricing() {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const savedPricing = ss.getSheetByName(SHEETS.PRICING_DATA);
    if (savedPricing && savedPricing.getLastRow() > 1) {
      const savedData = savedPricing.getRange(2, 2).getValue();
      if (savedData) return { success: true, data: JSON.parse(savedData) };
    }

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
    let sheet = ss.getSheetByName(SHEETS.PRICING_DATA);
    if (!sheet) sheet = ss.insertSheet(SHEETS.PRICING_DATA);
    sheet.clearContents();
    sheet.getRange(1, 1, 1, 3).setValues([['Key', 'Value', 'Updated At']]);
    sheet.getRange(2, 1, 1, 3).setValues([[
      'vehicleServicePricing',
      JSON.stringify(pricing),
      new Date().toISOString()
    ]]);

    return { success: true, message: 'Pricing saved successfully' };
  } catch (error) {
    Logger.log('Error in savePricing: ' + error.toString());
    return { success: false, error: error.toString() };
  }
}

function getBillingEvaluation() {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName(SHEETS.BILLING_EVALUATION);
    if (!sheet) {
      sheet = ss.insertSheet(SHEETS.BILLING_EVALUATION);
      sheet.appendRow(['ID', 'Record']);
    }

    const rows = sheet.getDataRange().getValues().slice(1);
    const records = rows.filter(row => row[0] && row[1]).map(row => JSON.parse(row[1]));
    return { success: true, data: records };
  } catch (error) {
    Logger.log('Error in getBillingEvaluation: ' + error.toString());
    return { success: false, error: error.toString() };
  }
}

function saveBillingEvaluation(records) {
  const lock = LockService.getScriptLock();
  try {
    if (!Array.isArray(records)) {
      return { success: false, error: 'Billing evaluation data must be a list.' };
    }

    lock.waitLock(10000);
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName(SHEETS.BILLING_EVALUATION);
    if (!sheet) sheet = ss.insertSheet(SHEETS.BILLING_EVALUATION);
    sheet.clearContents();
    sheet.appendRow(['ID', 'Record']);

    if (records.length) {
      const rows = records.map(record => [record.id, JSON.stringify(record)]);
      sheet.getRange(2, 1, rows.length, 2).setValues(rows);
    }
    return { success: true, message: 'Billing evaluation history saved.' };
  } catch (error) {
    Logger.log('Error in saveBillingEvaluation: ' + error.toString());
    return { success: false, error: error.toString() };
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}

function getBusinessSettings() {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName(SHEETS.BUSINESS_SETTINGS);
    if (!sheet) {
      sheet = ss.insertSheet(SHEETS.BUSINESS_SETTINGS);
      sheet.appendRow(['Key', 'Value', 'Updated At']);
    }

    const settings = {};
    sheet.getDataRange().getValues().slice(1).forEach(row => {
      if (row[0] && row[1]) settings[row[0]] = JSON.parse(row[1]);
    });
    return { success: true, data: settings };
  } catch (error) {
    Logger.log('Error in getBusinessSettings: ' + error.toString());
    return { success: false, error: error.toString() };
  }
}

function saveBusinessSettings(settings) {
  const lock = LockService.getScriptLock();
  try {
    if (!settings || typeof settings !== 'object' || Array.isArray(settings)) {
      return { success: false, error: 'Business settings must be an object.' };
    }

    lock.waitLock(10000);
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName(SHEETS.BUSINESS_SETTINGS);
    if (!sheet) sheet = ss.insertSheet(SHEETS.BUSINESS_SETTINGS);
    sheet.clearContents();
    sheet.getRange(1, 1, 1, 3).setValues([['Key', 'Value', 'Updated At']]);
    const rows = Object.entries(settings).map(([key, value]) => [
      key,
      JSON.stringify(value),
      new Date().toISOString()
    ]);
    if (rows.length) sheet.getRange(2, 1, rows.length, 3).setValues(rows);
    return { success: true, message: 'Business settings saved.' };
  } catch (error) {
    Logger.log('Error in saveBusinessSettings: ' + error.toString());
    return { success: false, error: error.toString() };
  } finally {
    if (lock.hasLock()) lock.releaseLock();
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
      let additionalDetails = {};
      if (row[7]) {
        try {
          additionalDetails = JSON.parse(row[7]);
        } catch (error) {
          additionalDetails = { otherDetails: row[7] };
        }
      }
      details.push({
        id: row[0],
        name: row[1],
        address: row[2],
        phone: row[3],
        email: row[4],
        ...additionalDetails,
        gstin: row[5],
        logo: row[6],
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
          detail.gstin || detail.gst || '',
          detail.logo || detail.logoUrl || '',
          JSON.stringify({
            website: detail.website || '',
            contactPersons: detail.contactPersons || []
          }),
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

function getClients() {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName(SHEETS.CLIENTS);
    if (!sheet) {
      sheet = ss.insertSheet(SHEETS.CLIENTS);
      sheet.appendRow(['ID', 'Client JSON']);
      return { success: true, data: [] };
    }

    const clients = sheet.getDataRange().getValues().slice(1)
      .filter(row => row[0] && row[1])
      .map(row => JSON.parse(row[1]));
    return { success: true, data: clients };
  } catch (error) {
    Logger.log('Error in getClients: ' + error.toString());
    return { success: false, error: error.toString() };
  }
}

function saveClients(clients) {
  const lock = LockService.getScriptLock();
  try {
    if (!Array.isArray(clients)) {
      return { success: false, error: 'Client records must be a list.' };
    }

    lock.waitLock(10000);
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName(SHEETS.CLIENTS);
    if (!sheet) sheet = ss.insertSheet(SHEETS.CLIENTS);
    sheet.clearContents();
    sheet.getRange(1, 1, 1, 2).setValues([['ID', 'Client JSON']]);
    if (clients.length) {
      const rows = clients.map(client => [client.id, JSON.stringify(client)]);
      sheet.getRange(2, 1, rows.length, 2).setValues(rows);
    }
    return { success: true, message: 'Client records saved.' };
  } catch (error) {
    Logger.log('Error in saveClients: ' + error.toString());
    return { success: false, error: error.toString() };
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}

// ========================================
// UTILITY FUNCTIONS
// ========================================

// ========================================
// USER & SALARY OPERATIONS
// ========================================

function getUserColumnMap_(headers) {
  const normalizedHeaders = headers.map(header =>
    header.toString().trim().toLowerCase().replace(/[^a-z0-9]/g, '')
  );
  const findColumn = aliases => normalizedHeaders.findIndex(header => aliases.includes(header));
  return {
    id: findColumn(['id', 'userid']),
    data: findColumn(['data']),
    lastUpdated: findColumn(['lastupdated']),
    username: findColumn(['username', 'user']),
    password: findColumn(['password', 'passwordhash']),
    name: findColumn(['fullname', 'name']),
    email: findColumn(['email', 'emailaddress']),
    phone: findColumn(['phonenumber', 'phone', 'mobile']),
    role: findColumn(['usertype', 'role']),
    permissions: findColumn(['permissions']),
    active: findColumn(['status', 'active', 'isactive']),
    initialAdmin: findColumn(['initialadmin', 'isinitialadmin']),
    lastLogin: findColumn(['lastsignupactivitytime', 'lastlogin', 'lastactivity']),
    createdAt: findColumn(['createdat', 'created', 'lastupdated', 'updatedat'])
  };
}

function getOrCreateUsersSheet_() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet = ss.getSheetByName(SHEETS.USERS);
  if (!sheet) {
    sheet = ss.insertSheet(SHEETS.USERS);
    sheet.appendRow(['User ID', 'Username', 'Password Hash', 'Name', 'Email', 'Phone', 'Role', 'Permissions', 'Active', 'Initial Admin', 'Last Login', 'Created At']);
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(['User ID', 'Username', 'Password Hash', 'Name', 'Email', 'Phone', 'Role', 'Permissions', 'Active', 'Initial Admin', 'Last Login', 'Created At']);
  }

  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const columns = getUserColumnMap_(headers);
  if (columns.id < 0 || columns.username < 0 || columns.password < 0 || columns.name < 0) {
    throw new Error('Users sheet must include ID, Full Name, User Name, and Password columns.');
  }
  return { sheet: sheet, columns: columns };
}

function normalizeUsername_(username) {
  return username.toString().trim().normalize('NFKC').toLowerCase();
}

function normalizeUserName_(name) {
  return name.toString().trim().normalize('NFKC').replace(/\s+/g, ' ').toLowerCase();
}

function getUsernameFromRow_(row, columns) {
  const username = row[columns.username];
  if (username) return username.toString().trim();

  // Older versions wrote username into the generic Data column.
  return columns.data >= 0 && row[columns.data] ? row[columns.data].toString().trim() : '';
}

function getPasswordHashFromRow_(row, columns) {
  const password = columns.password >= 0 ? row[columns.password] : '';
  if (password && /^\$2[aby]\$\d{2}\$/.test(password.toString())) return password.toString();

  // Older versions wrote the hash into LastUpdated.
  const legacyPassword = columns.lastUpdated >= 0 ? row[columns.lastUpdated] : '';
  return legacyPassword && /^\$2[aby]\$\d{2}\$/.test(legacyPassword.toString())
    ? legacyPassword.toString()
    : '';
}

function parseBooleanCell_(value) {
  if (value === null || value === undefined || value === '') return null;
  if (value === true) return true;
  if (value === false) return false;
  const normalized = value.toString().trim().toLowerCase();
  if (['true', 'active', 'enabled'].includes(normalized)) return true;
  if (['false', 'inactive', 'disabled', 'blocked'].includes(normalized)) return false;
  return null;
}

function buildUserRow_(row, columns, user, role, permissions, isInitialAdmin) {
  const setValue = (column, value) => {
    if (column >= 0) row[column] = value;
  };
  setValue(columns.id, user.id);
  setValue(columns.username, user.username);
  setValue(columns.password, user.password);
  setValue(columns.name, user.name || '');
  setValue(columns.email, user.email || '');
  setValue(columns.phone, user.phone || '');
  setValue(columns.role, role);
  setValue(columns.permissions, JSON.stringify(permissions || []));
  setValue(columns.active, user.isActive !== false ? 'Active' : 'Inactive');
  setValue(columns.initialAdmin, isInitialAdmin === true);
  setValue(columns.lastLogin, user.lastLogin || '');
  setValue(columns.createdAt, user.createdAt || new Date().toISOString());
  return row;
}

function getUsers() {
  try {
    const usersSheet = getOrCreateUsersSheet_();
    const values = usersSheet.sheet.getDataRange().getValues();
    if (values.length <= 1) return { success: true, data: [] };
    const columns = usersSheet.columns;
    const users = values.slice(1).filter(row => row[columns.id]).map(row => {
      let permissions = [];
      let permissionsValue = columns.permissions >= 0 ? row[columns.permissions] : '';
      if (!permissionsValue && columns.active >= 0) permissionsValue = row[columns.active];
      if (permissionsValue) {
        try {
          const parsedPermissions = JSON.parse(permissionsValue);
          permissions = Array.isArray(parsedPermissions) ? parsedPermissions : [];
        } catch (error) {
          Logger.log('Ignoring invalid permissions for user ' + row[columns.id]);
        }
      }

      let isActive = columns.active >= 0 ? parseBooleanCell_(row[columns.active]) : null;
      if (isActive === null && columns.password >= 0) isActive = parseBooleanCell_(row[columns.password]);
      if (isActive === null) isActive = true;
      const username = getUsernameFromRow_(row, columns);
      let isInitialAdmin = columns.initialAdmin >= 0 &&
        (row[columns.initialAdmin] === true || row[columns.initialAdmin] === 'TRUE');
      if (!isInitialAdmin && columns.lastLogin >= 0) {
        isInitialAdmin = row[columns.lastLogin] === true || row[columns.lastLogin] === 'TRUE';
      }
      const role = columns.role >= 0 ? row[columns.role] || 'Service Provider' : 'Service Provider';
      if (role === 'Administrator') isInitialAdmin = true;
      return {
        id: row[columns.id].toString(),
        username: username,
        password: getPasswordHashFromRow_(row, columns),
        name: row[columns.name] || '',
        email: columns.email >= 0 ? row[columns.email] || '' : '',
        phone: columns.phone >= 0 ? row[columns.phone] || '' : '',
        role: role,
        permissions: permissions,
        isActive: isActive,
        isInitialAdmin: isInitialAdmin,
        lastLogin: columns.lastLogin >= 0 && typeof row[columns.lastLogin] === 'string'
          ? row[columns.lastLogin]
          : '',
        createdAt: columns.createdAt >= 0 ? row[columns.createdAt] || '' : ''
      };
    });
    return { success: true, data: users };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}

function saveUser(user) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const username = (user.username || '').toString().trim().normalize('NFKC');
    if (!user.id || username.length < 3 || !(user.name || '').toString().trim()) {
      return { success: false, error: 'A full name, user ID, and username of at least 3 characters are required.' };
    }

    const usersSheet = getOrCreateUsersSheet_();
    const sheet = usersSheet.sheet;
    const columns = usersSheet.columns;
    const values = sheet.getDataRange().getValues();
    const normalizedUsername = normalizeUsername_(username);
    const userId = user.id.toString();
    const duplicate = values.slice(1).some(row =>
      getUsernameFromRow_(row, columns) &&
      normalizeUsername_(getUsernameFromRow_(row, columns)) === normalizedUsername &&
      row[columns.id].toString() !== userId
    );
    if (duplicate) {
      return { success: false, code: 'USERNAME_EXISTS', error: 'That username is already in use.' };
    }
    const normalizedName = normalizeUserName_(user.name || '');
    const duplicateName = values.slice(1).some(row =>
      row[columns.name] &&
      normalizeUserName_(row[columns.name]) === normalizedName &&
      row[columns.id].toString() !== userId
    );
    if (duplicateName) {
      return { success: false, code: 'NAME_EXISTS', error: 'That full name is already in use. Please use the existing account or contact an administrator.' };
    }

    const existingIndex = values.slice(1).findIndex(row => row[columns.id].toString() === userId);
    const rowIndex = existingIndex < 0 ? -1 : existingIndex + 2;
    const existingRow = rowIndex < 0 ? new Array(sheet.getLastColumn()).fill('') : values[rowIndex - 1].slice();
    const row = buildUserRow_(existingRow, columns, { ...user, username: username }, user.role || 'Service Provider', user.permissions || [], user.isInitialAdmin === true);
    if (rowIndex > 0) sheet.getRange(rowIndex, 1, 1, row.length).setValues([row]);
    else sheet.appendRow(row);
    return { success: true, message: 'User saved successfully' };
  } catch (error) {
    return { success: false, error: error.toString() };
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}

function registerUser(user) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);

    const username = (user.username || '').toString().trim().normalize('NFKC');
    const passwordHash = (user.password || '').toString();
    if (!username || !user.id || !/^\$2[aby]\$\d{2}\$/.test(passwordHash)) {
      return { success: false, error: 'A username and hashed password are required.' };
    }

    if (username.length < 3 || !(user.name || '').toString().trim()) {
      return { success: false, error: 'A full name and username of at least 3 characters are required.' };
    }
    if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{2,29}$/.test(username)) {
      return { success: false, error: 'Usernames must be 3-30 characters and use letters, numbers, dots, underscores, or hyphens.' };
    }

    const usersSheet = getOrCreateUsersSheet_();
    const sheet = usersSheet.sheet;
    const columns = usersSheet.columns;
    const values = sheet.getDataRange().getValues();
    const normalizedUsername = normalizeUsername_(username);
    const duplicate = values.slice(1).some(row =>
      getUsernameFromRow_(row, columns) &&
      normalizeUsername_(getUsernameFromRow_(row, columns)) === normalizedUsername
    );
    if (duplicate) {
      return { success: false, code: 'USERNAME_EXISTS', error: 'That username is already registered. Please sign in.' };
    }
    const normalizedName = normalizeUserName_(user.name || '');
    const duplicateName = values.slice(1).some(row =>
      row[columns.name] && normalizeUserName_(row[columns.name]) === normalizedName
    );
    if (duplicateName) {
      return { success: false, code: 'NAME_EXISTS', error: 'That full name is already registered. Please sign in or contact an administrator.' };
    }
    const isFirstUser = !values.slice(1).some(row => row[0]);
    const role = isFirstUser ? 'Administrator' : 'Service Provider';
    const permissions = isFirstUser
      ? ['admin', 'manage_users', 'manage_billing', 'view_reports', 'manage_services']
      : ['create_invoices', 'view_invoices', 'update_profile', 'view_services'];

    const row = buildUserRow_(
      new Array(sheet.getLastColumn()).fill(''),
      columns,
      { ...user, username: username, password: passwordHash, isActive: true },
      role,
      permissions,
      isFirstUser
    );
    sheet.appendRow(row);
    return { success: true, message: 'User registered successfully', role: role };
  } catch (error) {
    return { success: false, error: error.toString() };
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}

function bootstrapAdmin(user, token) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const properties = PropertiesService.getScriptProperties();
    const expectedToken = properties.getProperty('ADMIN_BOOTSTRAP_TOKEN');
    if (!expectedToken || !token || token.toString() !== expectedToken) {
      return { success: false, error: 'The administrator setup token is invalid or has not been configured.' };
    }

    const username = (user.username || '').toString().trim().normalize('NFKC');
    const passwordHash = (user.password || '').toString();
    if (!user.id || username.length < 3 || !(user.name || '').toString().trim() ||
        !/^[a-zA-Z0-9][a-zA-Z0-9._-]{2,29}$/.test(username) ||
        !/^\$2[aby]\$\d{2}\$/.test(passwordHash)) {
      return { success: false, error: 'A valid name, username, and hashed password are required.' };
    }

    const usersSheet = getOrCreateUsersSheet_();
    const sheet = usersSheet.sheet;
    const columns = usersSheet.columns;
    const values = sheet.getDataRange().getValues();
    const hasAdministrator = values.slice(1).some(row =>
      row[columns.id] && row[columns.role] === 'Administrator' &&
      (columns.active < 0 || parseBooleanCell_(row[columns.active]) !== false)
    );
    if (hasAdministrator) {
      return { success: false, error: 'An administrator account already exists. Sign in and manage accounts from User Management.' };
    }

    const normalizedUsername = normalizeUsername_(username);
    if (values.slice(1).some(row =>
      getUsernameFromRow_(row, columns) &&
      normalizeUsername_(getUsernameFromRow_(row, columns)) === normalizedUsername
    )) {
      return { success: false, code: 'USERNAME_EXISTS', error: 'That username is already registered.' };
    }
    const normalizedName = normalizeUserName_(user.name);
    if (values.slice(1).some(row =>
      row[columns.name] && normalizeUserName_(row[columns.name]) === normalizedName
    )) {
      return { success: false, code: 'NAME_EXISTS', error: 'That full name is already registered.' };
    }

    const row = buildUserRow_(
      new Array(sheet.getLastColumn()).fill(''),
      columns,
      { ...user, username: username, password: passwordHash, isActive: true },
      'Administrator',
      ['admin', 'manage_users', 'manage_billing', 'view_reports', 'manage_services'],
      true
    );
    sheet.appendRow(row);
    properties.deleteProperty('ADMIN_BOOTSTRAP_TOKEN');
    return { success: true, message: 'Administrator account created successfully.', role: 'Administrator' };
  } catch (error) {
    return { success: false, error: error.toString() };
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}

function getSalaries() {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName(SHEETS.SALARIES);
    if (!sheet) {
      sheet = ss.insertSheet(SHEETS.SALARIES);
      sheet.appendRow(['Date', 'Employee ID', 'Amount', 'Updated At']);
      return { success: true, data: {} };
    }
    const values = sheet.getDataRange().getValues();
    const salaries = {};
    for (let i = 1; i < values.length; i++) {
      const date = values[i][0] ? values[i][0].toString() : '';
      if (!date) continue;
      if (!salaries[date]) salaries[date] = {};
      salaries[date][values[i][1].toString()] = parseFloat(values[i][2]) || 0;
    }
    return { success: true, data: salaries };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}

function saveSalary(data) {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName(SHEETS.SALARIES);
    if (!sheet) {
      sheet = ss.insertSheet(SHEETS.SALARIES);
      sheet.appendRow(['Date', 'Employee ID', 'Amount', 'Updated At']);
    }
    const values = sheet.getDataRange().getValues();
    let rowIndex = -1;
    for (let i = 1; i < values.length; i++) {
      if (values[i][0].toString() === data.date.toString() && values[i][1].toString() === data.employeeId.toString()) {
        rowIndex = i + 1;
        break;
      }
    }
    const row = [data.date, data.employeeId, parseFloat(data.amount) || 0, new Date().toISOString()];
    if (rowIndex > 0) sheet.getRange(rowIndex, 1, 1, row.length).setValues([row]);
    else sheet.appendRow(row);
    return { success: true, message: 'Salary saved successfully' };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}

// ========================================
// HELD & COLLECTED INVOICE OPERATIONS
// ========================================

function getHeldInvoices() {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName(SHEETS.HELD_INVOICES);
    if (!sheet) {
      sheet = ss.insertSheet(SHEETS.HELD_INVOICES);
      sheet.appendRow(['Invoice ID', 'Customer Name', 'Company', 'Vehicle', 'Amount', 'Held Date', 'Status', 'Invoice JSON']);
      return { success: true, data: [] };
    }

    const data = sheet.getDataRange().getValues();
    if (data.length <= 1) return { success: true, data: [] };
    const headers = data[0].map(header =>
      header.toString().trim().toLowerCase().replace(/[^a-z0-9]/g, '')
    );
    const jsonColumn = headers.indexOf('invoicejson');
    const invoices = data.slice(1).map(row => {
      if (jsonColumn >= 0 && row[jsonColumn]) {
        try {
          return JSON.parse(row[jsonColumn]);
        } catch (error) {
          Logger.log('Ignoring invalid held invoice JSON for invoice ' + row[0]);
        }
      }

      return {
        id: row[0],
        customer: { name: row[1] || '', company: { name: row[2] || '' } },
        vehicle: { typeName: row[3] || '' },
        items: [],
        employees: [],
        subtotal: Number(row[4]) || 0,
        total: Number(row[4]) || 0,
        status: row[6] || 'held',
        heldDate: row[5] || ''
      };
    }).filter(invoice => invoice.id && invoice.status !== 'collected');
    const invoiceSheet = ss.getSheetByName(SHEETS.INVOICES);
    if (invoiceSheet && invoiceSheet.getLastRow() > 1) {
      const collectedIds = new Set(
        invoiceSheet.getRange(2, 1, invoiceSheet.getLastRow() - 1, 18).getValues()
          .filter(row => String(row[17]).toLowerCase() === 'collected')
          .map(row => row[0].toString())
      );
      return { success: true, data: invoices.filter(invoice => !collectedIds.has(invoice.id.toString())) };
    }
    return { success: true, data: invoices };
  } catch (error) {
    Logger.log('Error in getHeldInvoices: ' + error.toString());
    return { success: false, error: error.toString() };
  }
}

function saveHeldInvoices(invoices) {
  const lock = LockService.getScriptLock();
  try {
    if (!Array.isArray(invoices)) {
      return { success: false, error: 'Held invoices must be a list.' };
    }

    lock.waitLock(10000);
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName(SHEETS.HELD_INVOICES);
    if (!sheet) sheet = ss.insertSheet(SHEETS.HELD_INVOICES);
    sheet.clearContents();
    sheet.getRange(1, 1, 1, 8).setValues([[
      'Invoice ID', 'Customer Name', 'Company', 'Vehicle', 'Amount', 'Held Date', 'Status', 'Invoice JSON'
    ]]);
    if (invoices.length) {
      const rows = invoices.map(invoice => [
        invoice.id,
        invoice.customer?.name || '',
        invoice.customer?.company?.name || '',
        invoice.vehicle?.typeName || '',
        invoice.total || 0,
        invoice.heldDate || new Date().toISOString(),
        invoice.status || 'held',
        JSON.stringify(invoice)
      ]);
      sheet.getRange(2, 1, rows.length, 8).setValues(rows);
    }

    return { success: true, message: 'Held invoices saved successfully' };
  } catch (error) {
    Logger.log('Error in saveHeldInvoices: ' + error.toString());
    return { success: false, error: error.toString() };
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}

function saveCollectedInvoices(invoices) {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName(SHEETS.COLLECTED_INVOICES);

    if (!sheet) {
      sheet = ss.insertSheet(SHEETS.COLLECTED_INVOICES);
      sheet.appendRow([
        'Invoice ID', 'Customer Name', 'Company', 'Vehicle', 'Amount', 'Collection Date', 'Collected By'
      ]);
    }

    // Clear existing data (except headers)
    if (sheet.getLastRow() > 1) {
      sheet.deleteRows(2, sheet.getLastRow() - 1);
    }

    // Add all collected invoices
    if (Array.isArray(invoices)) {
      for (const invoice of invoices) {
        const row = [
          invoice.id,
          invoice.customer?.name || '',
          invoice.customer?.company?.name || '',
          invoice.vehicle?.typeName || '',
          invoice.total || 0,
          invoice.collectionDate || new Date().toISOString(),
          invoice.collectedBy || 'Admin'
        ];
        sheet.appendRow(row);
      }
    }

    return { success: true, message: 'Collected invoices saved successfully' };
  } catch (error) {
    Logger.log('Error in saveCollectedInvoices: ' + error.toString());
    return { success: false, error: error.toString() };
  }
}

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
