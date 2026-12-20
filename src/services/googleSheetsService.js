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
        // LocalStorage Keys
        this.KEYS = {
            INVOICES: 'maanWaterServiceInvoices',
            USERS: 'maanWaterServiceUsers',
            EMPLOYEES: 'maanWaterServiceEmployees',
            CLIENTS: 'maanWaterServiceClients',
            PRICING: 'maanWaterServicePricing',
            COMPANY_DETAILS: 'maanWaterCompanyDetails',
            EXPENSES_DAILY: 'todayExpenses',
            EXPENSES_MONTHLY: 'monthlyExpenses',
            EXPENSE_HISTORY: 'expenseHistory',
            SYNC_QUEUE: 'googleSheetsSyncQueue',
            SALARIES: 'maanWaterServiceSalaries',
            HELD_INVOICES: 'heldInvoices',
            COLLECTED_INVOICES: 'collectedInvoices',
            BILLING_EVALUATION: 'maanWaterBillingEvaluation'
        };

        // This will be your Google Apps Script deployment URL
        this.scriptURL = import.meta.env.VITE_GOOGLE_SCRIPT_URL || '';
        this.isOnline = navigator.onLine;
        this.syncQueue = this.loadSyncQueue();
        this.isInitialized = false;

        // Listen for online/offline events
        window.addEventListener('online', () => this.handleOnline());
        window.addEventListener('offline', () => this.handleOffline());
    }

    loadSyncQueue() {
        try {
            const queue = localStorage.getItem(this.KEYS.SYNC_QUEUE);
            return queue ? JSON.parse(queue) : [];
        } catch (e) {
            console.error('Error loading sync queue:', e);
            return [];
        }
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
                    'Content-Type': 'text/plain;charset=utf-8',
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
        if (!this.isOnline || !this.scriptURL) {
            return this.saveData(this.KEYS.INVOICES, invoice, 'saveInvoice', (items, item) => {
                const index = items.findIndex(inv => inv.id === item.id);
                if (index >= 0) items[index] = item;
                else items.push(item);
                return items;
            });
        }

        const result = await this.makeRequest('saveInvoice', invoice, 'POST');
        if (!result.success) throw new Error(result.error || 'Invoice could not be saved to Google Sheets.');
        this.mergeLocalRecord(this.KEYS.INVOICES, invoice);
        return result;
    }

    mergeLocalRecord(key, record) {
        const records = JSON.parse(localStorage.getItem(key) || '[]');
        const index = records.findIndex(item => item.id === record.id);
        if (index >= 0) records[index] = record;
        else records.unshift(record);
        localStorage.setItem(key, JSON.stringify(records));
    }

    /**
     * Internal helper to save data to localStorage and queue for sync
     */
    async saveData(key, item, action, mergeLogic, maxItems = 100) {
        try {
            let items = [];
            try {
                const stored = localStorage.getItem(key);
                items = stored ? JSON.parse(stored) : [];
                if (!Array.isArray(items) && typeof items === 'object' && items !== null) {
                    // Handle object-based storage (like pricing)
                    items = mergeLogic(items, item);
                } else {
                    items = mergeLogic(Array.isArray(items) ? items : [], item);
                }
            } catch (e) {
                console.warn(`Fallback for ${key} due to parse error`, e);
                items = [item];
            }

            // Apply trimming if it's an array
            if (Array.isArray(items) && items.length > maxItems) {
                items = items.slice(-maxItems);
                console.warn(`⚠️ Storage for ${key} trimmed to last ${maxItems} items`);
            }

            // Save to localStorage
            localStorage.setItem(key, JSON.stringify(items));
            console.log(`✅ ${action} saved to localStorage`);

            // Sync to Google Sheets (background)
            if (this.isOnline && this.scriptURL) {
                this.makeRequest(action, item, 'POST').then(result => {
                    if (result.success) {
                        console.log(`✅ ${action} synced to Google Sheets`);
                    } else {
                        console.warn(`⚠️ ${action} sync failed:`, result.error);
                        this.queueSync(action, item);
                    }
                }).catch(err => {
                    console.error(`❌ ${action} sync error:`, err);
                    this.queueSync(action, item);
                });
            } else {
                this.queueSync(action, item);
            }

            return { success: true };
        } catch (error) {
            console.error(`Error saving ${action} locally:`, error);
            return { success: false, error: error.message };
        }
    }

    async getInvoices() {
        const normalizeInvoice = invoice => {
            const customer = invoice.customer || {
                name: invoice.customerName || '',
                phone: invoice.phone || '',
                email: invoice.email || '',
                company: null
            };
            const vehicle = invoice.vehicle || {
                type: invoice.vehicleTypeId || invoice.vehicleType || '',
                typeName: invoice.vehicleTypeName || invoice.vehicleType || '',
                subtype: invoice.vehicleSubtypeId || invoice.vehicleSubtype || '',
                subtypeName: invoice.vehicleSubtypeName || '',
                license: invoice.licensePlate || ''
            };
            const sourceItems = Array.isArray(invoice.items) ? invoice.items : invoice.services || [];
            return {
                ...invoice,
                date: invoice.date || invoice.createdAt || new Date().toISOString(),
                customer,
                vehicle,
                subtotal: Number(invoice.subtotal) || 0,
                total: Number(invoice.total) || 0,
                tips: Number(invoice.tips) || 0,
                additionalCharge: Number(invoice.additionalCharge) || 0,
                discount: Number(invoice.discount) || 0,
                employees: Array.isArray(invoice.employees)
                    ? invoice.employees.map(employee => ({ ...employee, tips: Number(employee.tips) || 0 }))
                    : [],
                items: sourceItems.map(item => ({
                    ...item,
                    serviceName: item.serviceName || item.name || '',
                    price: Number(item.price) || 0
                }))
            };
        };

        try {
            if (this.isOnline) {
                const result = await this.makeRequest('getInvoices');
                if (result.success && result.data) {
                    const invoices = result.data.map(normalizeInvoice);
                    localStorage.setItem('maanWaterServiceInvoices', JSON.stringify(invoices));
                    return invoices;
                }
            }

            // Fallback to localStorage
            return this.getLocalInvoices().map(normalizeInvoice);
        } catch (error) {
            console.error('Error getting invoices:', error);
            return this.getLocalInvoices().map(normalizeInvoice);
        }
    }

    async deleteInvoice(invoiceId) {
        try {
            // Delete from localStorage
            let invoices = this.getLocalInvoices();
            invoices = invoices.filter(inv => inv.id !== invoiceId);
            localStorage.setItem(this.KEYS.INVOICES, JSON.stringify(invoices));

            // Delete from Google Sheets
            if (this.isOnline && this.scriptURL) {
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

            if (this.isOnline && this.scriptURL) {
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

    async getExpenseHistory() {
        try {
            if (this.isOnline && this.scriptURL) {
                const result = await this.makeRequest('getExpenseHistory');
                if (result.success && Array.isArray(result.data)) {
                    localStorage.setItem('expenseHistory', JSON.stringify(result.data));
                    return result.data;
                }
            }
            return JSON.parse(localStorage.getItem('expenseHistory') || '[]');
        } catch (error) {
            return JSON.parse(localStorage.getItem('expenseHistory') || '[]');
        }
    }

    /**
     * EMPLOYEES OPERATIONS
     */

    async saveEmployee(employee) {
        try {
            if (this.isOnline && this.scriptURL) {
                const result = await this.makeRequest('saveEmployee', {
                    ...employee,
                    username: employee.username || employee.code,
                    imageUrl: employee.imageUrl || employee.profilePic || ''
                }, 'POST');
                if (!result.success) throw new Error(result.error || 'Employee could not be saved to Google Sheets.');
            } else {
                this.queueSync('saveEmployee', employee);
            }

            this.mergeLocalRecord(this.KEYS.EMPLOYEES, employee);
            return { success: true };
        } catch (error) {
            console.error('Error saving employee:', error);
            return { success: false, error: error.message };
        }
    }

    async getEmployees() {
        if (this.isOnline && this.scriptURL) {
            const result = await this.makeRequest('getEmployees');
            if (!result.success || !Array.isArray(result.data)) {
                throw new Error(result.error || 'Unable to load employees from Google Sheets.');
            }
            const employees = result.data.map(employee => ({
                ...employee,
                code: employee.code || employee.employeeCode || employee.username || '',
                profilePic: employee.profilePic || employee.imageUrl || employee.image || ''
            }));
            localStorage.setItem(this.KEYS.EMPLOYEES, JSON.stringify(employees));
            return employees;
        }

        return JSON.parse(localStorage.getItem(this.KEYS.EMPLOYEES) || '[]');
    }

    /**
     * PRICING OPERATIONS
     */

    async savePricing(pricing) {
        try {
            localStorage.setItem(this.KEYS.PRICING, JSON.stringify(pricing));

            if (this.isOnline && this.scriptURL) {
                const result = await this.makeRequest('savePricing', pricing, 'POST');
                if (!result.success) throw new Error(result.error || 'Unable to save service pricing.');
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
            if (this.isOnline && this.scriptURL) {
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

    async getBillingEvaluation() {
        if (this.isOnline && this.scriptURL) {
            const result = await this.makeRequest('getBillingEvaluation');
            if (!result.success || !Array.isArray(result.data)) {
                throw new Error(result.error || 'Unable to load billing evaluation history.');
            }
            localStorage.setItem(this.KEYS.BILLING_EVALUATION, JSON.stringify(result.data));
            return result.data;
        }

        return JSON.parse(localStorage.getItem(this.KEYS.BILLING_EVALUATION) || '[]');
    }

    async saveBillingEvaluation(records) {
        if (!Array.isArray(records)) {
            throw new Error('Billing evaluation history must be a list of records.');
        }

        localStorage.setItem(this.KEYS.BILLING_EVALUATION, JSON.stringify(records));

        if (this.isOnline && this.scriptURL) {
            const result = await this.makeRequest('saveBillingEvaluation', records, 'POST');
            if (!result.success) {
                throw new Error(result.error || 'Billing evaluation history could not be saved.');
            }
            return result;
        }

        this.queueSync('saveBillingEvaluation', records);
        return { success: true };
    }

    async getBusinessSettings() {
        if (this.isOnline && this.scriptURL) {
            const result = await this.makeRequest('getBusinessSettings');
            if (!result.success || !result.data || typeof result.data !== 'object') {
                throw new Error(result.error || 'Unable to load shared business settings.');
            }
            return result.data;
        }

        return {
            vehicleTypes: JSON.parse(localStorage.getItem('maanWaterVehicleTypes') || '{}'),
            vehicleSubtypes: JSON.parse(localStorage.getItem('maanWaterVehicleSubtypes') || '{}')
        };
    }

    async saveBusinessSettings(settings) {
        localStorage.setItem('maanWaterVehicleTypes', JSON.stringify(settings.vehicleTypes || {}));
        localStorage.setItem('maanWaterVehicleSubtypes', JSON.stringify(settings.vehicleSubtypes || {}));

        if (this.isOnline && this.scriptURL) {
            const result = await this.makeRequest('saveBusinessSettings', settings, 'POST');
            if (!result.success) {
                throw new Error(result.error || 'Business settings could not be saved.');
            }
            return result;
        }

        this.queueSync('saveBusinessSettings', settings);
        return { success: true };
    }

    /**
     * COMPANY DETAILS OPERATIONS
     */

    async saveCompanyDetails(details) {
        try {
            localStorage.setItem(this.KEYS.COMPANY_DETAILS, JSON.stringify(details));

            if (this.isOnline && this.scriptURL) {
                const result = await this.makeRequest('saveCompanyDetails', details, 'POST');
                if (!result.success) throw new Error(result.error || 'Client details could not be saved to Google Sheets.');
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
            if (this.isOnline && this.scriptURL) {
                const result = await this.makeRequest('getCompanyDetails');
                if (result.success && result.data) {
                    localStorage.setItem(this.KEYS.COMPANY_DETAILS, JSON.stringify(result.data));
                    return result.data;
                }
            }

            return JSON.parse(localStorage.getItem(this.KEYS.COMPANY_DETAILS) || '[]');
        } catch (error) {
            console.error('Error getting company details:', error);
            return JSON.parse(localStorage.getItem(this.KEYS.COMPANY_DETAILS) || '[]');
        }
    }

    async getClients() {
        if (this.isOnline && this.scriptURL) {
            const result = await this.makeRequest('getClients');
            if (!result.success || !Array.isArray(result.data)) {
                throw new Error(result.error || 'Unable to load client records.');
            }
            localStorage.setItem(this.KEYS.CLIENTS, JSON.stringify(result.data));
            return result.data;
        }

        return JSON.parse(localStorage.getItem(this.KEYS.CLIENTS) || '[]');
    }

    async saveClients(clients) {
        if (!Array.isArray(clients)) {
            throw new Error('Client records must be a list.');
        }

        localStorage.setItem(this.KEYS.CLIENTS, JSON.stringify(clients));

        if (this.isOnline && this.scriptURL) {
            const result = await this.makeRequest('saveClients', clients, 'POST');
            if (!result.success) {
                throw new Error(result.error || 'Client records could not be saved.');
            }
            return result;
        }

        this.queueSync('saveClients', clients);
        return { success: true };
    }

    /**
     * LOGIN USERS OPERATIONS
     */

    async saveUser(user) {
        if (!this.isOnline || !this.scriptURL) {
            throw new Error('User changes require a connection to Google Sheets.');
        }

        const result = await this.makeRequest('saveUser', user, 'POST');
        if (!result.success) {
            const error = new Error(result.error || 'Unable to save user.');
            error.code = result.code;
            throw error;
        }

        const users = JSON.parse(localStorage.getItem(this.KEYS.USERS) || '[]');
        const index = users.findIndex(existing => existing.id === user.id);
        if (index >= 0) users[index] = user;
        else users.push(user);
        localStorage.setItem(this.KEYS.USERS, JSON.stringify(users));
        return result;
    }

    async registerUser(user) {
        if (!this.isOnline || !this.scriptURL) {
            throw new Error('Account signup requires a connection to Google Sheets.');
        }

        const result = await this.makeRequest('registerUser', user, 'POST');
        if (!result.success) {
            const error = new Error(result.error || 'Unable to create account.');
            error.code = result.code;
            throw error;
        }

        return result;
    }

    async bootstrapAdmin(user, token) {
        if (!this.isOnline || !this.scriptURL) {
            throw new Error('Administrator setup requires a connection to Google Sheets.');
        }

        const result = await this.makeRequest('bootstrapAdmin', { user, token }, 'POST');
        if (!result.success) {
            const error = new Error(result.error || 'Unable to create the administrator account.');
            error.code = result.code;
            throw error;
        }

        return result;
    }

    async getUsers() {
        if (!this.isOnline || !this.scriptURL) {
            throw new Error('Sign-in requires a connection to the account service.');
        }

        const result = await this.makeRequest('getUsers');
        if (!result.success || !Array.isArray(result.data)) {
            throw new Error(result.error || 'Unable to verify accounts with the account service.');
        }

        localStorage.setItem(this.KEYS.USERS, JSON.stringify(result.data));
        return result.data;
    }

    /**
     * SALARY OPERATIONS
     */

    async saveSalary(employeeId, date, amount) {
        try {
            const salaries = JSON.parse(localStorage.getItem(this.KEYS.SALARIES) || '{}');
            if (!salaries[date]) salaries[date] = {};
            salaries[date][employeeId] = amount;

            localStorage.setItem(this.KEYS.SALARIES, JSON.stringify(salaries));

            if (this.isOnline && this.scriptURL) {
                await this.makeRequest('saveSalary', { employeeId, date, amount }, 'POST');
            } else {
                this.queueSync('saveSalary', { employeeId, date, amount });
            }

            return { success: true };
        } catch (error) {
            console.error('Error saving salary:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * HELD & COLLECTED INVOICES
     */

    async saveHeldInvoices(invoices) {
        if (!this.isOnline || !this.scriptURL) {
            throw new Error('Billing module requires a connection to Google Sheets to save held invoices.');
        }
        const result = await this.makeRequest('saveHeldInvoices', invoices, 'POST');
        if (!result.success) throw new Error(result.error || 'Held invoices could not be saved to Google Sheets.');
        localStorage.setItem(this.KEYS.HELD_INVOICES, JSON.stringify(invoices));
        return result;
    }

    async getHeldInvoices() {
        if (this.isOnline && this.scriptURL) {
            const result = await this.makeRequest('getHeldInvoices');
            if (!result.success || !Array.isArray(result.data)) {
                throw new Error(result.error || 'Unable to load held invoices from Google Sheets.');
            }
            localStorage.setItem(this.KEYS.HELD_INVOICES, JSON.stringify(result.data));
            return result.data;
        }
        return JSON.parse(localStorage.getItem(this.KEYS.HELD_INVOICES) || '[]');
    }

    async saveCollectedInvoices(invoices) {
        return this.saveData(this.KEYS.COLLECTED_INVOICES, invoices, 'saveCollectedInvoices', (old, items) => items);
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
        localStorage.setItem(this.KEYS.SYNC_QUEUE, JSON.stringify(this.syncQueue));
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

            // Sync users and billing workflow records
            const users = JSON.parse(localStorage.getItem('maanWaterServiceUsers') || '[]');
            for (const user of users) await this.saveUser(user);

            const heldInvoices = JSON.parse(localStorage.getItem('heldInvoices') || '[]');
            await this.saveHeldInvoices(heldInvoices);

            const collectedInvoices = JSON.parse(localStorage.getItem('collectedInvoices') || '[]');
            await this.saveCollectedInvoices(collectedInvoices);

            const salaries = JSON.parse(localStorage.getItem('maanWaterServiceSalaries') || '{}');
            for (const date of Object.keys(salaries)) {
                for (const employeeId of Object.keys(salaries[date] || {})) {
                    await this.saveSalary(employeeId, date, salaries[date][employeeId]);
                }
            }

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
            await this.getUsers();
            await this.getExpenseHistory();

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
        const invoices = localStorage.getItem(this.KEYS.INVOICES);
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
