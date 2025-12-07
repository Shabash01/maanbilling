import React, { useState, useEffect } from 'react';
import { getAllEmployees } from '../config/employees';
import { format, isToday, parseISO } from 'date-fns';
import EmployeeImage from './EmployeeImage';
import EmployeeProfileManager from './EmployeeProfileManager';
import CustomDropdown from './CustomDropdown';
import './EmployeeManagement.css';

function EmployeeManagement({ employees, onEmployeesUpdate }) {
  const [activePage, setActivePage] = useState(() => {
    return localStorage.getItem('employeeActivePage') || 'today';
  });
  const [invoices, setInvoices] = useState([]);
  const [dailySalaries, setDailySalaries] = useState({});
  const [todaySalaries, setTodaySalaries] = useState({});
  const [selectedEmployeeFilter, setSelectedEmployeeFilter] = useState('all');
  const [focusedInput, setFocusedInput] = useState(null);

  // Save active page to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('employeeActivePage', activePage);
    
    const employeeState = {
      activePage,
      selectedEmployeeFilter,
      lastSaved: new Date().toISOString()
    };
    localStorage.setItem('employeePageState', JSON.stringify(employeeState));
  }, [activePage, selectedEmployeeFilter]);

  // Load detailed state from localStorage on component mount
  useEffect(() => {
    const savedEmployeeState = localStorage.getItem('employeePageState');
    if (savedEmployeeState) {
      try {
        const employeeState = JSON.parse(savedEmployeeState);
        if (employeeState.activePage) {
          setActivePage(employeeState.activePage);
        }
        if (employeeState.selectedEmployeeFilter) {
          setSelectedEmployeeFilter(employeeState.selectedEmployeeFilter);
        }
      } catch (error) {
        console.error('Error loading employee state:', error);
      }
    }
  }, []);

  const handleArrowKeyPress = (e) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
    }
  };

  // Enhanced number input handler with better validation
  const handleNumberInput = (employeeId) => (e) => {
    const value = e.target.value;
    
    // Allow empty input, numbers, and decimal points
    if (value === '' || /^-?\d*\.?\d*$/.test(value)) {
      handleSalaryChange(employeeId, value);
    }
  };

  // Handle focus to clear the initial zero
  const handleInputFocus = (employeeId) => (e) => {
    setFocusedInput(employeeId);
    const currentValue = todaySalaries[employeeId];
    
    // If the current value is 0, clear the input for fresh typing
    if (currentValue === 0 || currentValue === '0') {
      handleSalaryChange(employeeId, '');
    }
  };

  // Handle blur to format the value properly
  const handleInputBlur = (employeeId) => (e) => {
    setFocusedInput(null);
    const value = e.target.value;
    
    // If empty, set to 0, otherwise parse the value
    if (value === '' || value === '-') {
      handleSalaryChange(employeeId, 0);
    } else {
      // Ensure we have a valid number
      const numValue = parseFloat(value) || 0;
      handleSalaryChange(employeeId, numValue);
    }
  };

  const loadData = () => {
    // Load invoices from localStorage
    const savedInvoices = localStorage.getItem('maanWaterServiceInvoices');
    if (savedInvoices) {
      setInvoices(JSON.parse(savedInvoices));
    }

    // Load daily salaries from localStorage
    const savedSalaries = localStorage.getItem('maanWaterServiceSalaries');
    if (savedSalaries) {
      const parsedSalaries = JSON.parse(savedSalaries);
      setDailySalaries(parsedSalaries);
      
      // Load today's salaries from both sources
      const today = format(new Date(), 'yyyy-MM-dd');
      
      // First try to get from today's specific storage
      const savedTodaySalaries = localStorage.getItem(`maanWaterServiceSalaries_${today}`);
      if (savedTodaySalaries) {
        setTodaySalaries(JSON.parse(savedTodaySalaries));
      } else {
        // Fallback to main salaries storage for today
        const todayFromMain = parsedSalaries[today] || {};
        setTodaySalaries(todayFromMain);
        
        // Also save to today's specific storage for consistency
        localStorage.setItem(`maanWaterServiceSalaries_${today}`, JSON.stringify(todayFromMain));
      }
    } else {
      // Initialize if no salaries exist
      const today = format(new Date(), 'yyyy-MM-dd');
      localStorage.setItem('maanWaterServiceSalaries', JSON.stringify({}));
      localStorage.setItem(`maanWaterServiceSalaries_${today}`, JSON.stringify({}));
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    // Reload data when switching pages to get latest invoices
    if (activePage !== 'profiles') {
      loadData();
    }
  }, [activePage]);

  // Auto-save when component unmounts or refreshes
  useEffect(() => {
    // Auto-save function
    const autoSave = () => {
      const today = format(new Date(), 'yyyy-MM-dd');
      if (Object.keys(todaySalaries).length > 0) {
        localStorage.setItem(`maanWaterServiceSalaries_${today}`, JSON.stringify(todaySalaries));
        
        // Also update main salaries
        const newDailySalaries = {
          ...dailySalaries,
          [today]: todaySalaries
        };
        localStorage.setItem('maanWaterServiceSalaries', JSON.stringify(newDailySalaries));
      }
    };

    // Auto-save when component unmounts
    return () => {
      autoSave();
    };
  }, [todaySalaries, dailySalaries]);

  const handleSalaryChange = (employeeId, value) => {
    const today = format(new Date(), 'yyyy-MM-dd');
    
    // Update today's salaries
    const newTodaySalaries = {
      ...todaySalaries,
      [employeeId]: value
    };
    setTodaySalaries(newTodaySalaries);
    
    // Save today's salaries to localStorage with today's date
    localStorage.setItem(`maanWaterServiceSalaries_${today}`, JSON.stringify(newTodaySalaries));

    // Update daily salaries with parsed value
    const parsedValue = typeof value === 'string' ? parseFloat(value) || 0 : value;
    const newDailySalaries = {
      ...dailySalaries,
      [today]: {
        ...(dailySalaries[today] || {}),
        [employeeId]: parsedValue
      }
    };
    setDailySalaries(newDailySalaries);
    
    // Save to main salaries storage
    localStorage.setItem('maanWaterServiceSalaries', JSON.stringify(newDailySalaries));
  };

  const calculateEmployeeEarnings = (employeeId) => {
    // Get invoices where this employee worked (support both old single employee and new multiple employees format)
    const employeeInvoices = invoices.filter(inv => {
      if (inv.employees) {
        // New format: multiple employees
        return inv.employees.some(emp => emp.id === employeeId);
      } else if (inv.employee) {
        // Old format: single employee
        return inv.employee.id === employeeId;
      }
      return false;
    });
    
    // Calculate tips from invoices (split tips for this employee)
    const totalTips = employeeInvoices.reduce((sum, inv) => {
      if (inv.employees) {
        // New format: find this employee's split tips
        const emp = inv.employees.find(e => e.id === employeeId);
        return sum + (emp?.tips || 0);
      } else if (inv.employee && inv.employee.id === employeeId) {
        // Old format: full tips for single employee
        return sum + (inv.tips || 0);
      }
      return sum;
    }, 0);

    // Calculate total salary from daily salaries
    const totalSalary = Object.values(dailySalaries).reduce((sum, daySalaries) => {
      return sum + (daySalaries[employeeId] || 0);
    }, 0);

    return {
      totalTips,
      totalSalary,
      totalEarnings: totalTips + totalSalary,
      invoiceCount: employeeInvoices.length
    };
  };

  const getEmployeeHistory = (employeeId) => {
    // Get invoices where this employee worked (support both old single employee and new multiple employees format)
    const employeeInvoices = invoices
      .filter(inv => {
        if (inv.employees) {
          return inv.employees.some(emp => emp.id === employeeId);
        } else if (inv.employee) {
          return inv.employee.id === employeeId;
        }
        return false;
      })
      .sort((a, b) => new Date(b.date) - new Date(a.date));

    const history = employeeInvoices.map(inv => {
      const date = format(parseISO(inv.date), 'yyyy-MM-dd');
      const daySalary = dailySalaries[date]?.[employeeId] || 0;
      
      // Get tips for this employee (split tips in new format, full tips in old format)
      let employeeTips = 0;
      if (inv.employees) {
        const emp = inv.employees.find(e => e.id === employeeId);
        employeeTips = emp?.tips || 0;
      } else if (inv.employee && inv.employee.id === employeeId) {
        employeeTips = inv.tips || 0;
      }
      
      return {
        date,
        invoice: inv,
        salary: daySalary,
        tips: employeeTips,
        total: daySalary + employeeTips
      };
    });

    // Group by date
    const groupedByDate = {};
    history.forEach(item => {
      if (!groupedByDate[item.date]) {
        groupedByDate[item.date] = {
          date: item.date,
          salary: item.salary,
          tips: 0,
          invoices: []
        };
      }
      groupedByDate[item.date].tips += item.tips;
      groupedByDate[item.date].invoices.push(item.invoice);
    });

    return Object.values(groupedByDate).map(day => ({
      ...day,
      total: day.salary + day.tips
    })).sort((a, b) => new Date(b.date) - new Date(a.date));
  };

  // Get all unique employee IDs from invoices (including deleted employees)
  const getEmployeeIdsFromInvoices = () => {
    const employeeIds = new Set();
    
    invoices.forEach(inv => {
      if (inv.employees) {
        // New format: multiple employees
        inv.employees.forEach(emp => employeeIds.add(emp.id));
      } else if (inv.employee) {
        // Old format: single employee
        employeeIds.add(inv.employee.id);
      }
    });
    
    return Array.from(employeeIds);
  };

  // Combine current employees with employees from invoices (deleted employees)
  const allEmployeeIds = getEmployeeIdsFromInvoices();
  const employeeMap = {};
  
  // Add current employees to the map
  employees.forEach(emp => {
    employeeMap[emp.id] = emp;
  });
  
  // Add deleted employees (from invoices) with their info from invoices
  allEmployeeIds.forEach(empId => {
    if (!employeeMap[empId]) {
      // Find employee info from invoices
      let empInfo = { id: empId, name: `Deleted Employee (${empId})`, code: 'N/A' };
      
      for (const inv of invoices) {
        if (inv.employees) {
          const found = inv.employees.find(e => e.id === empId);
          if (found) {
            empInfo = { id: empId, name: found.name, code: 'N/A', profilePic: '' };
            break;
          }
        } else if (inv.employee && inv.employee.id === empId) {
          empInfo = { id: empId, name: inv.employee.name, code: 'N/A', profilePic: '' };
          break;
        }
      }
      
      employeeMap[empId] = empInfo;
    }
  });
  
  const historyDisplayEmployees = Object.values(employeeMap);

  // Use provided employees or fall back to default
  const currentEmployees = employees && employees.length > 0 ? employees : getAllEmployees();

  // Create dropdown options for employee filter
  const employeeFilterOptions = [
    { value: 'all', label: 'All Employees' },
    ...historyDisplayEmployees.map(emp => ({
      value: emp.id,
      label: `${emp.name} (${emp.code})`
    }))
  ];

  // Enhanced page change handler with persistence
  const handlePageChange = (pageName) => {
    setActivePage(pageName);
    
    // Save page-specific state
    const pageState = {
      page: pageName,
      timestamp: new Date().toISOString(),
      selectedEmployeeFilter
    };
    localStorage.setItem(`employeePage_${pageName}`, JSON.stringify(pageState));
  };

  const handleSaveTodayData = () => {
    const today = format(new Date(), 'yyyy-MM-dd');
    localStorage.setItem(`maanWaterServiceSalaries_${today}`, JSON.stringify(todaySalaries));
    
    // Also update main salaries
    const newDailySalaries = {
      ...dailySalaries,
      [today]: todaySalaries
    };
    localStorage.setItem('maanWaterServiceSalaries', JSON.stringify(newDailySalaries));
    
    alert('Today\'s salaries saved successfully!');
  };

  return (
    <div className="employee-management">
      <h2>👥 Employee Management</h2>
      
      {/* Auto-save indicator */}
      <div className="auto-save-indicator" style={{ 
        marginBottom: '15px', 
        padding: '8px 12px', 
        background: '#f0f8ff', 
        borderRadius: '4px', 
        fontSize: '12px',
        textAlign: 'center'
      }}>
        <span className="auto-save-badge">💾 Auto-saving</span>
        <small> Page selection and data preserved on refresh</small>
      </div>

      <div className="employee-nav">
        <button
          className={activePage === 'today' ? 'active' : ''}
          onClick={() => handlePageChange('today')}
        >
          Today's Pay
        </button>
        <button
          className={activePage === 'history' ? 'active' : ''}
          onClick={() => handlePageChange('history')}
        >
          Earning History
        </button>
        <button
          className={activePage === 'profiles' ? 'active' : ''}
          onClick={() => handlePageChange('profiles')}
        >
          Manage Profiles
        </button>
      </div>

      {activePage === 'today' && (
        <div className="today-pay-page">
          <div className="page-header-with-save">
            <div>
              <h2>Today's Employee Pay</h2>
              <p className="page-date">{format(new Date(), 'EEEE, MMMM dd, yyyy')}</p>
            </div>
            <button 
              className="save-today-btn"
              onClick={handleSaveTodayData}
            >
              💾 Save Today's Data
            </button>
          </div>
          
          <div className="employees-salary-grid">
            {currentEmployees.map(employee => {
              const todaySalary = todaySalaries[employee.id] || 0;
              const earnings = calculateEmployeeEarnings(employee.id);
              const today = format(new Date(), 'yyyy-MM-dd');
              const todayTips = invoices
                .filter(inv => {
                  const invDate = format(parseISO(inv.date), 'yyyy-MM-dd');
                  if (invDate !== today) return false;
                  
                  // Check if this employee worked on this invoice
                  if (inv.employees) {
                    return inv.employees.some(emp => emp.id === employee.id);
                  } else if (inv.employee) {
                    return inv.employee.id === employee.id;
                  }
                  return false;
                })
                .reduce((sum, inv) => {
                  // Get tips for this employee (split tips in new format, full tips in old format)
                  if (inv.employees) {
                    const emp = inv.employees.find(e => e.id === employee.id);
                    return sum + (emp?.tips || 0);
                  } else if (inv.employee && inv.employee.id === employee.id) {
                    return sum + (inv.tips || 0);
                  }
                  return sum;
                }, 0);
              
              const todayTotal = (typeof todaySalary === 'string' ? parseFloat(todaySalary) || 0 : todaySalary) + todayTips;

              return (
                <div key={employee.id} className="employee-salary-card">
                  <div className="employee-header">
                    <EmployeeImage
                      basePath={employee.profilePic}
                      alt={employee.name}
                      className="employee-profile-pic"
                      placeholderClassName="employee-avatar-placeholder"
                      placeholderText={employee.name.charAt(0)}
                      size="medium"
                    />
                    <div className="employee-info">
                      <h3>{employee.name}</h3>
                      <span className="employee-code">{employee.code}</span>
                    </div>
                  </div>
                  
                  <div className="salary-input-group">
                    <label>Today's Salary (₹)</label>
                    {/* FIXED: Enhanced input with proper handling */}
                    <input
                      type="text" // Changed from "number" to prevent browser auto-increment
                      inputMode="decimal" // Better mobile keyboard
                      pattern="[0-9]*\.?[0-9]*" // Allow numbers and decimals
                      value={focusedInput === employee.id ? todaySalary : (todaySalary || 0)}
                      onKeyDown={handleArrowKeyPress}
                      onChange={handleNumberInput(employee.id)}
                      onFocus={handleInputFocus(employee.id)}
                      onBlur={handleInputBlur(employee.id)}
                      placeholder="0.00"
                      className="no-spinner salary-input-fixed"
                    />
                  </div>

                  <div className="today-earnings">
                    <div className="earning-row">
                      <span>Salary:</span>
                      <span className="amount">
                        ₹{(typeof todaySalary === 'string' ? parseFloat(todaySalary) || 0 : todaySalary).toFixed(2)}
                      </span>
                    </div>
                    <div className="earning-row">
                      <span>Tips:</span>
                      <span className="amount">₹{todayTips.toFixed(2)}</span>
                    </div>
                    <div className="earning-row total">
                      <span>Today's Total:</span>
                      <span className="amount">₹{todayTotal.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activePage === 'history' && (
        <div className="earning-history-page">
          <div className="history-page-header">
            <h2>Employee Earning History</h2>
            <div className="employee-filter">
              <label>Filter by Employee:</label>
              <CustomDropdown
                options={employeeFilterOptions}
                value={selectedEmployeeFilter}
                onChange={setSelectedEmployeeFilter}
                placeholder="Select Employee"
                className="employee-filter-dropdown"
              />
            </div>
          </div>
          
          {historyDisplayEmployees.length === 0 ? (
            <div className="no-employees-message">
              <p>No employee history found.</p>
            </div>
          ) : (
            historyDisplayEmployees
              .filter(employee => selectedEmployeeFilter === 'all' || employee.id === selectedEmployeeFilter)
              .map(employee => {
                const earnings = calculateEmployeeEarnings(employee.id);
                const history = getEmployeeHistory(employee.id);

                return (
                  <div key={employee.id} className="employee-history-card">
                    <div className="employee-summary">
                      <div className="employee-info">
                        <EmployeeImage
                          basePath={employee.profilePic}
                          alt={employee.name}
                          className="employee-profile-pic-large"
                          placeholderClassName="employee-avatar-placeholder-large"
                          placeholderText={employee.name.charAt(0)}
                          size="large"
                        />
                        <div className="employee-details">
                          <h3>{employee.name}</h3>
                          <span className="employee-code">{employee.code}</span>
                        </div>
                      </div>
                      <div className="total-earnings-summary">
                        <div className="summary-item">
                          <span className="label">Total Salary:</span>
                          <span className="value">₹{earnings.totalSalary.toFixed(2)}</span>
                        </div>
                        <div className="summary-item">
                          <span className="label">Total Tips:</span>
                          <span className="value">₹{earnings.totalTips.toFixed(2)}</span>
                        </div>
                        <div className="summary-item total">
                          <span className="label">Total Earnings:</span>
                          <span className="value">₹{earnings.totalEarnings.toFixed(2)}</span>
                        </div>
                        <div className="summary-item">
                          <span className="label">Invoices:</span>
                          <span className="value">{earnings.invoiceCount}</span>
                        </div>
                      </div>
                    </div>

                    <div className="history-table">
                      <table>
                        <thead>
                          <tr>
                            <th>Date</th>
                            <th>Salary</th>
                            <th>Tips</th>
                            <th>Total</th>
                            <th>Invoices</th>
                          </tr>
                        </thead>
                        <tbody>
                          {history.length === 0 ? (
                            <tr>
                              <td colSpan="5" className="no-data">No earning history</td>
                            </tr>
                          ) : (
                            history.map((day, index) => (
                              <tr key={index}>
                                <td>{format(parseISO(day.date), 'MMM dd, yyyy')}</td>
                                <td>₹{day.salary.toFixed(2)}</td>
                                <td>₹{day.tips.toFixed(2)}</td>
                                <td className="total-cell">₹{day.total.toFixed(2)}</td>
                                <td>{day.invoices.length}</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })
          )}
        </div>
      )}

      {activePage === 'profiles' && (
        <div className="manage-profiles-page">
          <EmployeeProfileManager 
            employees={employees} 
            onEmployeesUpdate={onEmployeesUpdate} 
          />
        </div>
      )}
    </div>
  );
}

export default EmployeeManagement;