import React, { useState, useEffect } from 'react';
import bcrypt from 'bcryptjs';
import { getAllEmployees } from '../config/employees';
import { format, isToday, parseISO } from 'date-fns';
import EmployeeImage from './EmployeeImage';
import EmployeeProfileManager from './EmployeeProfileManager';
import CustomDropdown from './CustomDropdown';
import googleSheetsService from '../services/googleSheetsService';
import './EmployeeManagement.css';

function EmployeeManagement({ employees, onEmployeesUpdate, currentUser }) {
  const [activePage, setActivePage] = useState(() => {
    return localStorage.getItem('employeeActivePage') || 'users';
  });
  const [invoices, setInvoices] = useState([]);
  const [dailySalaries, setDailySalaries] = useState({});
  const [todaySalaries, setTodaySalaries] = useState({});
  const [selectedEmployeeFilter, setSelectedEmployeeFilter] = useState('all');
  const [focusedInput, setFocusedInput] = useState(null);
  const [userAccounts, setUserAccounts] = useState([]);
  const [showUserForm, setShowUserForm] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [userFormError, setUserFormError] = useState('');
  const [newUser, setNewUser] = useState({
    username: '',
    password: '',
    confirmPassword: '',
    name: '',
    email: '',
    phone: '',
    role: 'Service Provider',
    isActive: true
  });

  // Check if current user is admin
  const isAdmin = currentUser?.role === 'Administrator' || currentUser?.permissions?.includes('admin');

  // Load user accounts from localStorage
  useEffect(() => {
    loadUserAccounts();
    loadData();
  }, [isAdmin]);

  const loadUserAccounts = async () => {
    try {
      const users = isAdmin
        ? await googleSheetsService.getUsers()
        : JSON.parse(localStorage.getItem('maanWaterServiceUsers') || '[]');
      setUserAccounts(users.filter(user =>
        !user.isInitialAdmin && user.username !== 'admin'
      ));
    } catch (error) {
      console.error('Unable to refresh user accounts:', error);
      const users = JSON.parse(localStorage.getItem('maanWaterServiceUsers') || '[]');
      setUserAccounts(users.filter(user =>
        !user.isInitialAdmin && user.username !== 'admin'
      ));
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

      const today = format(new Date(), 'yyyy-MM-dd');
      const savedTodaySalaries = localStorage.getItem(`maanWaterServiceSalaries_${today}`);
      if (savedTodaySalaries) {
        setTodaySalaries(JSON.parse(savedTodaySalaries));
      } else {
        const todayFromMain = parsedSalaries[today] || {};
        setTodaySalaries(todayFromMain);
        localStorage.setItem(`maanWaterServiceSalaries_${today}`, JSON.stringify(todayFromMain));
      }
    } else {
      const today = format(new Date(), 'yyyy-MM-dd');
      localStorage.setItem('maanWaterServiceSalaries', JSON.stringify({}));
      localStorage.setItem(`maanWaterServiceSalaries_${today}`, JSON.stringify({}));
    }
  };

  // Save active page to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('employeeActivePage', activePage);
  }, [activePage]);

  // User Management Functions
  const handleCreateUser = () => {
    if (!isAdmin) {
      alert('Only administrators can create new users.');
      return;
    }

    setEditingUser(null);
    setUserFormError('');
    setNewUser({
      username: '',
      password: '',
      confirmPassword: '',
      name: '',
      email: '',
      phone: '',
      role: 'Service Provider',
      isActive: true
    });
    setShowUserForm(true);
  };

  const handleEditUser = (user) => {
    if (!isAdmin) {
      alert('Only administrators can edit users.');
      return;
    }

    setEditingUser(user);
    setUserFormError('');
    setNewUser({
      username: user.username,
      password: '',
      confirmPassword: '',
      name: user.name,
      email: user.email || '',
      phone: user.phone || '',
      role: user.role || 'Service Provider',
      isActive: user.isActive !== false
    });
    setShowUserForm(true);
  };

  const handleDeleteUser = (userId) => {
    if (!isAdmin) {
      alert('Only administrators can delete users.');
      return;
    }

    if (confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
      const storedUsers = JSON.parse(localStorage.getItem('maanWaterServiceUsers') || '[]');
      const updatedUsers = storedUsers.filter(user => user.id !== userId);
      localStorage.setItem('maanWaterServiceUsers', JSON.stringify(updatedUsers));

      // Sync deletion (optional, but keep local for simplicity for now, or add deleteUser to service)

      loadUserAccounts();
      alert('User deleted successfully.');
    }
  };

  const handleToggleUserStatus = async (userId, currentStatus) => {
    if (!isAdmin) {
      alert('Only administrators can change user status.');
      return;
    }

    const storedUsers = JSON.parse(localStorage.getItem('maanWaterServiceUsers') || '[]');
    const updatedUsers = storedUsers.map(user => {
      if (user.id === userId) {
        return { ...user, isActive: !currentStatus };
      }
      return user;
    });

    const updatedUser = updatedUsers.find(u => u.id === userId);
    try {
      if (updatedUser) await googleSheetsService.saveUser(updatedUser);
      localStorage.setItem('maanWaterServiceUsers', JSON.stringify(updatedUsers));
      loadUserAccounts();
      alert(`User ${currentStatus ? 'blocked' : 'activated'} successfully.`);
    } catch (error) {
      console.error('Error changing user status:', error);
      alert(error.code === 'USERNAME_EXISTS' ? error.message : 'Failed to update user. Please try again.');
    }
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    setUserFormError('');

    if (!isAdmin) {
      setUserFormError('Permission denied. Only administrators can manage users.');
      return;
    }

    // Validation
    const normalizedUsername = newUser.username.trim().normalize('NFKC');
    if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{2,29}$/.test(normalizedUsername)) {
      setUserFormError('Username must be 3-30 characters and use letters, numbers, dots, underscores, or hyphens.');
      return;
    }

    if (!newUser.name.trim()) {
      setUserFormError('Full name is required.');
      return;
    }

    // If creating new user or changing password
    if (!editingUser || newUser.password) {
      if (!newUser.password && !editingUser) {
        setUserFormError('Password is required for new users.');
        return;
      }

      if (newUser.password && newUser.password.length < 8) {
        setUserFormError('Password must be at least 8 characters.');
        return;
      }

      if (newUser.password !== newUser.confirmPassword) {
        setUserFormError('Passwords do not match.');
        return;
      }
    }

    const storedUsers = JSON.parse(localStorage.getItem('maanWaterServiceUsers') || '[]');

    // Check for duplicate username (except when editing same user)
    const duplicateUser = storedUsers.find(user =>
      user.username.trim().normalize('NFKC').toLowerCase() === normalizedUsername.toLowerCase() &&
      user.id !== editingUser?.id
    );

    if (duplicateUser) {
      setUserFormError('Username already exists. Please choose a different username.');
      return;
    }
    const normalizedName = newUser.name.trim().normalize('NFKC').replace(/\s+/g, ' ').toLowerCase();
    const duplicateName = storedUsers.find(user =>
      user.name?.trim().normalize('NFKC').replace(/\s+/g, ' ').toLowerCase() === normalizedName &&
      user.id !== editingUser?.id
    );
    if (duplicateName) {
      setUserFormError('Full name already exists. Please check the existing account.');
      return;
    }

    try {
      let hashedPassword = null;
      if (newUser.password) {
        const salt = await bcrypt.genSalt(10);
        hashedPassword = await bcrypt.hash(newUser.password, salt);
      }

      if (editingUser) {
        // Update existing user
        const updatedUsers = storedUsers.map(user => {
          if (user.id === editingUser.id) {
            const updatedUser = {
              ...user,
              username: normalizedUsername,
              name: newUser.name,
              email: newUser.email,
              phone: newUser.phone,
              role: newUser.role,
              permissions: getPermissionsByRole(newUser.role),
              isActive: newUser.isActive,
              lastUpdated: new Date().toISOString()
            };

            // Update password if provided
            if (hashedPassword) {
              updatedUser.password = hashedPassword;
            }

            return updatedUser;
          }
          return user;
        });

        const updatedUser = updatedUsers.find(u => u.id === editingUser.id);
        if (updatedUser) {
          await googleSheetsService.saveUser(updatedUser);
        }
        localStorage.setItem('maanWaterServiceUsers', JSON.stringify(updatedUsers));

        alert('User updated successfully.');
      } else {
        // Create new user
        const newUserObj = {
          id: `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          username: normalizedUsername,
          password: hashedPassword,
          name: newUser.name,
          email: newUser.email,
          phone: newUser.phone,
          address: 'Maan Water Service Station',
          role: newUser.role,
          permissions: getPermissionsByRole(newUser.role),
          isActive: newUser.isActive,
          createdAt: new Date().toISOString(),
          lastLogin: null,
          profileImage: null
        };

        await googleSheetsService.saveUser(newUserObj);
        storedUsers.push(newUserObj);
        localStorage.setItem('maanWaterServiceUsers', JSON.stringify(storedUsers));

        alert('User created successfully.');
      }

      setShowUserForm(false);
      loadUserAccounts();
    } catch (error) {
      console.error('Error saving user:', error);
      setUserFormError(error.message || 'Unable to save the user. Check the Google Sheets connection and try again.');
    }
  };

  const getPermissionsByRole = (role) => {
    switch (role) {
      case 'Administrator':
        return ['admin', 'manage_users', 'manage_billing', 'view_reports', 'manage_services'];
      case 'Service Provider':
        return ['create_invoices', 'view_invoices', 'update_profile'];
      case 'Manager':
        return [
          'create_invoices',
          'view_invoices',
          'manage_manager',
          'manage_billing',
          'manage_employees',
          'manage_clients',
          'view_employees',
          'manage_services'
        ];
      default:
        return ['view_invoices', 'update_profile'];
    }
  };

  const handleNumberInput = (employeeId) => (e) => {
    const value = e.target.value;
    if (value === '' || /^-?\d*\.?\d*$/.test(value)) {
      handleSalaryChange(employeeId, value);
    }
  };

  const handleInputFocus = (employeeId) => (e) => {
    setFocusedInput(employeeId);
    const currentValue = todaySalaries[employeeId];
    if (currentValue === 0 || currentValue === '0') {
      handleSalaryChange(employeeId, '');
    }
  };

  const handleInputBlur = (employeeId) => (e) => {
    setFocusedInput(null);
    const value = e.target.value;
    if (value === '' || value === '-') {
      handleSalaryChange(employeeId, 0);
    } else {
      const numValue = parseFloat(value) || 0;
      handleSalaryChange(employeeId, numValue);
    }
  };

  const handleSalaryChange = (employeeId, value) => {
    const today = format(new Date(), 'yyyy-MM-dd');
    const newTodaySalaries = {
      ...todaySalaries,
      [employeeId]: value
    };
    setTodaySalaries(newTodaySalaries);
    localStorage.setItem(`maanWaterServiceSalaries_${today}`, JSON.stringify(newTodaySalaries));

    // Sync salary change to cloud (debounced or on blur? Let's do it on change for now)
    googleSheetsService.saveSalary(employeeId, today, value);

    const parsedValue = typeof value === 'string' ? parseFloat(value) || 0 : value;
    const newDailySalaries = {
      ...dailySalaries,
      [today]: {
        ...(dailySalaries[today] || {}),
        [employeeId]: parsedValue
      }
    };
    setDailySalaries(newDailySalaries);
    localStorage.setItem('maanWaterServiceSalaries', JSON.stringify(newDailySalaries));
  };

  const calculateEmployeeEarnings = (employeeId) => {
    const employeeInvoices = invoices.filter(inv => {
      if (inv.employees) {
        return inv.employees.some(emp => emp.id === employeeId);
      } else if (inv.employee) {
        return inv.employee.id === employeeId;
      }
      return false;
    });

    const totalTips = employeeInvoices.reduce((sum, inv) => {
      if (inv.employees) {
        const emp = inv.employees.find(e => e.id === employeeId);
        return sum + (emp?.tips || 0);
      } else if (inv.employee && inv.employee.id === employeeId) {
        return sum + (inv.tips || 0);
      }
      return sum;
    }, 0);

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

  const getEmployeeIdsFromInvoices = () => {
    const employeeIds = new Set();
    invoices.forEach(inv => {
      if (inv.employees) {
        inv.employees.forEach(emp => employeeIds.add(emp.id));
      } else if (inv.employee) {
        employeeIds.add(inv.employee.id);
      }
    });
    return Array.from(employeeIds);
  };

  const allEmployeeIds = getEmployeeIdsFromInvoices();
  const employeeMap = {};

  employees.forEach(emp => {
    employeeMap[emp.id] = emp;
  });

  allEmployeeIds.forEach(empId => {
    if (!employeeMap[empId]) {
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
  const currentEmployees = employees && employees.length > 0 ? employees : getAllEmployees();

  const employeeFilterOptions = [
    { value: 'all', label: 'All Employees' },
    ...historyDisplayEmployees.map(emp => ({
      value: emp.id,
      label: `${emp.name} (${emp.code})`
    }))
  ];

  const handleSaveTodayData = () => {
    const today = format(new Date(), 'yyyy-MM-dd');
    localStorage.setItem(`maanWaterServiceSalaries_${today}`, JSON.stringify(todaySalaries));
    const newDailySalaries = {
      ...dailySalaries,
      [today]: todaySalaries
    };
    localStorage.setItem('maanWaterServiceSalaries', JSON.stringify(newDailySalaries));
    alert('Today\'s salaries saved successfully!');
  };

  // User Form Component
  const renderUserForm = () => (
    <div className="modal-overlay">
      <div className="user-form-modal">
        <div className="modal-header">
          <h3>{editingUser ? 'Edit User' : 'Create New User'}</h3>
          <button type="button" onClick={() => { setShowUserForm(false); setUserFormError(''); }} className="close-btn">×</button>
        </div>

        <form onSubmit={handleSaveUser} className="user-form">
          {userFormError && <div className="error-message" role="alert">{userFormError}</div>}
          <div className="form-group">
            <label>Username *</label>
            <input
              type="text"
              value={newUser.username}
              onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
              placeholder="Enter username"
              required
            />
          </div>

          {(!editingUser || newUser.password) && (
            <>
              <div className="form-group">
                <label>Password {!editingUser ? '*' : ''}</label>
                <input
                  type="password"
                  value={newUser.password}
                  onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                  placeholder={editingUser ? "Leave blank to keep current" : "Enter password"}
                  minLength="8"
                  required={!editingUser}
                />
              </div>

              <div className="form-group">
                <label>Confirm Password {!editingUser ? '*' : ''}</label>
                <input
                  type="password"
                  value={newUser.confirmPassword}
                  onChange={(e) => setNewUser({ ...newUser, confirmPassword: e.target.value })}
                  placeholder="Confirm password"
                  required={!editingUser}
                />
              </div>
            </>
          )}

          <div className="form-group">
            <label>Full Name *</label>
            <input
              type="text"
              value={newUser.name}
              onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
              placeholder="Enter full name"
              required
            />
          </div>

          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              value={newUser.email}
              onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
              placeholder="Enter email address"
            />
          </div>

          <div className="form-group">
            <label>Phone</label>
            <input
              type="tel"
              value={newUser.phone}
              onChange={(e) => setNewUser({ ...newUser, phone: e.target.value })}
              placeholder="Enter phone number"
            />
          </div>

          <div className="form-group">
            <label>Role *</label>
            <select
              value={newUser.role}
              onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
              required
            >
              <option value="Service Provider">Service Provider</option>
              <option value="Administrator">Administrator</option>
              <option value="Manager">Manager</option>
            </select>
          </div>

          <div className="form-group checkbox-group">
            <label>
              <input
                type="checkbox"
                checked={newUser.isActive}
                onChange={(e) => setNewUser({ ...newUser, isActive: e.target.checked })}
              />
              <span>User is active (can login)</span>
            </label>
          </div>

          <div className="form-actions">
            <button type="button" onClick={() => { setShowUserForm(false); setUserFormError(''); }} className="cancel-btn">
              Cancel
            </button>
            <button type="submit" className="save-btn">
              {editingUser ? 'Update User' : 'Create User'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return (
    <div className="employee-management">
      <h2>👥 Employee & User Management</h2>

      {/* Admin-only warning */}
      {!isAdmin && activePage === 'users' && (
        <div className="admin-only-warning">
          ⚠️ Only administrators can manage user accounts.
        </div>
      )}

      <div className="employee-nav">
        <button
          className={activePage === 'users' ? 'active' : ''}
          onClick={() => setActivePage('users')}
        >
          👤 User Accounts
        </button>
        <button
          className={activePage === 'today' ? 'active' : ''}
          onClick={() => setActivePage('today')}
        >
          💰 Today's Pay
        </button>
        <button
          className={activePage === 'history' ? 'active' : ''}
          onClick={() => setActivePage('history')}
        >
          📊 Earning History
        </button>
        <button
          className={activePage === 'profiles' ? 'active' : ''}
          onClick={() => setActivePage('profiles')}
        >
          👥 Employee Profiles
        </button>
      </div>

      {showUserForm && renderUserForm()}

      {activePage === 'users' && (
        <div className="user-management-page">
          <div className="page-header-with-actions">
            <div>
              <h2>User Account Management</h2>
              <p>Manage application login access for staff</p>
            </div>
            {isAdmin && (
              <button
                className="create-user-btn"
                onClick={handleCreateUser}
              >
                ➕ Create New User
              </button>
            )}
          </div>

          {userAccounts.length === 0 ? (
            <div className="no-users-message">
              <p>No user accounts found. Create the first user account.</p>
              {isAdmin && (
                <button
                  className="create-first-user-btn"
                  onClick={handleCreateUser}
                >
                  Create First User
                </button>
              )}
            </div>
          ) : (
            <div className="users-table-container">
              <table className="users-table">
                <thead>
                  <tr>
                    <th>Username</th>
                    <th>Name</th>
                    <th>Role</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Status</th>
                    <th>Last Login</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {userAccounts.map(user => (
                    <tr key={user.id} className={!user.isActive ? 'user-inactive' : ''}>
                      <td>{user.username}</td>
                      <td>{user.name}</td>
                      <td>
                        <span className={`role-badge role-${user.role.toLowerCase().replace(' ', '-')}`}>
                          {user.role}
                        </span>
                      </td>
                      <td>{user.email || '-'}</td>
                      <td>{user.phone || '-'}</td>
                      <td>
                        <span className={`status-badge ${user.isActive ? 'active' : 'inactive'}`}>
                          {user.isActive ? 'Active' : 'Blocked'}
                        </span>
                      </td>
                      <td>
                        {user.lastLogin ?
                          format(parseISO(user.lastLogin), 'MMM dd, HH:mm') :
                          'Never'
                        }
                      </td>
                      <td className="action-buttons">
                        {isAdmin && (
                          <>
                            <button
                              onClick={() => handleEditUser(user)}
                              className="edit-btn"
                              title="Edit User"
                            >
                              ✏️
                            </button>
                            <button
                              onClick={() => handleToggleUserStatus(user.id, user.isActive)}
                              className={user.isActive ? 'block-btn' : 'activate-btn'}
                              title={user.isActive ? 'Block User' : 'Activate User'}
                            >
                              {user.isActive ? '⛔' : '✅'}
                            </button>
                            <button
                              onClick={() => handleDeleteUser(user.id)}
                              className="delete-btn"
                              title="Delete User"
                            >
                              🗑️
                            </button>
                          </>
                        )}
                        {!isAdmin && <span className="no-permission">No permission</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {isAdmin && (
            <div className="user-management-info">
              <h4>📋 User Roles & Permissions:</h4>
              <ul>
                <li><strong>Administrator:</strong> Full system access, can manage all users</li>
                <li><strong>Service Provider:</strong> Can create/view invoices, update own profile</li>
                <li><strong>Manager:</strong> Can manage billing, view reports, manage services</li>
              </ul>
              <p className="note">Note: Blocked users cannot login to the application.</p>
            </div>
          )}
        </div>
      )}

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
                  if (inv.employees) {
                    return inv.employees.some(emp => emp.id === employee.id);
                  } else if (inv.employee) {
                    return inv.employee.id === employee.id;
                  }
                  return false;
                })
                .reduce((sum, inv) => {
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
                    <input
                      type="text"
                      inputMode="decimal"
                      pattern="[0-9]*\.?[0-9]*"
                      value={focusedInput === employee.id ? todaySalary : (todaySalary || 0)}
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