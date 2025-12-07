import React, { useState } from 'react';
import ProfitLossAnalysis from './ProfitLossAnalysis';
import EmployeePerformance from './EmployeePerformance';
import ExpenseConfiguration from './ExpenseConfiguration';
import './ChartPage.css';

function ChartPage() {
  const [activeTab, setActiveTab] = useState('profit-loss');

  return (
    <div className="chart-page">
      <div className="chart-header">
        <h2>📈 Business Analytics</h2>
        <p>Comprehensive business insights and performance tracking</p>
      </div>

      <div className="chart-tabs">
        <button 
          className={`chart-tab-btn ${activeTab === 'profit-loss' ? 'active' : ''}`}
          onClick={() => setActiveTab('profit-loss')}
        >
          💰 Profit & Loss
        </button>
        <button 
          className={`chart-tab-btn ${activeTab === 'employee-performance' ? 'active' : ''}`}
          onClick={() => setActiveTab('employee-performance')}
        >
          👥 Employee Performance
        </button>
        <button 
          className={`chart-tab-btn ${activeTab === 'expense-config' ? 'active' : ''}`}
          onClick={() => setActiveTab('expense-config')}
        >
          ⚙️ Expense Configuration
        </button>
      </div>

      <div className="chart-content">
        {activeTab === 'profit-loss' && <ProfitLossAnalysis />}
        {activeTab === 'employee-performance' && <EmployeePerformance />}
        {activeTab === 'expense-config' && <ExpenseConfiguration />}
      </div>
    </div>
  );
}

export default ChartPage;