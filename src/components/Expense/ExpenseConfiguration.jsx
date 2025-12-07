import React, { useState, useEffect } from 'react';
import './ExpenseConfiguration.css';

function ExpenseConfiguration() {
  const [monthlyExpenses, setMonthlyExpenses] = useState({
    rent: 0,
    electricity: 0,
    other: 0
  });
  const [currentMonthDays, setCurrentMonthDays] = useState(30);
  const [assumedElectricity, setAssumedElectricity] = useState(0);

  useEffect(() => {
    // Load saved configuration
    const savedConfig = localStorage.getItem('expenseConfiguration');
    if (savedConfig) {
      const config = JSON.parse(savedConfig);
      setMonthlyExpenses(config.monthlyExpenses || { rent: 0, electricity: 0, other: 0 });
      setCurrentMonthDays(config.currentMonthDays || new Date().getDate());
    }

    // Calculate current month days
    const today = new Date();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    setCurrentMonthDays(daysInMonth);
  }, []);

  const saveConfiguration = () => {
    const config = {
      monthlyExpenses,
      currentMonthDays,
      lastUpdated: new Date().toISOString()
    };
    localStorage.setItem('expenseConfiguration', JSON.stringify(config));
    alert('Expense configuration saved successfully!');
  };

  const calculateDailyRates = () => {
    const dailyRent = monthlyExpenses.rent / currentMonthDays;
    const dailyElectricity = monthlyExpenses.electricity / currentMonthDays;
    const dailyOther = monthlyExpenses.other / currentMonthDays;

    return {
      dailyRent: dailyRent || 0,
      dailyElectricity: dailyElectricity || 0,
      dailyOther: dailyOther || 0,
      totalDaily: dailyRent + dailyElectricity + dailyOther
    };
  };

  const dailyRates = calculateDailyRates();

  return (
    <div className="expense-configuration">
      <h3>📅 Monthly Expense Configuration</h3>
      <p className="config-description">
        Configure your monthly fixed expenses to calculate accurate daily profit/loss
      </p>

      <div className="config-form">
        <div className="form-group">
          <label>Monthly Rent (₹)</label>
          <input
            type="number"
            value={monthlyExpenses.rent}
            onChange={(e) => setMonthlyExpenses(prev => ({
              ...prev,
              rent: parseFloat(e.target.value) || 0
            }))}
            placeholder="e.g., 30000"
          />
        </div>

        <div className="form-group">
          <label>Monthly Electricity Bill (₹)</label>
          <input
            type="number"
            value={monthlyExpenses.electricity}
            onChange={(e) => setMonthlyExpenses(prev => ({
              ...prev,
              electricity: parseFloat(e.target.value) || 0
            }))}
            placeholder="e.g., 30000"
          />
          <small>For 2-month bills, divide by 2 for monthly amount</small>
        </div>

        <div className="form-group">
          <label>Other Monthly Fixed Expenses (₹)</label>
          <input
            type="number"
            value={monthlyExpenses.other}
            onChange={(e) => setMonthlyExpenses(prev => ({
              ...prev,
              other: parseFloat(e.target.value) || 0
            }))}
            placeholder="e.g., 5000"
          />
        </div>

        <div className="form-group">
          <label>Days in Current Month</label>
          <input
            type="number"
            value={currentMonthDays}
            onChange={(e) => setCurrentMonthDays(parseInt(e.target.value) || 30)}
            min="28"
            max="31"
          />
          <small>Automatically calculated: {currentMonthDays} days</small>
        </div>
      </div>

      <div className="daily-breakdown">
        <h4>Daily Expense Breakdown</h4>
        <div className="breakdown-cards">
          <div className="breakdown-card">
            <span className="label">Daily Rent</span>
            <span className="value">₹{dailyRates.dailyRent.toFixed(2)}</span>
          </div>
          <div className="breakdown-card">
            <span className="label">Daily Electricity</span>
            <span className="value">₹{dailyRates.dailyElectricity.toFixed(2)}</span>
          </div>
          <div className="breakdown-card">
            <span className="label">Daily Other</span>
            <span className="value">₹{dailyRates.dailyOther.toFixed(2)}</span>
          </div>
          <div className="breakdown-card total">
            <span className="label">Total Daily Fixed Cost</span>
            <span className="value">₹{dailyRates.totalDaily.toFixed(2)}</span>
          </div>
        </div>
      </div>

      <div className="assumption-section">
        <h4>⚡ Current Month Electricity Assumption</h4>
        <p className="assumption-description">
          For current month profit calculation, provide expected electricity bill:
        </p>
        <div className="form-group">
          <label>Assumed Current Month Electricity Bill (₹)</label>
          <input
            type="number"
            value={assumedElectricity}
            onChange={(e) => setAssumedElectricity(parseFloat(e.target.value) || 0)}
            placeholder="e.g., 28000"
          />
          <small>Daily rate: ₹{(assumedElectricity / currentMonthDays).toFixed(2)}</small>
        </div>
      </div>

      <button className="save-btn" onClick={saveConfiguration}>
        💾 Save Configuration
      </button>
    </div>
  );
}

export default ExpenseConfiguration;