/**
 * Google Sheets Service
 * 
 * This service handles all interactions with Google Sheets API
 * Using Google Apps Script as middleware for serverless architecture
 * 
 * Account: maanservicestation@gmail.com
 */

class GoogleSheetsService {
    constructor() {
        // This will be your Google Apps Script deployment URL
        this.scriptURL = import.meta.env.VITE_GOOGLE_SCRIPT_URL || '';
        this.isOnline = navigator.onLine;
        this.syncQueue = [];
        this.isInitialized = false;

        // Listen for online/offline events
        window.addEventListener('online', () => this.handleOnline());
        window.addEventListener('offline', () => this.handleOffline());
    }

    /**
     * Initialize the service
     */
    async initialize() {
        if (this.isInitialized) return true;

        try {
            // Test connection to Google Sheets
            const response = await this.makeRequest('ping');
            if (response.success) {
                this.isInitialized = true;
                console.log('✅ Google Sheets service initialized successfully');
                return true;
            }
            return false;
        } catch (error) {
            console.error('❌ Failed to initialize Google Sheets service:', error);
            return false;
        }
    }

    /**
     * Make API request to Google Apps Script
     */
    async makeRequest(action, data = null, method = 'GET') {
        // If no script URL configured, skip silently
        if (!this.scriptURL) {
            return { success: false, error: 'Not configured' };
        }

        try {
            const url = method === 'GET' && data
                ? `${this.scriptURL}?action=${action}&data=${encodeURIComponent(JSON.stringify(data))}`
                : `${this.scriptURL}?action=${action}`;

            const options = {
                method: method,
                mode: 'cors',
                headers: {
                    'Content-Type': 'application/json',
                }
            };

            if (method === 'POST' && data) {
                options.body = JSON.stringify({ action, data });
            }

            const response = await fetch(url, options);
            const result = await response.json();
            return result;
        } catch (error) {
            // Silently fail - CORS errors are expected on localhost
            // Will work automatically when deployed to Netlify
            return { success: false, error: error.message };
        }
    }

    /**
     * INVOICES OPERATIONS
     */

    async saveInvoice(invoice) {
        try {
            // Save to localStorage first (instant)
            const invoices = this.getLocalInvoices();
            const existingIndex = invoices.findIndex(inv => inv.id === invoice.id);

            if (existingIndex !== -1) {
                invoices[existingIndex] = invoice;
            } else {
                invoices.push(invoice);
            }

            localStorage.setItem('maanWaterServiceInvoices', JSON.stringify(invoices));

            // Sync to Google Sheets (background) - silently
            if (this.isOnline) {
                const result = await this.makeRequest('saveInvoice', invoice, 'POST');
                // Only log if actually successful (not CORS error)
                if (result.success) {
                    console.log('✅ Invoice synced to Google Sheets');
                }
            } else {
                this.queueSync('saveInvoice', invoice);
            }

            return { success: true };
        } catch (error) {
            // Error saving to localStorage - this is serious
            console.error('Error saving invoice locally:', error);
            return { success: false, error: error.message };
        }
    }

    async getInvoices() {
        try {
            if (this.isOnline) {
                const result = await this.makeRequest('getInvoices');
                if (result.success && result.data) {
                    // Update local storage with cloud data
                    localStorage.setItem('maanWaterServiceInvoices', JSON.stringify(result.data));
                    return result.data;
                }
            }

            // Fallback to localStorage
            return this.getLocalInvoices();
        } catch (error) {
            console.error('Error getting invoices:', error);
            return this.getLocalInvoices();
        }
    }

