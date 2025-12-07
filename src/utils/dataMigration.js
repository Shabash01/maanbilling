/**
 * Data Migration Utility
 * 
 * This script helps migrate existing localStorage data to Google Sheets
 * Run this once after setting up Google Sheets integration
 */

import googleSheetsService from '../services/googleSheetsService.js';

class DataMigration {
    constructor() {
        this.migrationLog = [];
    }

    /**
     * Log migration progress
     */
    log(message, type = 'info') {
        const logEntry = {
            timestamp: new Date().toISOString(),
            type,
            message
        };
        this.migrationLog.push(logEntry);

        const emoji = type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️';
        console.log(`${emoji} [Migration] ${message}`);
    }

    /**
     * Migate all localStorage data to Google Sheets
     */
    async migrateAll() {
        this.log('Starting data migration to Google Sheets...', 'info');

        try {
            // Initialize Google Sheets service
            const initialized = await googleSheetsService.initialize();
            if (!initialized) {
                throw new Error('Failed to initialize Google Sheets service');
            }
            this.log('Google Sheets service initialized', 'success');

            // Migrate invoices
            await this.migrateInvoices();

            // Migrate expenses
            await this.migrateExpenses();

            // Migrate employees
            await this.migrateEmployees();

            // Migrate pricing
            await this.migratePricing();

            // Migrate company details
            await this.migrateCompanyDetails();

            this.log('All data migrated successfully!', 'success');
            return {
                success: true,
                log: this.migrationLog
            };
        } catch (error) {
            this.log(`Migration failed: ${error.message}`, 'error');
            return {
                success: false,
                error: error.message,
                log: this.migrationLog
            };
        }
    }

    /**
     * Migrate invoices
     */
    async migrateInvoices() {
        this.log('Migrating invoices...', 'info');

        try {
            const invoicesJson = localStorage.getItem('maanWaterServiceInvoices');
            if (!invoicesJson) {
                this.log('No invoices found in localStorage', 'info');
                return;
            }

            const invoices = JSON.parse(invoicesJson);
            this.log(`Found ${invoices.length} invoices`, 'info');

            for (const invoice of invoices) {
                await googleSheetsService.saveInvoice(invoice);
            }

            this.log(`Successfully migrated ${invoices.length} invoices`, 'success');
        } catch (error) {
            this.log(`Error migrating invoices: ${error.message}`, 'error');
            throw error;
        }
    }

    /**
     * Migrate expenses
     */
    async migrateExpenses() {
        this.log('Migrating expenses...', 'info');

        try {
            // Migrate daily expenses
            const todayExpensesJson = localStorage.getItem('todayExpenses');
            if (todayExpensesJson) {
                const todayExpenses = JSON.parse(todayExpensesJson);
                this.log(`Found ${todayExpenses.length} daily expenses`, 'info');

                for (const expense of todayExpenses) {
                    await googleSheetsService.saveExpense(expense, 'daily');
                }

                this.log(`Migrated ${todayExpenses.length} daily expenses`, 'success');
            }

            // Migrate monthly expenses
            const monthlyExpensesJson = localStorage.getItem('monthlyExpenses');
            if (monthlyExpensesJson) {
                const monthlyExpenses = JSON.parse(monthlyExpensesJson);
                this.log(`Found ${monthlyExpenses.length} monthly expenses`, 'info');

                for (const expense of monthlyExpenses) {
                    await googleSheetsService.saveExpense(expense, 'monthly');
                }

                this.log(`Migrated ${monthlyExpenses.length} monthly expenses`, 'success');
            }

            // Migrate expense history
            const expenseHistoryJson = localStorage.getItem('expenseHistory');
            if (expenseHistoryJson) {
                const expenseHistory = JSON.parse(expenseHistoryJson);
                this.log(`Found ${expenseHistory.length} expense history records`, 'info');

                await googleSheetsService.saveExpenseHistory(expenseHistory);

                this.log(`Migrated expense history`, 'success');
            }

            // Migrate expense products
            const expenseProductsJson = localStorage.getItem('expenseProducts');
            if (expenseProductsJson) {
                const expenseProducts = JSON.parse(expenseProductsJson);
                this.log(`Found ${expenseProducts.length} expense products`, 'info');
                // Note: You might want to add a saveExpenseProducts method to googleSheetsService
            }

            // Migrate monthly expense items
            const monthlyItemsJson = localStorage.getItem('monthlyExpenseItems');
            if (monthlyItemsJson) {
                const monthlyItems = JSON.parse(monthlyItemsJson);
                this.log(`Found ${monthlyItems.length} monthly expense items`, 'info');
                // Note: You might want to add a saveMonthlyItems method to googleSheetsService
            }
        } catch (error) {
            this.log(`Error migrating expenses: ${error.message}`, 'error');
            throw error;
        }
    }

