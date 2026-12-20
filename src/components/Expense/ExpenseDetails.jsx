import React, { useState, useEffect } from 'react';
import TodaysExpense from './TodaysExpense';
import MonthlyExpense from './MonthlyExpense';
import CustomizeHistory from './CustomizeHistory';
import googleSheetsService from '../../services/googleSheetsService';
import './ExpenseDetails.css';

const ExpenseDetails = () => {
  const [activeTab, setActiveTab] = useState(() => {
    // Load active tab from localStorage or default to 'today'
    return localStorage.getItem('expenseActiveTab') || 'today';
  });
  const [expenseProducts, setExpenseProducts] = useState([]);
  const [monthlyExpenseItems, setMonthlyExpenseItems] = useState([]);
  const [monthlyExpenses, setMonthlyExpenses] = useState([]);
  const [expenseHistory, setExpenseHistory] = useState([]);
  const [todayExpenses, setTodayExpenses] = useState([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // Save active tab to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('expenseActiveTab', activeTab);
    
    // Also save to app state for better persistence
    const expenseState = {
      activeTab,
      lastSaved: new Date().toISOString()
    };
    localStorage.setItem('expensePageState', JSON.stringify(expenseState));
  }, [activeTab]);

  // Load all data from localStorage on component mount
  useEffect(() => {
    console.log('Loading all data from localStorage...');
    loadAllData();
    setupDailyResetCheck();
  }, []);

  const loadAllData = () => {
    try {
      // Load products
      const savedProducts = localStorage.getItem('expenseProducts');
      console.log('Saved products:', savedProducts);
      if (savedProducts) {
        setExpenseProducts(JSON.parse(savedProducts));
      } else {
        // Initialize with default products
        const defaultProducts = [
          { id: '1', name: 'Office Supplies', price: 50 },
          { id: '2', name: 'Electricity Bill', price: 200 },
          { id: '3', name: 'Internet Bill', price: 80 },
          { id: '4', name: 'Cleaning Materials', price: 30 }
        ];
        setExpenseProducts(defaultProducts);
        localStorage.setItem('expenseProducts', JSON.stringify(defaultProducts));
      }

      // Load monthly items (for dropdown)
      const savedMonthlyItems = localStorage.getItem('monthlyExpenseItems');
      console.log('Saved monthly items:', savedMonthlyItems);
      if (savedMonthlyItems) {
        setMonthlyExpenseItems(JSON.parse(savedMonthlyItems));
      } else {
        // Initialize with default monthly items
        const defaultMonthlyItems = [
          { id: '1', name: 'Rent', price: 15000 },
          { id: '2', name: 'Staff Salary', price: 8000 },
          { id: '3', name: 'Internet', price: 1200 }
        ];
        setMonthlyExpenseItems(defaultMonthlyItems);
        localStorage.setItem('monthlyExpenseItems', JSON.stringify(defaultMonthlyItems));
      }

      // Load monthly expenses (table data - permanent)
      const savedMonthlyExpenses = localStorage.getItem('monthlyExpenses');
      console.log('Saved monthly expenses:', savedMonthlyExpenses);
      if (savedMonthlyExpenses) {
        setMonthlyExpenses(JSON.parse(savedMonthlyExpenses));
      } else {
        setMonthlyExpenses([]);
        localStorage.setItem('monthlyExpenses', JSON.stringify([]));
      }

      // Load today's expenses (resets daily)
      const savedTodayExpenses = localStorage.getItem('todayExpenses');
      const lastResetDate = localStorage.getItem('todayExpensesLastReset');
      const today = new Date().toDateString();
      
      console.log('Saved today expenses:', savedTodayExpenses);
      console.log('Last reset date:', lastResetDate);
      console.log('Today:', today);
      
      if (savedTodayExpenses && lastResetDate === today) {
        setTodayExpenses(JSON.parse(savedTodayExpenses));
      } else {
        // Reset today's expenses if it's a new day after 12 PM
        console.log('Resetting today expenses for new day');
        setTodayExpenses([]);
        localStorage.setItem('todayExpenses', JSON.stringify([]));
        localStorage.setItem('todayExpensesLastReset', today);
      }

      // Load history (permanent) - THIS IS THE KEY FIX
      const savedHistory = localStorage.getItem('expenseHistory');
      console.log('Saved history:', savedHistory);
      if (savedHistory) {
        const parsedHistory = JSON.parse(savedHistory);
        console.log('Parsed history:', parsedHistory);
        setExpenseHistory(parsedHistory);
      } else {
        console.log('No history found, initializing empty array');
        setExpenseHistory([]);
        localStorage.setItem('expenseHistory', JSON.stringify([]));
      }

      // Load active tab state if available
      const savedExpenseState = localStorage.getItem('expensePageState');
      if (savedExpenseState) {
        const expenseState = JSON.parse(savedExpenseState);
        if (expenseState.activeTab) {
          setActiveTab(expenseState.activeTab);
        }
      }

      setIsLoaded(true);
      console.log('All data loaded successfully');
    } catch (error) {
      console.error('Error loading data:', error);
      // Initialize with empty arrays if there's an error
      setExpenseProducts([]);
      setMonthlyExpenseItems([]);
      setMonthlyExpenses([]);
      setTodayExpenses([]);
      setExpenseHistory([]);
      setIsLoaded(true);
    }
  };

  const setupDailyResetCheck = () => {
    // Check every minute if we need to reset today's expenses
    const interval = setInterval(() => {
      const now = new Date();
      const today = now.toDateString();
      const lastResetDate = localStorage.getItem('todayExpensesLastReset');
      
      // Reset if it's a new day after 12 PM
      if (lastResetDate !== today && now.getHours() >= 12) {
        console.log('Auto-resetting today expenses for new day');
        setTodayExpenses([]);
        localStorage.setItem('todayExpenses', JSON.stringify([]));
        localStorage.setItem('todayExpensesLastReset', today);
      }
    }, 60000); // Check every minute

    return () => clearInterval(interval);
  };

  // Save products to localStorage whenever they change
  useEffect(() => {
    if (isLoaded && expenseProducts.length > 0) {
      localStorage.setItem('expenseProducts', JSON.stringify(expenseProducts));
      console.log('Products saved to localStorage');
    }
  }, [expenseProducts, isLoaded]);

  // Save monthly items to localStorage whenever they change
  useEffect(() => {
    if (isLoaded && monthlyExpenseItems.length > 0) {
      localStorage.setItem('monthlyExpenseItems', JSON.stringify(monthlyExpenseItems));
      console.log('Monthly items saved to localStorage');
    }
  }, [monthlyExpenseItems, isLoaded]);

  // Save monthly expenses to localStorage whenever they change
  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem('monthlyExpenses', JSON.stringify(monthlyExpenses));
      console.log('Monthly expenses saved to localStorage:', monthlyExpenses);
      monthlyExpenses.forEach(expense => googleSheetsService.saveExpense(expense, 'monthly'));
      
      // Auto-save monthly expenses to history when they change
      if (monthlyExpenses.length > 0) {
        saveMonthlyExpensesToHistory(monthlyExpenses);
      }
    }
  }, [monthlyExpenses, isLoaded]);

  // Save today's expenses to localStorage and auto-save to history
  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem('todayExpenses', JSON.stringify(todayExpenses));
      console.log('Today expenses saved to localStorage:', todayExpenses);
      todayExpenses.forEach(expense => googleSheetsService.saveExpense(expense, 'daily'));
      
      // Auto-save today's expenses to history when they change
      if (todayExpenses.length > 0) {
        saveTodayExpensesToHistory(todayExpenses);
      }
    }
  }, [todayExpenses, isLoaded]);

  // Save history to localStorage whenever it changes
  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem('expenseHistory', JSON.stringify(expenseHistory));
      googleSheetsService.saveExpenseHistory(expenseHistory);
      console.log('History saved to localStorage:', expenseHistory);
    }
  }, [expenseHistory, isLoaded]);

  const saveMonthlyExpensesToHistory = (currentMonthlyExpenses) => {
    const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM format
    
    // Check if we already have a record for this month
    const existingMonthlyRecordIndex = expenseHistory.findIndex(
      record => record.type === 'monthly' && record.month === currentMonth
    );

    const monthlyRecord = {
      id: existingMonthlyRecordIndex !== -1 ? expenseHistory[existingMonthlyRecordIndex].id : Date.now().toString(),
      date: new Date().toISOString(),
      month: currentMonth,
      items: currentMonthlyExpenses.map(expense => ({
        name: expense.name,
        price: expense.price,
        quantity: expense.quantity,
        subtotal: expense.subtotal,
        type: expense.type
      })),
      totalAmount: currentMonthlyExpenses.reduce((sum, item) => sum + item.subtotal, 0),
      type: 'monthly',
      timestamp: new Date().toISOString()
    };

    let updatedHistory;
    if (existingMonthlyRecordIndex !== -1) {
      // Update existing monthly record
      updatedHistory = [...expenseHistory];
      updatedHistory[existingMonthlyRecordIndex] = monthlyRecord;
      console.log('Updated monthly record in history:', monthlyRecord);
    } else {
      // Add new monthly record
      updatedHistory = [monthlyRecord, ...expenseHistory];
      console.log('Added new monthly record to history:', monthlyRecord);
    }

    setExpenseHistory(updatedHistory);
  };

  const saveTodayExpensesToHistory = (currentTodayExpenses) => {
    const today = new Date().toDateString();
    
    // Check if we already have a record for today
    const existingTodayRecordIndex = expenseHistory.findIndex(
      record => record.type === 'daily' && record.day === today
    );

    const todayRecord = {
      id: existingTodayRecordIndex !== -1 ? expenseHistory[existingTodayRecordIndex].id : Date.now().toString(),
      date: new Date().toISOString(),
      day: today,
      items: currentTodayExpenses.map(expense => ({
        name: expense.name,
        price: expense.price,
        quantity: expense.quantity,
        total: expense.total,
        type: expense.type
      })),
      totalAmount: currentTodayExpenses.reduce((sum, item) => sum + item.total, 0),
      type: 'daily',
      timestamp: new Date().toISOString()
    };

    let updatedHistory;
    if (existingTodayRecordIndex !== -1) {
      // Update existing today record
      updatedHistory = [...expenseHistory];
      updatedHistory[existingTodayRecordIndex] = todayRecord;
      console.log('Updated today record in history:', todayRecord);
    } else {
      // Add new today record
      updatedHistory = [todayRecord, ...expenseHistory];
      console.log('Added new today record to history:', todayRecord);
    }

    setExpenseHistory(updatedHistory);
  };

  const updateProducts = (newProducts) => {
    setExpenseProducts(newProducts);
    localStorage.setItem('expenseProducts', JSON.stringify(newProducts));
  };

  const updateMonthlyItems = (newMonthlyItems) => {
    setMonthlyExpenseItems(newMonthlyItems);
    localStorage.setItem('monthlyExpenseItems', JSON.stringify(newMonthlyItems));
  };

  const updateMonthlyExpenses = (newMonthlyExpenses) => {
    setMonthlyExpenses(newMonthlyExpenses);
  };

  const updateTodayExpenses = (newTodayExpenses) => {
    setTodayExpenses(newTodayExpenses);
  };

  // Enhanced tab change handler
  const handleTabChange = (tabName) => {
    setActiveTab(tabName);
    
    // Save tab-specific state
    const tabState = {
      tab: tabName,
      timestamp: new Date().toISOString(),
      user: 'current' // You can add user info here if needed
    };
    localStorage.setItem(`expenseTab_${tabName}`, JSON.stringify(tabState));
  };

  if (!isLoaded) {
    return (
      <div className="expense-page">
        <div className="loading-state">
          <div className="loading-spinner">⏳</div>
          <h3>Loading Expense Data...</h3>
          <p>Please wait while we load your expense records</p>
        </div>
      </div>
    );
  }

  return (
    <div className="expense-page">
      <div className="expense-header">
        <h1>Expense Management</h1>
        <p>Track and manage your daily and monthly business expenses</p>
        <div className="auto-save-notice">
          <small>💡 All data is automatically saved and preserved permanently</small>
          <small>🔄 Page state preserved on refresh</small>
        </div>
      </div>

      <div className="expense-tabs">
        <button 
          className={`tab-btn ${activeTab === 'today' ? 'active' : ''}`}
          onClick={() => handleTabChange('today')}
        >
          📝 Today's Expense
        </button>
        <button 
          className={`tab-btn ${activeTab === 'monthly' ? 'active' : ''}`}
          onClick={() => handleTabChange('monthly')}
        >
          📅 Monthly Expense
        </button>
        <button 
          className={`tab-btn ${activeTab === 'customize' ? 'active' : ''}`}
          onClick={() => handleTabChange('customize')}
        >
          ⚙️ Customize & History
        </button>
      </div>

      <div className="expense-content">
        {activeTab === 'today' && (
          <TodaysExpense 
            products={expenseProducts}
            monthlyItems={monthlyExpenseItems}
            todayExpenses={todayExpenses}
            onTodayExpensesUpdate={updateTodayExpenses}
          />
        )}
        {activeTab === 'monthly' && (
          <MonthlyExpense 
            monthlyItems={monthlyExpenseItems}
            monthlyExpenses={monthlyExpenses}
            onMonthlyExpensesUpdate={updateMonthlyExpenses}
          />
        )}
        {activeTab === 'customize' && (
          <CustomizeHistory 
            products={expenseProducts}
            monthlyItems={monthlyExpenseItems}
            history={expenseHistory}
            onUpdateProducts={updateProducts}
            onUpdateMonthlyItems={updateMonthlyItems}
          />
        )}
      </div>
    </div>
  );
};

export default ExpenseDetails;