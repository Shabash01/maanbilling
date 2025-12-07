import React, { useState, useEffect } from 'react';
import { format, parseISO, startOfMonth, differenceInDays } from 'date-fns';
import './ExpenseConfiguration.css';

function ExpenseConfiguration() {
  const [ebAmount, setEbAmount] = useState('');
  const [lastEbDate, setLastEbDate] = useState('');
  const [monthlyRent, setMonthlyRent] = useState('');
  const [currentData, setCurrentData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Set default last EB date to today
    if (!lastEbDate) {
      setLastEbDate(format(new Date(), 'yyyy-MM-dd'));
    }
  }, []);

  const calculateCurrentProfit = () => {
    setLoading(true);
    
    setTimeout(() => {
      try {
        // Load current month data
        const savedInvoices = localStorage.getItem('maanWaterServiceInvoices');
        const savedSalaries = localStorage.getItem('maanWaterServiceSalaries');
        
        const invoices = savedInvoices ? JSON.parse(savedInvoices) : [];
        const salaries = savedSalaries ? JSON.parse(savedSalaries) : {};

        const currentDate = new Date();
        const monthStart = startOfMonth(currentDate);
        const daysInMonth = differenceInDays(currentDate, monthStart) + 1;

        // Calculate daily rent
        const dailyRent = monthlyRent ? parseFloat(monthlyRent) / 30 : 0;
        const rentToDate = dailyRent * daysInMonth;

        // Filter current month invoices
        const monthInvoices = invoices.filter(inv => {
          const invDate = new Date(inv.date);
          return invDate >= monthStart && invDate <= currentDate;
        });

        // Calculate current month revenue
        const currentRevenue = monthInvoices.reduce((sum, inv) => sum + inv.total, 0);

        // Calculate current month salaries
        const currentSalaries = Object.entries(salaries).reduce((sum, [date, daySalaries]) => {
          const salaryDate = new Date(date);
          if (salaryDate >= monthStart && salaryDate <= currentDate) {
            const dayTotal = Object.values(daySalaries).reduce((daySum, salary) => daySum + (salary || 0), 0);
            return sum + dayTotal;
          }
          return sum;
        }, 0);

        // Calculate total expenses (EB + Rent)
        const totalExpenses = (parseFloat(ebAmount) || 0) + rentToDate;

        // Calculate net profit
        const netProfit = currentRevenue - currentSalaries - totalExpenses;
        const investment = totalExpenses + currentSalaries;
        const roi = investment > 0 ? (netProfit / investment) * 100 : 0;

        // Calculate employee performance for current month
        const employeePerformance = calculateEmployeePerformance(monthInvoices, salaries, monthStart, currentDate);

        setCurrentData({
          currentRevenue,
          currentSalaries,
          totalExpenses,
          netProfit,
          roi,
          rentToDate,
          ebAmount: parseFloat(ebAmount) || 0,
          daysInMonth,
          employeePerformance,
          period: {
            start: monthStart,
            end: currentDate
          }
        });
      } catch (error) {
        console.error('Error calculating current profit:', error);
      } finally {
        setLoading(false);
      }
    }, 500);
  };

  const calculateEmployeePerformance = (invoices, salaries, startDate, endDate) => {
    const employeeMap = {};
    
    // Process each invoice to calculate employee contributions
    invoices.forEach(invoice => {
      const totalRevenue = invoice.total;
      let employeesInInvoice = [];
      
      // Get employees who worked on this invoice
      if (invoice.employees) {
        employeesInInvoice = invoice.employees;
      } else if (invoice.employee) {
        employeesInInvoice = [invoice.employee];
      }
      
      // Split revenue equally among employees
      const revenuePerEmployee = employeesInInvoice.length > 0 ? totalRevenue / employeesInInvoice.length : 0;
      
      employeesInInvoice.forEach(emp => {
        if (!employeeMap[emp.id]) {
          employeeMap[emp.id] = {
            id: emp.id,
            name: emp.name,
            totalRevenue: 0,
            salary: 0,
            serviceCount: 0
          };
        }
        
        employeeMap[emp.id].totalRevenue += revenuePerEmployee;
        employeeMap[emp.id].serviceCount += 1;
      });
    });

    // Add salaries
    Object.entries(salaries).forEach(([date, daySalaries]) => {
      const salaryDate = new Date(date);
      if (salaryDate >= startDate && salaryDate <= endDate) {
        Object.entries(daySalaries).forEach(([empId, salary]) => {
          if (employeeMap[empId]) {
            employeeMap[empId].salary += salary || 0;
          }
        });
      }
    });

    // Calculate net contribution and performance percentage
    const employees = Object.values(employeeMap).map(emp => {
      const netContribution = emp.totalRevenue - emp.salary;
      return {
        ...emp,
        netContribution,
        performancePercentage: emp.totalRevenue > 0 ? (netContribution / emp.totalRevenue) * 100 : 0
      };
    });

    // Sort by performance (net contribution)
    return employees.sort((a, b) => b.netContribution - a.netContribution);
  };

  const renderProfitChart = () => {
    if (!currentData) return null;

    const profitPercentage = Math.min(Math.max(currentData.roi, -100), 100);
    const isPositive = profitPercentage >= 0;

    return (
      <div className="current-profit-chart">
        <h3>Current Month Profit/Loss</h3>
        <div className="profit-gauge">
          <div className="gauge-container">
            <div className="gauge-background">
              <div 
                className={`gauge-fill ${isPositive ? 'positive' : 'negative'}`}
                style={{ width: `${Math.abs(profitPercentage)}%` }}
              ></div>
            </div>
            <div className="gauge-value">
              {currentData.roi.toFixed(1)}% ROI
            </div>
          </div>
        </div>
        
        <div className="profit-breakdown">
          <div className="breakdown-item">
            <span>Revenue:</span>
            <span className="revenue">₹{currentData.currentRevenue.toFixed(2)}</span>
          </div>
          <div className="breakdown-item">
            <span>Salaries:</span>
            <span className="cost">₹{currentData.currentSalaries.toFixed(2)}</span>
          </div>
          <div className="breakdown-item">
            <span>EB Bill:</span>
            <span className="cost">₹{currentData.ebAmount.toFixed(2)}</span>
          </div>
          <div className="breakdown-item">
            <span>Rent ({currentData.daysInMonth} days):</span>
            <span className="cost">₹{currentData.rentToDate.toFixed(2)}</span>
          </div>
          <div className="breakdown-item total">
            <span>Net Profit:</span>
            <span className={isPositive ? 'profit' : 'loss'}>
              ₹{Math.abs(currentData.netProfit).toFixed(2)}
            </span>
          </div>
        </div>
      </div>
    );
  };

  const renderTopPerformers = () => {
    if (!currentData || currentData.employeePerformance.length === 0) return null;

    return (
      <div className="top-performers">
        <h3>🏆 Top Performers This Month</h3>
        <div className="performers-grid">
          {currentData.employeePerformance.slice(0, 3).map((emp, index) => (
            <div key={emp.id} className={`performer-card rank-${index + 1}`}>
              <div className="rank-badge">
                {index === 0 ? '🥇' : index === 1 ? '🥈' : '🥉'}
              </div>
              <div className="performer-info">
                <h4>{emp.name}</h4>
                <div className="performance-stats">
                  <div className="stat">
                    <span>Revenue:</span>
                    <span className="revenue">₹{emp.totalRevenue.toFixed(2)}</span>
                  </div>
                  <div className="stat">
                    <span>Salary:</span>
                    <span className="cost">₹{emp.salary.toFixed(2)}</span>
                  </div>
                  <div className="stat">
                    <span>Net:</span>
                    <span className={emp.netContribution >= 0 ? 'profit' : 'loss'}>
                      ₹{Math.abs(emp.netContribution).toFixed(2)}
                    </span>
                  </div>
                  <div className="stat">
                    <span>Performance:</span>
                    <span className={emp.performancePercentage >= 0 ? 'positive' : 'negative'}>
                      {emp.performancePercentage.toFixed(1)}%
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="expense-configuration">
      <div className="config-header">
        <h2>⚙️ Current Month Analysis</h2>
        <p>Configure expenses and analyze current month performance</p>
      </div>

      <div className="config-inputs">
        <div className="input-group">
          <label>Last EB Bill Date:</label>
          <input
            type="date"
            value={lastEbDate}
            onChange={(e) => setLastEbDate(e.target.value)}
            className="config-input"
          />
        </div>

        <div className="input-group">
          <label>Expected EB Bill Amount (₹):</label>
          <input
            type="number"
            value={ebAmount}
            onChange={(e) => setEbAmount(e.target.value)}
            placeholder="Enter expected EB bill"
            className="config-input"
          />
        </div>

        <div className="input-group">
          <label>Monthly Rent (₹):</label>
          <input
            type="number"
            value={monthlyRent}
            onChange={(e) => setMonthlyRent(e.target.value)}
            placeholder="Enter monthly rent"
            className="config-input"
          />
        </div>

        <button 
          onClick={calculateCurrentProfit}
          disabled={loading || !ebAmount || !monthlyRent}
          className="calculate-btn"
        >
          {loading ? 'Calculating...' : 'Analyze Current Month'}
        </button>
      </div>

      {loading && (
        <div className="loading-indicator">
          <div className="spinner"></div>
          <p>Analyzing current month data...</p>
        </div>
      )}

      {currentData && !loading && (
        <div className="results-section">
          {renderProfitChart()}
          {renderTopPerformers()}
        </div>
      )}

      {(!ebAmount || !monthlyRent) && !loading && (
        <div className="input-required-message">
          <p>Please enter both EB bill amount and monthly rent to analyze current month performance.</p>
        </div>
      )}
    </div>
  );
}

export default ExpenseConfiguration;