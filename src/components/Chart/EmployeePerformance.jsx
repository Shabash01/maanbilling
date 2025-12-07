import React, { useState, useEffect } from 'react';
import { format, parseISO, startOfMonth, endOfMonth, eachMonthOfInterval, subYears } from 'date-fns';
import { getAllEmployees, getEmployeeById } from '../../config/employees';
import EmployeeImage from '../EmployeeImage';
import CustomDropdown from '../CustomDropdown';
import './EmployeePerformance.css';

function EmployeePerformance() {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [performanceData, setPerformanceData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState('all');
  const [allEmployees, setAllEmployees] = useState([]);

  useEffect(() => {
    // Set default date range to current month
    const currentDate = new Date();
    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(currentDate);

    if (!startDate) setStartDate(format(monthStart, 'yyyy-MM-dd'));
    if (!endDate) setEndDate(format(monthEnd, 'yyyy-MM-dd'));

    // Load all employees for profile pictures
    loadAllEmployees();
  }, []);

  const loadAllEmployees = () => {
    try {
      // First try to get from localStorage (EmployeeProfileManager data)
      const savedEmployees = localStorage.getItem('maanWaterServiceEmployees');
      if (savedEmployees) {
        const employeesData = JSON.parse(savedEmployees);
        if (Array.isArray(employeesData) && employeesData.length > 0) {
          setAllEmployees(employeesData);
          return;
        }
      }

      // Fallback to config employees
      const configEmployees = getAllEmployees();
      setAllEmployees(configEmployees);
    } catch (error) {
      console.error('Error loading employees:', error);
      // Final fallback
      setAllEmployees(getAllEmployees());
    }
  };

  const calculatePerformance = () => {
    setLoading(true);

    setTimeout(() => {
      try {
        const savedInvoices = localStorage.getItem('maanWaterServiceInvoices');
        const savedSalaries = localStorage.getItem('maanWaterServiceSalaries');

        const invoices = savedInvoices ? JSON.parse(savedInvoices) : [];
        const salaries = savedSalaries ? JSON.parse(savedSalaries) : {};

        const start = new Date(startDate);
        const end = new Date(endDate);

        // Filter invoices for selected period
        const periodInvoices = invoices.filter(inv => {
          const invDate = new Date(inv.date);
          return invDate >= start && invDate <= end;
        });

        // Calculate employee performance
        const employeePerformance = calculateEmployeePerformance(periodInvoices, salaries, start, end);

        setPerformanceData(employeePerformance);
      } catch (error) {
        console.error('Error calculating performance:', error);
      } finally {
        setLoading(false);
      }
    }, 500);
  };

  const calculateEmployeePerformance = (invoices, salaries, startDate, endDate) => {
    const employeeMap = {};

    // Initialize all current employees with their complete data
    allEmployees.forEach(emp => {
      employeeMap[emp.id] = {
        id: emp.id,
        name: emp.name,
        code: emp.code,
        profilePic: emp.profilePic || '', // Ensure profilePic is included
        phone: emp.phone || '',
        email: emp.email || '',
        totalRevenue: 0,
        salary: 0,
        serviceCount: 0,
        tips: 0
      };
    });

    // Process each invoice to calculate employee contributions
    invoices.forEach(invoice => {
      const totalRevenue = invoice.total;
      let employeesInInvoice = [];

      // Get employees who worked on this invoice
      if (invoice.employees && Array.isArray(invoice.employees)) {
        employeesInInvoice = invoice.employees;
      } else if (invoice.employee) {
        employeesInInvoice = [invoice.employee];
      }

      // Split revenue equally among employees
      const revenuePerEmployee = employeesInInvoice.length > 0 ? totalRevenue / employeesInInvoice.length : 0;

      employeesInInvoice.forEach(emp => {
        const employeeId = emp.id || emp;

        if (!employeeMap[employeeId]) {
          // Try to find employee data from allEmployees
          const foundEmployee = allEmployees.find(e => e.id === employeeId);
          employeeMap[employeeId] = {
            id: employeeId,
            name: foundEmployee?.name || emp.name || 'Unknown Employee',
            code: foundEmployee?.code || 'N/A',
            profilePic: foundEmployee?.profilePic || '',
            totalRevenue: 0,
            salary: 0,
            serviceCount: 0,
            tips: 0
          };
        }

        employeeMap[employeeId].totalRevenue += revenuePerEmployee;
        employeeMap[employeeId].serviceCount += 1;

        // Add tips if available
        if (emp.tips) {
          employeeMap[employeeId].tips += emp.tips;
        } else if (invoice.tips && employeesInInvoice.length === 1) {
          employeeMap[employeeId].tips += invoice.tips;
        } else if (invoice.tips && employeesInInvoice.length > 1) {
          // Split tips equally among employees
          employeeMap[employeeId].tips += invoice.tips / employeesInInvoice.length;
        }
      });
    });

    // Add salaries for the period
    Object.entries(salaries).forEach(([date, daySalaries]) => {
      const salaryDate = new Date(date);
      if (salaryDate >= startDate && salaryDate <= endDate) {
        Object.entries(daySalaries).forEach(([empId, salary]) => {
          if (employeeMap[empId]) {
            employeeMap[empId].salary += salary || 0;
          } else {
            // Create entry for employee with salary but no services
            const foundEmployee = allEmployees.find(e => e.id === empId);
            if (foundEmployee) {
              employeeMap[empId] = {
                ...foundEmployee,
                totalRevenue: 0,
                salary: salary || 0,
                serviceCount: 0,
                tips: 0
              };
            }
          }
        });
      }
    });

    // Calculate net contribution and performance metrics
    const employees = Object.values(employeeMap)
      .filter(emp => emp.serviceCount > 0 || emp.salary > 0) // Show employees with services OR salary
      .map(emp => {
        const netContribution = emp.totalRevenue - emp.salary;
        const totalEarnings = emp.salary + emp.tips;
        const performancePercentage = emp.totalRevenue > 0 ? (netContribution / emp.totalRevenue) * 100 : 0;
        const efficiency = emp.totalRevenue > 0 ? (netContribution / emp.totalRevenue) * 100 : 0;

        return {
          ...emp,
          netContribution,
          totalEarnings,
          performancePercentage,
          efficiency
        };
      });

    // Sort by net contribution (performance)
    return employees.sort((a, b) => b.netContribution - a.netContribution);
  };

  const getRankBadge = (index) => {
    if (index === 0) return { emoji: '🥇', class: 'gold' };
    if (index === 1) return { emoji: '🥈', class: 'silver' };
    if (index === 2) return { emoji: '🥉', class: 'bronze' };
    return { emoji: `${index + 1}`, class: 'normal' };
  };

  // Get employee data by ID
  const getEmployeeById = (employeeId) => {
    return allEmployees.find(emp => emp.id === employeeId);
  };

  // Get top performer
  const getTopPerformer = () => {
    if (performanceData.length === 0) return null;

    const topPerformer = performanceData[0];
    const fullEmployeeData = getEmployeeById(topPerformer.id) || topPerformer;

    return {
      ...topPerformer,
      name: fullEmployeeData.name || topPerformer.name,
      profilePic: fullEmployeeData.profilePic || topPerformer.profilePic,
      code: fullEmployeeData.code || topPerformer.code
    };
  };

  // Get most efficient employee
  const getMostEfficient = () => {
    if (performanceData.length === 0) return null;

    const mostEfficient = [...performanceData].sort((a, b) => b.efficiency - a.efficiency)[0];
    const fullEmployeeData = getEmployeeById(mostEfficient.id) || mostEfficient;

    return {
      ...mostEfficient,
      name: fullEmployeeData.name || mostEfficient.name,
      profilePic: fullEmployeeData.profilePic || mostEfficient.profilePic,
      code: fullEmployeeData.code || mostEfficient.code
    };
  };

  // Get employee with highest services
  const getHighestServices = () => {
    if (performanceData.length === 0) return null;

    const highestServices = [...performanceData].sort((a, b) => b.serviceCount - a.serviceCount)[0];
    const fullEmployeeData = getEmployeeById(highestServices.id) || highestServices;

    return {
      ...highestServices,
      name: fullEmployeeData.name || highestServices.name,
      profilePic: fullEmployeeData.profilePic || highestServices.profilePic,
      code: fullEmployeeData.code || highestServices.code
    };
  };

  const filteredPerformanceData = selectedEmployee === 'all'
    ? performanceData
    : performanceData.filter(emp => emp.id === selectedEmployee);

  return (
    <div className="employee-performance">
      <div className="performance-header">
        <h2>👥 Employee Performance</h2>
        <p>Track employee contributions and performance metrics</p>
      </div>

      <div className="performance-controls">
        <div className="control-group">
          <label>Start Date:</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="control-input"
          />
        </div>

        <div className="control-group">
          <label>End Date:</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="control-input"
          />
        </div>

        <div className="control-group">
          <label>Filter Employee:</label>
          <CustomDropdown
            options={[
              { label: 'All Employees', value: 'all' },
              ...performanceData.map(emp => ({
                label: `${emp.name} (${emp.code})`,
                value: emp.id
              }))
            ]}
            value={selectedEmployee}
            onChange={(value) => setSelectedEmployee(value)}
            className="control-input-dropdown"
          />
        </div>

        <button
          onClick={calculatePerformance}
          disabled={loading || !startDate || !endDate}
          className="calculate-btn"
        >
          {loading ? 'Calculating...' : 'Calculate Performance'}
        </button>
      </div>

      {loading && (
        <div className="loading-indicator">
          <div className="spinner"></div>
          <p>Analyzing employee performance...</p>
        </div>
      )}

      {performanceData.length > 0 && !loading && (
        <div className="performance-results">
          <div className="performance-stats">
            <div className="stat-card">
              <div className="stat-value">{performanceData.length}</div>
              <div className="stat-label">Active Employees</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">
                ₹{performanceData.reduce((sum, emp) => sum + emp.totalRevenue, 0).toFixed(0)}
              </div>
              <div className="stat-label">Total Revenue</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">
                {performanceData.reduce((sum, emp) => sum + emp.serviceCount, 0)}
              </div>
              <div className="stat-label">Total Services</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">
                ₹{performanceData.reduce((sum, emp) => sum + emp.netContribution, 0).toFixed(0)}
              </div>
              <div className="stat-label">Net Contribution</div>
            </div>
          </div>

          <div className="performance-table-container">
            <table className="performance-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Employee</th>
                  <th>Services</th>
                  <th>Revenue</th>
                  <th>Salary</th>
                  <th>Tips</th>
                  <th>Net Contribution</th>
                  <th>Efficiency</th>
                </tr>
              </thead>
              <tbody>
                {filteredPerformanceData.map((emp, index) => {
                  const rank = getRankBadge(index);
                  const fullEmployeeData = getEmployeeById(emp.id) || emp;
                  return (
                    <tr key={emp.id} className={`performance-row rank-${rank.class}`}>
                      <td className="rank-cell">
                        <span className={`rank-badge ${rank.class}`}>
                          {rank.emoji}
                        </span>
                      </td>
                      <td className="employee-cell">
                        <div className="employee-info">
                          <EmployeeImage
                            basePath={fullEmployeeData.profilePic}
                            alt={fullEmployeeData.name}
                            className="employee-profile-pic"
                            placeholderClassName="employee-avatar-placeholder"
                            placeholderText={fullEmployeeData.name?.charAt(0) || '?'}
                          />
                          <div className="employee-details">
                            <div className="employee-name">{fullEmployeeData.name}</div>
                          </div>
                          <div className='employee_details'>
                            <div className="employee-code">{fullEmployeeData.code}</div>
                          </div>
                        </div>
                      </td>
                      <td className="service-count">{emp.serviceCount}</td>
                      <td className="revenue-value">₹{emp.totalRevenue.toFixed(2)}</td>
                      <td className="salary-value">₹{emp.salary.toFixed(2)}</td>
                      <td className="tips-value">₹{emp.tips.toFixed(2)}</td>
                      <td className={`net-value ${emp.netContribution >= 0 ? 'positive' : 'negative'}`}>
                        ₹{Math.abs(emp.netContribution).toFixed(2)}
                      </td>
                      <td className={`efficiency-value ${emp.efficiency >= 0 ? 'positive' : 'negative'}`}>
                        {emp.efficiency.toFixed(1)}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {filteredPerformanceData.length > 0 && (
            <div className="performance-insights">
              <h3>📊 Performance Insights</h3>
              <div className="insights-grid">
                <div className="insight-card">
                  <h4>🏆 Top Performer</h4>
                  {getTopPerformer() && (
                    <div className="insight-employee">
                      <EmployeeImage
                        basePath={getTopPerformer().profilePic}
                        alt={getTopPerformer().name}
                        className="insight-profile-pic"
                        placeholderClassName="insight-avatar-placeholder"
                        placeholderText={getTopPerformer().name?.charAt(0) || '?'}
                      />
                      <div className="insight-employee-details">
                        <div className="insight-value">{getTopPerformer().name}</div>
                        <div className="insight-code">{getTopPerformer().code}</div>
                        <div className="insight-subtext">
                          Revenue: ₹{getTopPerformer().totalRevenue.toFixed(2)}
                        </div>
                        <div className="insight-subtext">
                          Net: ₹{getTopPerformer().netContribution.toFixed(2)}
                        </div>
                        <div className="insight-subtext">
                          Services: {getTopPerformer().serviceCount}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="insight-card">
                  <h4>⚡ Most Efficient</h4>
                  {getMostEfficient() && (
                    <div className="insight-employee">
                      <EmployeeImage
                        basePath={getMostEfficient().profilePic}
                        alt={getMostEfficient().name}
                        className="insight-profile-pic"
                        placeholderClassName="insight-avatar-placeholder"
                        placeholderText={getMostEfficient().name?.charAt(0) || '?'}
                      />
                      <div className="insight-employee-details">
                        <div className="insight-value">{getMostEfficient().name}</div>
                        <div className="insight-code">{getMostEfficient().code}</div>
                        <div className="insight-subtext">
                          Efficiency: {getMostEfficient().efficiency.toFixed(1)}%
                        </div>
                        <div className="insight-subtext">
                          Services: {getMostEfficient().serviceCount}
                        </div>
                        <div className="insight-subtext">
                          Revenue: ₹{getMostEfficient().totalRevenue.toFixed(2)}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="insight-card">
                  <h4>🚀 Highest Services</h4>
                  {getHighestServices() && (
                    <div className="insight-employee">
                      <EmployeeImage
                        basePath={getHighestServices().profilePic}
                        alt={getHighestServices().name}
                        className="insight-profile-pic"
                        placeholderClassName="insight-avatar-placeholder"
                        placeholderText={getHighestServices().name?.charAt(0) || '?'}
                      />
                      <div className="insight-employee-details">
                        <div className="insight-value">{getHighestServices().name}</div>
                        <div className="insight-code">{getHighestServices().code}</div>
                        <div className="insight-subtext">
                          {getHighestServices().serviceCount} services
                        </div>
                        <div className="insight-subtext">
                          Revenue: ₹{getHighestServices().totalRevenue.toFixed(2)}
                        </div>
                        <div className="insight-subtext">
                          Net: ₹{getHighestServices().netContribution.toFixed(2)}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {performanceData.length === 0 && !loading && startDate && endDate && (
        <div className="no-data-message">
          <div className="empty-icon">📊</div>
          <h3>No Performance Data</h3>
          <p>No employee performance data found for the selected period.</p>
          <p>Employees will appear here once they complete services during this time.</p>
        </div>
      )}
    </div>
  );
}

export default EmployeePerformance;