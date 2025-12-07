import React, { useState, useEffect } from 'react';
import { format, parseISO, startOfMonth, endOfMonth, eachDayOfInterval, differenceInDays } from 'date-fns';
import CustomDropdown from '../CustomDropdown';
import './ProfitLossAnalysis.css';

const ProfitLossAnalysis = () => {
  const [timeRange, setTimeRange] = useState('cycle');
  const [selectedCycle, setSelectedCycle] = useState('');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [profitData, setProfitData] = useState(null);
  const [cycles, setCycles] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    detectEBCycles();
  }, []);

  useEffect(() => {
    if (timeRange === 'cycle' && cycles.length > 0 && !selectedCycle) {
      setSelectedCycle(cycles[0]?.id);
    }
  }, [timeRange, cycles]);

  const detectEBCycles = () => {
    const savedExpenses = localStorage.getItem('expenseHistory');
    if (!savedExpenses) return;

    const expenses = JSON.parse(savedExpenses);
    const monthlyExpenses = expenses.filter(exp => exp.type === 'monthly');

    // Find EB bill entries
    const ebEntries = monthlyExpenses.filter(exp =>
      exp.items?.some(item =>
        item.name?.toLowerCase().includes('eb') ||
        item.name?.toLowerCase().includes('eb-bill') ||
        item.name?.toLowerCase().includes('electricity')
      )
    );

    // Group EB entries into cycles (pairs)
    const detectedCycles = [];
    for (let i = 0; i < ebEntries.length - 1; i += 2) {
      const startEntry = ebEntries[i];
      const endEntry = ebEntries[i + 1];

      const cycle = {
        id: `cycle-${i}`,
        startDate: startEntry.date || startEntry.month,
        endDate: endEntry.date || endEntry.month,
        startEB: startEntry,
        endEB: endEntry,
        name: `Cycle ${detectedCycles.length + 1}`
      };
      detectedCycles.push(cycle);
    }

    setCycles(detectedCycles);
  };

  const calculateProfitLoss = () => {
    setLoading(true);

    setTimeout(() => {
      try {
        // Load all data
        const savedInvoices = localStorage.getItem('maanWaterServiceInvoices');
        const savedSalaries = localStorage.getItem('maanWaterServiceSalaries');
        const savedExpenses = localStorage.getItem('expenseHistory');

        const invoices = savedInvoices ? JSON.parse(savedInvoices) : [];
        const salaries = savedSalaries ? JSON.parse(savedSalaries) : {};
        const expenses = savedExpenses ? JSON.parse(savedExpenses) : [];

        let startDate, endDate;

        // Determine date range based on selection
        if (timeRange === 'cycle' && selectedCycle) {
          const cycle = cycles.find(c => c.id === selectedCycle);
          startDate = new Date(cycle.startDate);
          endDate = new Date(cycle.endDate);
        } else if (timeRange === 'custom' && customStartDate && customEndDate) {
          startDate = new Date(customStartDate);
          endDate = new Date(customEndDate);
        } else {
          // Default to last 30 days
          endDate = new Date();
          startDate = new Date();
          startDate.setDate(endDate.getDate() - 30);
        }

        // Filter data for selected period
        const filteredInvoices = invoices.filter(inv => {
          const invDate = new Date(inv.date);
          return invDate >= startDate && invDate <= endDate;
        });

        const filteredExpenses = expenses.filter(exp => {
          const expDate = new Date(exp.timestamp || exp.date);
          return expDate >= startDate && expDate <= endDate;
        });

        // Calculate totals
        const totalRevenue = filteredInvoices.reduce((sum, inv) => sum + inv.total, 0);

        const totalSalaries = Object.entries(salaries).reduce((sum, [date, daySalaries]) => {
          const salaryDate = new Date(date);
          if (salaryDate >= startDate && salaryDate <= endDate) {
            const dayTotal = Object.values(daySalaries).reduce((daySum, salary) => daySum + (salary || 0), 0);
            return sum + dayTotal;
          }
          return sum;
        }, 0);

        const totalExpenses = filteredExpenses.reduce((sum, exp) => {
          const amount = exp.totalAmount || exp.amount || exp.total || 0;
          return sum + amount;
        }, 0);

        const netProfit = totalRevenue - totalSalaries - totalExpenses;
        const investment = totalExpenses + totalSalaries;
        const roi = investment > 0 ? (netProfit / investment) * 100 : 0;

        // Calculate daily breakdown
        const daysInRange = eachDayOfInterval({ start: startDate, end: endDate });
        const dailyData = daysInRange.map(day => {
          const dayStr = format(day, 'yyyy-MM-dd');

          const dayRevenue = filteredInvoices
            .filter(inv => format(new Date(inv.date), 'yyyy-MM-dd') === dayStr)
            .reduce((sum, inv) => sum + inv.total, 0);

          const daySalaries = salaries[dayStr] ?
            Object.values(salaries[dayStr]).reduce((sum, salary) => sum + (salary || 0), 0) : 0;

          const dayExpenses = filteredExpenses
            .filter(exp => format(new Date(exp.timestamp || exp.date), 'yyyy-MM-dd') === dayStr)
            .reduce((sum, exp) => {
              const amount = exp.totalAmount || exp.amount || exp.total || 0;
              return sum + amount;
            }, 0);

          const dayProfit = dayRevenue - daySalaries - dayExpenses;

          return {
            date: dayStr,
            revenue: dayRevenue,
            salaries: daySalaries,
            expenses: dayExpenses,
            profit: dayProfit
          };
        });

        setProfitData({
          totalRevenue,
          totalSalaries,
          totalExpenses,
          netProfit,
          roi,
          investment,
          dailyData,
          invoiceCount: filteredInvoices.length,
          expenseCount: filteredExpenses.length,
          period: { startDate, endDate }
        });
      } catch (error) {
        console.error('Error calculating profit/loss:', error);
      } finally {
        setLoading(false);
      }
    }, 500);
  };

  const renderROIChart = () => {
    if (!profitData) return null;

    const roiPercentage = Math.min(Math.max(profitData.roi, -100), 100);
    const isPositive = roiPercentage >= 0;

    return (
      <div className="roi-chart">
        <h4>Return on Investment (ROI)</h4>
        <div className="roi-gauge">
          <div className="gauge-background">
            <div
              className={`gauge-fill ${isPositive ? 'positive' : 'negative'}`}
              style={{ width: `${Math.abs(roiPercentage)}%` }}
            ></div>
          </div>
          <div className="roi-value">
            {profitData.roi.toFixed(1)}%
          </div>
        </div>
        <div className="roi-breakdown">
          <div className="roi-item">
            <span>Investment:</span>
            <span>₹{profitData.investment.toFixed(2)}</span>
          </div>
          <div className="roi-item">
            <span>Net Profit:</span>
            <span className={isPositive ? 'positive' : 'negative'}>
              ₹{Math.abs(profitData.netProfit).toFixed(2)}
            </span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="profit-loss-analysis">
      <div className="analysis-controls">
        <div className="control-group">
          <label>Time Range:</label>
          <CustomDropdown
            options={[
              { label: 'EB Cycle', value: 'cycle' },
              { label: 'Custom Range', value: 'custom' },
              { label: 'Last 30 Days', value: 'last30' },
              { label: 'Last 90 Days', value: 'last90' }
            ]}
            value={timeRange}
            onChange={(value) => setTimeRange(value)}
            className="control-select-dropdown"
          />
        </div>

        {timeRange === 'cycle' && (
          <div className="control-group">
            <label>Select Cycle:</label>
            <CustomDropdown
              options={cycles.map(cycle => ({
                label: `${cycle.name} (${format(new Date(cycle.startDate), 'MMM dd')} - ${format(new Date(cycle.endDate), 'MMM dd')})`,
                value: cycle.id
              }))}
              value={selectedCycle}
              onChange={(value) => setSelectedCycle(value)}
              className="control-select-dropdown"
              disabled={cycles.length === 0}
            />
          </div>
        )}

        {timeRange === 'custom' && (
          <>
            <div className="control-group">
              <label>Start Date:</label>
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="control-select"
              />
            </div>
            <div className="control-group">
              <label>End Date:</label>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="control-select"
              />
            </div>
          </>
        )}

        <button
          onClick={calculateProfitLoss}
          disabled={loading}
          className="calculate-btn"
        >
          {loading ? 'Calculating...' : 'Calculate Profit/Loss'}
        </button>
      </div>

      {loading && (
        <div className="loading-indicator">
          <div className="spinner"></div>
          <p>Analyzing business data...</p>
        </div>
      )}

      {profitData && !loading && (
        <>
          <div className="profit-summary-cards">
            <div className="summary-card revenue-card">
              <div className="card-icon">💰</div>
              <div className="card-content">
                <h3>Total Revenue</h3>
                <div className="card-value">₹{profitData.totalRevenue.toFixed(2)}</div>
                <div className="card-subtext">{profitData.invoiceCount} invoices</div>
              </div>
            </div>

            <div className="summary-card cost-card">
              <div className="card-icon">💸</div>
              <div className="card-content">
                <h3>Total Costs</h3>
                <div className="card-value">₹{(profitData.totalSalaries + profitData.totalExpenses).toFixed(2)}</div>
                <div className="card-subtext">
                  Salaries: ₹{profitData.totalSalaries.toFixed(2)}<br />
                  Expenses: ₹{profitData.totalExpenses.toFixed(2)}
                </div>
              </div>
            </div>

            <div className={`summary-card ${profitData.netProfit >= 0 ? 'profit-card' : 'loss-card'}`}>
              <div className="card-icon">{profitData.netProfit >= 0 ? '📈' : '📉'}</div>
              <div className="card-content">
                <h3>Net Profit</h3>
                <div className="card-value">₹{Math.abs(profitData.netProfit).toFixed(2)}</div>
                <div className="card-subtext">
                  {profitData.netProfit >= 0 ? 'Profit' : 'Loss'}
                </div>
              </div>
            </div>
          </div>

          {renderROIChart()}

          <div className="daily-performance">
            <h3>Daily Performance</h3>
            <div className="daily-chart-container">
              <div className="daily-chart">
                {profitData.dailyData.map((day, index) => {
                  const maxRevenue = Math.max(...profitData.dailyData.map(d => d.revenue));
                  const maxProfit = Math.max(...profitData.dailyData.map(d => Math.abs(d.profit)));
                  const maxValue = Math.max(maxRevenue, maxProfit);

                  const revenueHeight = maxValue > 0 ? (day.revenue / maxValue) * 150 : 0;
                  const profitHeight = maxValue > 0 ? (Math.abs(day.profit) / maxValue) * 150 : 0;

                  return (
                    <div key={day.date} className="day-bar-group">
                      <div className="day-bars">
                        <div
                          className="revenue-bar"
                          style={{ height: `${revenueHeight}px` }}
                          title={`Revenue: ₹${day.revenue.toFixed(2)}`}
                        ></div>
                        <div
                          className={`profit-bar ${day.profit >= 0 ? 'positive' : 'negative'}`}
                          style={{ height: `${profitHeight}px` }}
                          title={`${day.profit >= 0 ? 'Profit' : 'Loss'}: ₹${Math.abs(day.profit).toFixed(2)}`}
                        ></div>
                      </div>
                      <div className="day-label">
                        {format(new Date(day.date), 'dd')}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="chart-legend">
              <div className="legend-item">
                <div className="legend-color revenue"></div>
                <span>Revenue</span>
              </div>
              <div className="legend-item">
                <div className="legend-color profit"></div>
                <span>Profit</span>
              </div>
              <div className="legend-item">
                <div className="legend-color loss"></div>
                <span>Loss</span>
              </div>
            </div>
          </div>
        </>
      )}

      {cycles.length === 0 && timeRange === 'cycle' && (
        <div className="no-cycles-message">
          <h3>No EB Cycles Detected</h3>
          <p>Add monthly expense records with "EB" in the name to detect cycles automatically.</p>
        </div>
      )}
    </div>
  );
};

export default ProfitLossAnalysis;