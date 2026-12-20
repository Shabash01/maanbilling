// App.jsx - Complete fixed version with secure authentication
import React, { useRef, useState, useEffect } from 'react';
import BillingForm from './components/BillingForm';
import InvoiceDisplay from './components/InvoiceDisplay';
import ServiceHistory from './components/ServiceHistory';
import EmployeeManagement from './components/EmployeeManagement';
import Detailing from './components/Detailing';
import BillingPage from './components/Billing/BillingPage';
import BillingEvaluation from './components/Billing/BillingEvaluation';
import ManagerSection from './components/ManagerSection';
import BackgroundSlideshow from './components/Layout/BackgroundSlideshow';
import Profile from './components/Auth/Profile';
import Login from './components/Auth/Login';
import FridayAssistant from './components/FridayAssistant';
import { getAllEmployees } from './config/employees';
import googleSheetsService from './services/googleSheetsService';
import './App.css';

function App() {
  const [invoices, setInvoices] = useState([]);
  const [currentInvoice, setCurrentInvoice] = useState(null);
  const [activeTab, setActiveTab] = useState('billing');
  const [employees, setEmployees] = useState([]);
  const [sidebarHovered, setSidebarHovered] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [sessionTimer, setSessionTimer] = useState(null);
  const billingFormRef = useRef(null);
  const invoiceDisplayRef = useRef(null);

  useEffect(() => {
    const checkAuth = () => {
      const savedUser = localStorage.getItem('maanWaterServiceUser');
      const savedSession = localStorage.getItem('maanWaterSession');

      if (savedUser && savedSession) {
        try {
          const parsedUser = JSON.parse(savedUser);
          const parsedSession = JSON.parse(savedSession);

          // Check session expiration (8 hours)
          const expiresAt = new Date(parsedSession.expiresAt);
          const now = new Date();

          if (now > expiresAt) {
            // Session expired
            handleAutoLogout('Your session has expired. Please login again.');
            return;
          }

          if (parsedUser.sessionId !== parsedSession.id) {
            // Session mismatch
            handleAutoLogout('Invalid session detected.');
            return;
          }

          setUser(parsedUser);
          setIsAuthenticated(true);

          // Start session timer
          const timeLeft = expiresAt - now;
          startSessionTimer(timeLeft);

        } catch (error) {
          console.error('Error parsing auth data:', error);
          handleAutoLogout('Authentication error. Please login again.');
        }
      } else {
        setIsAuthenticated(false);
      }
    };

    checkAuth();

    if (isAuthenticated) {
      const savedInvoices = localStorage.getItem('maanWaterServiceInvoices');
      const localInvoices = savedInvoices ? JSON.parse(savedInvoices) : [];
      setInvoices(localInvoices);
      Promise.all([
        googleSheetsService.getInvoices(),
        googleSheetsService.getHeldInvoices().catch(error => {
          console.error('Unable to refresh pending client invoices from Google Sheets:', error);
          return [];
        })
      ]).then(([cloudInvoices, heldInvoices]) => {
        const mergedInvoices = Array.from(
          new Map([...cloudInvoices, ...localInvoices, ...heldInvoices].map(invoice => [invoice.id, invoice])).values()
        );
        setInvoices(mergedInvoices);
        localStorage.setItem('maanWaterServiceInvoices', JSON.stringify(mergedInvoices));
      }).catch(error => {
        console.error('Unable to refresh invoices from Google Sheets:', error);
      });
      googleSheetsService.getPricing().then(pricing => {
        if (pricing && typeof pricing === 'object' && !Array.isArray(pricing)) {
          localStorage.setItem('maanWaterServicePricing', JSON.stringify(pricing));
          window.dispatchEvent(new Event('maanPricingUpdated'));
        }
      }).catch(error => {
        console.error('Unable to refresh service pricing from Google Sheets:', error);
      });
      googleSheetsService.getBusinessSettings().then(settings => {
        const localVehicleTypes = JSON.parse(localStorage.getItem('maanWaterVehicleTypes') || '{}');
        const localVehicleSubtypes = JSON.parse(localStorage.getItem('maanWaterVehicleSubtypes') || '{}');
        const vehicleTypes = { ...localVehicleTypes, ...(settings.vehicleTypes || {}) };
        const vehicleSubtypes = { ...localVehicleSubtypes, ...(settings.vehicleSubtypes || {}) };
        localStorage.setItem('maanWaterVehicleTypes', JSON.stringify(vehicleTypes));
        localStorage.setItem('maanWaterVehicleSubtypes', JSON.stringify(vehicleSubtypes));
        if (!Object.keys(settings.vehicleTypes || {}).length && Object.keys(localVehicleTypes).length) {
          googleSheetsService.saveBusinessSettings({ vehicleTypes, vehicleSubtypes }).catch(error => {
            console.error('Unable to migrate local vehicle settings to Google Sheets:', error);
          });
        }
        window.dispatchEvent(new Event('maanVehicleSettingsUpdated'));
      }).catch(error => {
        console.error('Unable to refresh vehicle settings from Google Sheets:', error);
      });
      googleSheetsService.getClients().then(clients => {
        localStorage.setItem('maanWaterServiceClients', JSON.stringify(clients));
        window.dispatchEvent(new Event('maanClientsUpdated'));
      }).catch(error => {
        console.error('Unable to refresh client records from Google Sheets:', error);
      });

      const savedEmployees = localStorage.getItem('maanWaterServiceEmployees');
      const localEmployees = savedEmployees ? JSON.parse(savedEmployees) : [];
      const mergedEmployees = new Map(
        [...getAllEmployees(), ...localEmployees].map(employee => [employee.id, employee])
      );
      setEmployees(Array.from(mergedEmployees.values()));

      googleSheetsService.getEmployees().then(cloudEmployees => {
        const latestEmployees = new Map(
          [...getAllEmployees(), ...localEmployees, ...cloudEmployees].map(employee => [employee.id, employee])
        );
        const employeesList = Array.from(latestEmployees.values());
        setEmployees(employeesList);
        localStorage.setItem('maanWaterServiceEmployees', JSON.stringify(employeesList));
      }).catch(error => {
        console.error('Unable to refresh employees from Google Sheets:', error);
      });
    }

    // Cleanup timer on unmount
    return () => {
      if (sessionTimer) {
        clearTimeout(sessionTimer);
      }
    };
  }, [isAuthenticated]);

  const startSessionTimer = (duration) => {
    if (sessionTimer) {
      clearTimeout(sessionTimer);
    }

    const timer = setTimeout(() => {
      handleAutoLogout('Your session has expired due to inactivity.');
    }, duration);

    setSessionTimer(timer);
  };

  const resetSessionTimer = () => {
    if (isAuthenticated && user) {
      const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000); // 8 hours

      const updatedSession = {
        id: user.sessionId,
        userId: user.id,
        loginTime: user.lastLogin,
        expiresAt: expiresAt.toISOString()
      };

      localStorage.setItem('maanWaterSession', JSON.stringify(updatedSession));
      startSessionTimer(8 * 60 * 60 * 1000);
    }
  };

  const handleAutoLogout = (message) => {
    // Clear all auth-related storage
    localStorage.removeItem('maanWaterServiceUser');
    localStorage.removeItem('maanWaterSession');

    setUser(null);
    setIsAuthenticated(false);
    setInvoices([]);
    setCurrentInvoice(null);
    setEmployees([]);
    setActiveTab('billing');

    if (sessionTimer) {
      clearTimeout(sessionTimer);
      setSessionTimer(null);
    }

    if (message) {
      alert(message);
    }
  };

  const handleInvoiceGenerated = (invoice) => {
    const newInvoices = [...invoices.filter(existing => existing.id !== invoice.id), invoice];
    setInvoices(newInvoices);
    setCurrentInvoice(invoice);
    localStorage.setItem('maanWaterServiceInvoices', JSON.stringify(newInvoices));
    setActiveTab('invoice');
  };

  const handleMarkCollected = async (invoice) => {
    const collectedInvoice = {
      ...invoice,
      status: 'collected',
      collectedAmount: invoice.total,
      collectionDate: new Date().toISOString().slice(0, 10),
      collectedBy: user?.name || 'Manager',
      collectionTimestamp: new Date().toISOString()
    };

    await googleSheetsService.saveInvoice(collectedInvoice);
    const nextInvoices = invoices.map(item => item.id === invoice.id ? collectedInvoice : item);
    setInvoices(nextInvoices);
    localStorage.setItem('maanWaterServiceInvoices', JSON.stringify(nextInvoices));

    const heldInvoices = JSON.parse(localStorage.getItem('heldInvoices') || '[]');
    if (heldInvoices.some(held => held.id === invoice.id)) {
      await googleSheetsService.saveHeldInvoices(heldInvoices.filter(held => held.id !== invoice.id));
    }

    const collectedInvoices = JSON.parse(localStorage.getItem('collectedInvoices') || '[]');
    const nextCollectedInvoices = [
      collectedInvoice,
      ...collectedInvoices.filter(item => item.id !== invoice.id)
    ];
    const collectedResult = await googleSheetsService.saveCollectedInvoices(nextCollectedInvoices);
    if (!collectedResult.success) {
      throw new Error(collectedResult.error || 'Invoice is collected, but its collection record could not be synced.');
    }
  };

  const handleNewInvoice = () => {
    setCurrentInvoice(null);
    setActiveTab('billing');
  };

  const startFridayBill = async () => {
    setActiveTab('billing');
    await new Promise(resolve => setTimeout(resolve, 80));
    if (!billingFormRef.current) return null;
    const requiresClear = billingFormRef.current.beginAssistantBill();
    if (!requiresClear) billingFormRef.current.clearAssistantDraft();
    return { ...billingFormRef.current.getAssistantOptions(), requiresClear };
  };

  const runFridayInvoiceAction = async (action) => {
    if (!currentInvoice) return false;
    setActiveTab('invoice');
    await new Promise(resolve => setTimeout(resolve, 80));
    const invoiceView = invoiceDisplayRef.current;
    if (!invoiceView) return false;
    if (action === 'print') invoiceView.printInvoice();
    if (action === 'download') await invoiceView.downloadInvoice();
    if (action === 'send') invoiceView.openSendDialog();
    return true;
  };

  const fridayBillingApi = {
    startBill: startFridayBill,
    getOptions: () => billingFormRef.current?.getAssistantOptions(),
    setField: (field, value) => billingFormRef.current?.setAssistantField(field, value),
    clearDraft: () => billingFormRef.current?.clearAssistantDraft(),
    generateBill: () => billingFormRef.current?.generateAssistantInvoice(),
  };

  const fridayInvoiceApi = {
    hasInvoice: Boolean(currentInvoice),
    print: () => runFridayInvoiceAction('print'),
    download: () => runFridayInvoiceAction('download'),
    openSendDialog: () => runFridayInvoiceAction('send'),
  };

  const handleSidebarMouseEnter = () => {
    setSidebarHovered(true);
  };

  const handleSidebarMouseLeave = () => {
    setSidebarHovered(false);
  };

  const handleLogin = (userData) => {
    const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000); // 8 hours

    const userObject = {
      ...userData,
      lastLogin: new Date().toISOString(),
      joiningDate: userData.joiningDate || new Date().toISOString(),
      sessionId: sessionId
    };

    // Store user data
    localStorage.setItem('maanWaterServiceUser', JSON.stringify(userObject));

    // Store session separately
    const session = {
      id: sessionId,
      userId: userObject.id,
      loginTime: userObject.lastLogin,
      expiresAt: expiresAt.toISOString()
    };

    localStorage.setItem('maanWaterSession', JSON.stringify(session));

    setUser(userObject);
    setIsAuthenticated(true);

    // Start session timer
    startSessionTimer(8 * 60 * 60 * 1000);

    // Setup activity listeners to reset timer
    setupActivityListeners();
  };

  const setupActivityListeners = () => {
    const resetTimerOnActivity = () => {
      if (isAuthenticated) {
        resetSessionTimer();
      }
    };

    // Listen for user activity
    ['click', 'mousemove', 'keypress', 'scroll'].forEach(event => {
      document.addEventListener(event, resetTimerOnActivity);
    });

    // Cleanup function
    return () => {
      ['click', 'mousemove', 'keypress', 'scroll'].forEach(event => {
        document.removeEventListener(event, resetTimerOnActivity);
      });
    };
  };

  const handleLogout = () => {
    const confirmLogout = window.confirm('Are you sure you want to logout?');
    if (confirmLogout) {
      handleAutoLogout();
    }
  };

  const handleProfileUpdate = (updatedUser) => {
    // Update user data
    const currentSession = JSON.parse(localStorage.getItem('maanWaterSession') || '{}');
    const updatedUserWithSession = {
      ...updatedUser,
      sessionId: currentSession.id,
      lastLogin: user?.lastLogin || new Date().toISOString()
    };

    setUser(updatedUserWithSession);
    localStorage.setItem('maanWaterServiceUser', JSON.stringify(updatedUserWithSession));
    setShowProfile(false);

    // If password was changed, update in users storage
    if (updatedUser.newPassword) {
      const users = JSON.parse(localStorage.getItem('maanWaterServiceUsers') || '[]');
      const userIndex = users.findIndex(u => u.id === updatedUser.id);
      if (userIndex !== -1) {
        users[userIndex] = {
          ...users[userIndex],
          ...updatedUser,
          password: updatedUser.newPassword
        };
        localStorage.setItem('maanWaterServiceUsers', JSON.stringify(users));
      }
    }
  };

  // Check if user has permission to access a feature
  const hasPermission = (permission) => {
    if (!user) return false;
    if (permission === 'manage_manager') return user.role === 'Manager';
    if (permission === 'view_invoices' && user.role === 'Manager') return false;
    if (user.permissions && user.permissions.includes('admin')) return true;
    if (user.permissions && user.permissions.includes(permission)) return true;

    // Default permissions based on role
    if (user.role === 'Administrator') return true;
    if (user.role === 'Manager' && [
      'create_invoices',
      'view_invoices',
      'manage_manager',
      'manage_employees',
      'manage_clients',
      'manage_services',
      'manage_billing'
    ].includes(permission)) return true;
    if (user.role === 'Service Provider' && ['create_invoices', 'view_invoices'].includes(permission)) return true;

    return false;
  };

  if (!isAuthenticated) {
    return (
      <div className="app">
        <BackgroundSlideshow />
        <div className="login-container">
          <Login onLogin={handleLogin} />
        </div>
      </div>
    );
  }

  return (
    <div className="app" onClick={resetSessionTimer}>
      <BackgroundSlideshow />

      <header className="app-header">
        <div className="header-content">
          <div className="header-left">
            <img src={`${import.meta.env.BASE_URL}logo.png`} alt="Maan Water Service Station Logo" className="app-logo" />
            <div className="header-text">
              <h1>Maan Water Service Station</h1>
              <p className="header-subtitle">Business Management System</p>
            </div>
          </div>

          <div className="header-right">
            {user && (
              <div className="user-info">
                <div className="user-avatar-container" onClick={() => setShowProfile(true)}>
                  {user.profileImage ? (
                    <img
                      src={user.profileImage}
                      alt={user.name}
                      className="user-avatar"
                    />
                  ) : (
                    <div className="user-avatar-placeholder">
                      👤
                    </div>
                  )}
                </div>
                <div className="user-details">
                  <span className="username">{user.name}</span>
                  <span className="user-role">{user.role === 'Administrator' ? 'Admin' : user.role}</span>
                </div>
              </div>
            )}

            <button
              className="logout-btn"
              onClick={handleLogout}
              title="Logout"
            >
              🚪 Logout
            </button>
          </div>
        </div>
      </header>

      {showProfile && (
        <div className="modal-overlay">
          <div className="profile-modal">
            <div className="modal-header">
              <h3>Profile Settings</h3>
              <button
                onClick={() => setShowProfile(false)}
                className="close-btn"
              >
                ×
              </button>
            </div>
            <div className="modal-content">
              <Profile
                user={user}
                onUpdate={handleProfileUpdate}
                onCancel={() => setShowProfile(false)}
              />
            </div>
          </div>
        </div>
      )}

      <div className="app-layout">
        <aside
          className={`app-sidebar ${sidebarHovered ? 'expanded' : 'collapsed'}`}
          onMouseEnter={handleSidebarMouseEnter}
          onMouseLeave={handleSidebarMouseLeave}
        >
          <div className="sidebar-content">
            <nav className="sidebar-nav">
              <div className="nav-section">
                <h3 className="nav-section-title">Service Management</h3>
                {hasPermission('create_invoices') && (
                  <button
                    className={`nav-btn ${activeTab === 'billing' ? 'active' : ''}`}
                    onClick={() => setActiveTab('billing')}
                  >
                    <span className="nav-icon">🛠️</span>
                    <span className="nav-text">New Service</span>
                  </button>
                )}
                <button
                  className={`nav-btn ${activeTab === 'invoice' ? 'active' : ''}`}
                  onClick={() => setActiveTab('invoice')}
                  disabled={!currentInvoice}
                >
                  <span className="nav-icon">🧾</span>
                  <span className="nav-text">Current Invoice</span>
                </button>
                {hasPermission('view_invoices') && (
                  <button
                    className={`nav-btn ${activeTab === 'history' ? 'active' : ''}`}
                    onClick={() => setActiveTab('history')}
                  >
                    <span className="nav-icon">📊</span>
                    <span className="nav-text">Service History</span>
                  </button>
                )}
              </div>

              {hasPermission('admin') && (
                <div className="nav-section">
                  <h3 className="nav-section-title">Administration</h3>
                  <button
                    className={`nav-btn ${activeTab === 'employees' ? 'active' : ''}`}
                    onClick={() => setActiveTab('employees')}
                  >
                    <span className="nav-icon">👥</span>
                    <span className="nav-text">Employee Management</span>
                  </button>
                  <button
                    className={`nav-btn ${activeTab === 'detailing' ? 'active' : ''}`}
                    onClick={() => setActiveTab('detailing')}
                  >
                    <span className="nav-icon">🚗</span>
                    <span className="nav-text">Detailing</span>
                  </button>
                  <button
                    className={`nav-btn ${activeTab === 'billingModule' ? 'active' : ''}`}
                    onClick={() => setActiveTab('billingModule')}
                  >
                    <span className="nav-icon">🏢</span>
                    <span className="nav-text">Billing</span>
                  </button>
                  <button
                    className={`nav-btn ${activeTab === 'billingEvaluation' ? 'active' : ''}`}
                    onClick={() => setActiveTab('billingEvaluation')}
                  >
                    <span className="nav-icon">📈</span>
                    <span className="nav-text">Billing Evaluation</span>
                  </button>
                </div>
              )}
              {user.role === 'Manager' && hasPermission('manage_manager') && (
                <div className="nav-section">
                  <h3 className="nav-section-title">Manager</h3>
                  <button
                    className={`nav-btn ${activeTab === 'manager' ? 'active' : ''}`}
                    onClick={() => setActiveTab('manager')}
                  >
                    <span className="nav-icon">🧰</span>
                    <span className="nav-text">Manager Workspace</span>
                  </button>
                </div>
              )}
            </nav>

            <div className="sidebar-footer">
              {user && (
                <div className="user-role-badge">
                  {user.role === 'Administrator' ? 'Admin' : user.role}
                </div>
              )}
              <div className="app-version">v1.0.0</div>
              {user?.lastLogin && (
                <div className="last-login">
                  <small>Last login: {new Date(user.lastLogin).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small>
                </div>
              )}
            </div>
          </div>
        </aside>

        <main className="app-main">
          <div className="main-content">
            {activeTab === 'billing' && (
              <BillingForm
                ref={billingFormRef}
                employees={employees}
                onInvoiceGenerated={handleInvoiceGenerated}
                onNavigate={setActiveTab}
              />
            )}
            {activeTab === 'invoice' && currentInvoice && (
              <InvoiceDisplay
                ref={invoiceDisplayRef}
                invoice={currentInvoice}
                onNewInvoice={handleNewInvoice}
              />
            )}
            {activeTab === 'history' && hasPermission('view_invoices') && (
              <ServiceHistory
                invoices={invoices}
                onInvoiceSelect={(invoice) => {
                  setCurrentInvoice(invoice);
                  setActiveTab('invoice');
                }}
              />
            )}
            {activeTab === 'employees' && hasPermission('admin') && (
              <EmployeeManagement
                employees={employees}
                onEmployeesUpdate={setEmployees}
                currentUser={user}
              />
            )}
            {activeTab === 'detailing' && hasPermission('admin') && (
              <Detailing onNavigate={setActiveTab} currentUser={user} />
            )}
            {activeTab === 'billingModule' && hasPermission('admin') && (
              <BillingPage />
            )}
            {activeTab === 'billingEvaluation' && hasPermission('admin') && (
              <BillingEvaluation />
            )}
            {activeTab === 'manager' && user.role === 'Manager' && hasPermission('manage_manager') && (
              <ManagerSection
                employees={employees}
                onEmployeesUpdate={setEmployees}
                invoices={invoices}
                onInvoiceGenerated={handleInvoiceGenerated}
                onMarkCollected={handleMarkCollected}
                currentUser={user}
              />
            )}
          </div>
        </main>
      </div>
      {user?.role === 'Service Provider' && (
        <FridayAssistant user={user} billingApi={fridayBillingApi} invoiceApi={fridayInvoiceApi} />
      )}
    </div>
  );
}

export default App;