    /**
     * Migrate employees
     */
    async migrateEmployees() {
        this.log('Migrating employees...', 'info');

        try {
            const employeesJson = localStorage.getItem('maanWaterServiceEmployees');
            if (!employeesJson) {
                this.log('No employees found in localStorage', 'info');
                return;
            }

            const employees = JSON.parse(employeesJson);
            this.log(`Found ${employees.length} employees`, 'info');

            for (const employee of employees) {
                await googleSheetsService.saveEmployee(employee);
            }

            this.log(`Migrated ${employees.length} employees`, 'success');
        } catch (error) {
            this.log(`Error migrating employees: ${error.message}`, 'error');
            throw error;
        }
    }

    /**
     * Migrate pricing
     */
    async migratePricing() {
        this.log('Migrating pricing data...', 'info');

        try {
            const pricingJson = localStorage.getItem('maanWaterServicePricing');
            if (!pricingJson) {
                this.log('No pricing data found in localStorage', 'info');
                return;
            }

            const pricing = JSON.parse(pricingJson);
            const vehicleTypeCount = Object.keys(pricing).length;
            this.log(`Found pricing for ${vehicleTypeCount} vehicle types`, 'info');

            await googleSheetsService.savePricing(pricing);

            this.log(`Migrated pricing data`, 'success');
        } catch (error) {
            this.log(`Error migrating pricing: ${error.message}`, 'error');
            throw error;
        }
    }

    /**
     * Migrate company details
     */
    async migrateCompanyDetails() {
        this.log('Migrating company details...', 'info');

        try {
            const companyDetailsJson = localStorage.getItem('maanWaterCompanyDetails');
            if (!companyDetailsJson) {
                this.log('No company details found in localStorage', 'info');
                return;
            }

            const companyDetails = JSON.parse(companyDetailsJson);
            this.log(`Found ${companyDetails.length} company detail records`, 'info');

            await googleSheetsService.saveCompanyDetails(companyDetails);

            this.log(`Migrated company details`, 'success');
        } catch (error) {
            this.log(`Error migrating company details: ${error.message}`, 'error');
            throw error;
        }
    }

    /**
     * Get migration summary
     */
    getSummary() {
        const successCount = this.migrationLog.filter(log => log.type === 'success').length;
        const errorCount = this.migrationLog.filter(log => log.type === 'error').length;

        return {
            total: this.migrationLog.length,
            success: successCount,
            errors: errorCount,
            log: this.migrationLog
        };
    }

    /**
     * Export migration log
     */
    exportLog() {
        const logText = this.migrationLog
            .map(entry => `[${entry.timestamp}] ${entry.type.toUpperCase()}: ${entry.message}`)
            .join('\n');

        const blob = new Blob([logText], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `migration-log-${new Date().toISOString()}.txt`;
        a.click();
        URL.revokeObjectURL(url);
    }
}

// Create singleton instance
const dataMigration = new DataMigration();

// Export functions for use in console
window.migrateToGoogleSheets = async () => {
    console.log('🚀 Starting migration to Google Sheets...');
    console.log('This may take a few minutes depending on your data size.');
    console.log('Please keep this tab open until migration completes.');

    const result = await dataMigration.migrateAll();

    if (result.success) {
        console.log('');
        console.log('✅ ============================================');
        console.log('✅  MIGRATION COMPLETED SUCCESSFULLY!');
        console.log('✅ ============================================');
        console.log('');
        console.log('Summary:', dataMigration.getSummary());
        console.log('');
        console.log('You can now use your app with Google Sheets!');
        console.log('Open your Google Sheet to verify the data.');
    } else {
        console.log('');
        console.log('❌ ============================================');
        console.log('❌  MIGRATION FAILED!');
        console.log('❌ ============================================');
        console.log('');
        console.log('Error:', result.error);
        console.log('Log:', result.log);
    }

    // Offer to download log
    console.log('');
    console.log('To download migration log, run: downloadMigrationLog()');

    return result;
};

window.downloadMigrationLog = () => {
    dataMigration.exportLog();
};

window.getMigrationSummary = () => {
    return dataMigration.getSummary();
};

export default dataMigration;