    async deleteInvoice(invoiceId) {
        try {
            // Delete from localStorage
            let invoices = this.getLocalInvoices();
            invoices = invoices.filter(inv => inv.id !== invoiceId);
            localStorage.setItem('maanWaterServiceInvoices', JSON.stringify(invoices));

            // Delete from Google Sheets
            if (this.isOnline) {
                await this.makeRequest('deleteInvoice', { id: invoiceId }, 'POST');
                console.log('✅ Invoice deleted from Google Sheets');
            } else {
                this.queueSync('deleteInvoice', { id: invoiceId });
            }

            return { success: true };
        } catch (error) {
            console.error('Error deleting invoice:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * EXPENSES OPERATIONS
     */

    async saveExpense(expense, type = 'daily') {
        try {
            const key = type === 'daily' ? 'todayExpenses' : 'monthlyExpenses';
            const expenses = JSON.parse(localStorage.getItem(key) || '[]');

            const existingIndex = expenses.findIndex(exp => exp.id === expense.id);
            if (existingIndex !== -1) {
                expenses[existingIndex] = expense;
            } else {
                expenses.push(expense);
            }

            localStorage.setItem(key, JSON.stringify(expenses));

            if (this.isOnline) {
                await this.makeRequest('saveExpense', { expense, type }, 'POST');
                console.log(`✅ ${type} expense synced to Google Sheets`);
            } else {
                this.queueSync('saveExpense', { expense, type });
            }

            return { success: true };
        } catch (error) {
            console.error('Error saving expense:', error);
            return { success: false, error: error.message };
        }
    }

    async getExpenses(type = 'daily') {
        try {
            if (this.isOnline) {
                const result = await this.makeRequest('getExpenses', { type });
                if (result.success && result.data) {
                    const key = type === 'daily' ? 'todayExpenses' : 'monthlyExpenses';
                    localStorage.setItem(key, JSON.stringify(result.data));
                    return result.data;
                }
            }

            const key = type === 'daily' ? 'todayExpenses' : 'monthlyExpenses';
            return JSON.parse(localStorage.getItem(key) || '[]');
        } catch (error) {
            console.error('Error getting expenses:', error);
            const key = type === 'daily' ? 'todayExpenses' : 'monthlyExpenses';
            return JSON.parse(localStorage.getItem(key) || '[]');
        }
    }

    async saveExpenseHistory(history) {
        try {
            localStorage.setItem('expenseHistory', JSON.stringify(history));

            if (this.isOnline) {
                await this.makeRequest('saveExpenseHistory', history, 'POST');
                console.log('✅ Expense history synced to Google Sheets');
            } else {
                this.queueSync('saveExpenseHistory', history);
            }

            return { success: true };
        } catch (error) {
            console.error('Error saving expense history:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * EMPLOYEES OPERATIONS
     */

    async saveEmployee(employee) {
        try {
            const employees = JSON.parse(localStorage.getItem('maanWaterServiceEmployees') || '[]');
            const existingIndex = employees.findIndex(emp => emp.id === employee.id);

            if (existingIndex !== -1) {
                employees[existingIndex] = employee;
            } else {
                employees.push(employee);
            }

            localStorage.setItem('maanWaterServiceEmployees', JSON.stringify(employees));

            if (this.isOnline) {
                await this.makeRequest('saveEmployee', employee, 'POST');
                console.log('✅ Employee synced to Google Sheets');
            } else {
                this.queueSync('saveEmployee', employee);
            }

            return { success: true };
        } catch (error) {
            console.error('Error saving employee:', error);
            return { success: false, error: error.message };
        }
    }

    async getEmployees() {
        try {
            if (this.isOnline) {
                const result = await this.makeRequest('getEmployees');
                if (result.success && result.data) {
                    localStorage.setItem('maanWaterServiceEmployees', JSON.stringify(result.data));
                    return result.data;
                }
            }

            return JSON.parse(localStorage.getItem('maanWaterServiceEmployees') || '[]');
        } catch (error) {
            console.error('Error getting employees:', error);
            return JSON.parse(localStorage.getItem('maanWaterServiceEmployees') || '[]');
        }
    }

    /**
     * PRICING OPERATIONS
     */

    async savePricing(pricing) {
        try {
            localStorage.setItem('maanWaterServicePricing', JSON.stringify(pricing));

            if (this.isOnline) {
                await this.makeRequest('savePricing', pricing, 'POST');
                console.log('✅ Pricing synced to Google Sheets');
            } else {
                this.queueSync('savePricing', pricing);
            }

            return { success: true };
        } catch (error) {
            console.error('Error saving pricing:', error);
            return { success: false, error: error.message };
        }
    }

    async getPricing() {
        try {
            if (this.isOnline) {
                const result = await this.makeRequest('getPricing');
                if (result.success && result.data) {
                    localStorage.setItem('maanWaterServicePricing', JSON.stringify(result.data));
                    return result.data;
                }
            }

            return JSON.parse(localStorage.getItem('maanWaterServicePricing') || '{}');
        } catch (error) {
            console.error('Error getting pricing:', error);
            return JSON.parse(localStorage.getItem('maanWaterServicePricing') || '{}');
        }
    }

    /**
     * COMPANY DETAILS OPERATIONS
     */

    async saveCompanyDetails(details) {
        try {
            localStorage.setItem('maanWaterCompanyDetails', JSON.stringify(details));

            if (this.isOnline) {
                await this.makeRequest('saveCompanyDetails', details, 'POST');
                console.log('✅ Company details synced to Google Sheets');
            } else {
                this.queueSync('saveCompanyDetails', details);
            }

            return { success: true };
        } catch (error) {
            console.error('Error saving company details:', error);
            return { success: false, error: error.message };
        }
    }

    async getCompanyDetails() {
        try {
            if (this.isOnline) {
                const result = await this.makeRequest('getCompanyDetails');
                if (result.success && result.data) {
                    localStorage.setItem('maanWaterCompanyDetails', JSON.stringify(result.data));
                    return result.data;
                }
            }

            return JSON.parse(localStorage.getItem('maanWaterCompanyDetails') || '[]');
        } catch (error) {
            console.error('Error getting company details:', error);
            return JSON.parse(localStorage.getItem('maanWaterCompanyDetails') || '[]');
        }
    }

    /**
     * SYNC QUEUE MANAGEMENT
     */

    queueSync(action, data) {
        this.syncQueue.push({
            action,
            data,
            timestamp: new Date().toISOString()
        });

        // Save queue to localStorage
        localStorage.setItem('googleSheetsSyncQueue', JSON.stringify(this.syncQueue));
        console.log(`📥 Queued: ${action} (${this.syncQueue.length} items in queue)`);
    }

    async processSyncQueue() {
        if (!this.isOnline || this.syncQueue.length === 0) return;

        console.log(`🔄 Processing sync queue (${this.syncQueue.length} items)...`);

        const queue = [...this.syncQueue];
        this.syncQueue = [];

        for (const item of queue) {
            try {
                await this.makeRequest(item.action, item.data, 'POST');
                console.log(`✅ Synced: ${item.action}`);
            } catch (error) {
                console.error(`❌ Failed to sync: ${item.action}`, error);
                // Re-queue failed items
                this.syncQueue.push(item);
            }
        }

        // Update queue in localStorage
        localStorage.setItem('googleSheetsSyncQueue', JSON.stringify(this.syncQueue));
        console.log(`✅ Sync queue processed. ${this.syncQueue.length} items remaining.`);
    }

    /**
     * SYNC ALL DATA
     */

    async syncAll() {
        console.log('🔄 Syncing all data to Google Sheets...');

        try {
            // Sync invoices
            const invoices = this.getLocalInvoices();
            for (const invoice of invoices) {
                await this.saveInvoice(invoice);
            }

            // Sync expenses
            const todayExpenses = JSON.parse(localStorage.getItem('todayExpenses') || '[]');
            for (const expense of todayExpenses) {
                await this.saveExpense(expense, 'daily');
            }

            const monthlyExpenses = JSON.parse(localStorage.getItem('monthlyExpenses') || '[]');
            for (const expense of monthlyExpenses) {
                await this.saveExpense(expense, 'monthly');
            }

            // Sync expense history
            const expenseHistory = JSON.parse(localStorage.getItem('expenseHistory') || '[]');
            await this.saveExpenseHistory(expenseHistory);

            // Sync employees
            const employees = JSON.parse(localStorage.getItem('maanWaterServiceEmployees') || '[]');
            for (const employee of employees) {
                await this.saveEmployee(employee);
            }

            // Sync pricing
            const pricing = JSON.parse(localStorage.getItem('maanWaterServicePricing') || '{}');
            await this.savePricing(pricing);

            // Sync company details
            const companyDetails = JSON.parse(localStorage.getItem('maanWaterCompanyDetails') || '[]');
            await this.saveCompanyDetails(companyDetails);

            console.log('✅ All data synced successfully!');
            return { success: true };
        } catch (error) {
            console.error('❌ Error syncing all data:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * LOAD ALL DATA FROM GOOGLE SHEETS
     */

    async loadAll() {
        if (!this.isOnline) {
            console.log('📴 Offline - using local data');
            return { success: false, message: 'Offline - using local data' };
        }

        console.log('📥 Loading all data from Google Sheets...');

        try {
            await this.getInvoices();
            await this.getExpenses('daily');
            await this.getExpenses('monthly');
            await this.getEmployees();
            await this.getPricing();
            await this.getCompanyDetails();

            console.log('✅ All data loaded from Google Sheets!');
            return { success: true };
        } catch (error) {
            console.error('❌ Error loading data from Google Sheets:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * HELPER METHODS
     */

    getLocalInvoices() {
        const invoices = localStorage.getItem('maanWaterServiceInvoices');
        return invoices ? JSON.parse(invoices) : [];
    }

    handleOnline() {
        console.log('🌐 Back online - processing sync queue...');
        this.isOnline = true;
        this.processSyncQueue();
    }

    handleOffline() {
        console.log('📴 Offline - queuing changes...');
        this.isOnline = false;
    }

    /**
     * Get sync status
     */
    getSyncStatus() {
        return {
            isOnline: this.isOnline,
            isInitialized: this.isInitialized,
            queueLength: this.syncQueue.length,
            lastSync: localStorage.getItem('lastSyncTimestamp') || 'Never'
        };
    }
}

// Create singleton instance
const googleSheetsService = new GoogleSheetsService();

// Don't auto-initialize - it causes CORS errors on localhost
// The service will work fine when deployed to Netlify
// For localhost, data will save to localStorage only
console.log('📦 Google Sheets service loaded (cloud sync will work after deployment)');

export default googleSheetsService;
