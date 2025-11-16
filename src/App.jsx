import React, { useState, useEffect } from 'react';
import BillingForm from './components/BillingForm';  
import InvoiceDisplay from './components/InvoiceDisplay';
import ServiceHistory from './components/ServiceHistory';
import EmployeeManagement from './components/EmployeeManagement';
import Detailing from './components/Detailing';      
import BillingPage from './components/Billing/BillingPage';
import { getAllEmployees } from './config/employees';
import './App.css';

function App() {
  const [invoices, setInvoices] = useState([]);      
  const [currentInvoice, setCurrentInvoice] = useState(null);
  const [activeTab, setActiveTab] = useState('billing');
  const [employees, setEmployees] = useState([]);    
  const [sidebarHovered, setSidebarHovered] = useState(false);

  useEffect(() => {
    // Load invoices from localStorage
    const savedInvoices = localStorage.getItem('maanWaterServiceInvoices');
    if (savedInvoices) {
      setInvoices(JSON.parse(savedInvoices));        
    }

    // Load employees from localStorage or use defaults
    const savedEmployees = localStorage.getItem('maanWaterServiceEmployees');
    if (savedEmployees) {
      setEmployees(JSON.parse(savedEmployees));      
    } else {
      const defaultEmployees = getAllEmployees();    
      setEmployees(defaultEmployees);
      localStorage.setItem('maanWaterServiceEmployees', JSON.stringify(defaultEmployees));
    }
  }, []);

  const handleInvoiceGenerated = (invoice) => {      
    const newInvoices = [...invoices, invoice];      
    setInvoices(newInvoices);
    setCurrentInvoice(invoice);
    localStorage.setItem('maanWaterServiceInvoices', JSON.stringify(newInvoices));
    setActiveTab('invoice');
  };

  const handleNewInvoice = () => {
    setCurrentInvoice(null);
    setActiveTab('billing');
  };

  const handleSidebarMouseEnter = () => {
    setSidebarHovered(true);
  };

  const handleSidebarMouseLeave = () => {
    setSidebarHovered(false);
  };

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-content">
          <div className="header-left">
            <img src="/logo.png" alt="Maan Water Service Station Logo" className="app-logo" />
            <div className="header-text">
              <h1>Maan Water Service Station</h1>      
              <p className="header-subtitle">Business Management System</p>        
            </div>
          </div>
        </div>
      </header>

      <div className="app-layout">
        {/* Sidebar Navigation */}
        <aside 
          className={`app-sidebar ${sidebarHovered ? 'expanded' : 'collapsed'}`}
          onMouseEnter={handleSidebarMouseEnter}
          onMouseLeave={handleSidebarMouseLeave}
        >
          <div className="sidebar-content">
            <nav className="sidebar-nav">
              <div className="nav-section">
                <h3 className="nav-section-title">Service Management</h3>
                <button
                  className={`nav-btn ${activeTab === 'billing' ? 'active' : ''}`}
                  onClick={() => setActiveTab('billing')}    
                >
                  <span className="nav-icon">🛠️</span>
                  <span className="nav-text">New Service</span>
                </button>
                <button
                  className={`nav-btn ${activeTab === 'invoice' ? 'active' : ''}`}
                  onClick={() => setActiveTab('invoice')}    
                  disabled={!currentInvoice}
                >
                  <span className="nav-icon">🧾</span>
                  <span className="nav-text">Current Invoice</span>
                </button>
                <button
                  className={`nav-btn ${activeTab === 'history' ? 'active' : ''}`}
                  onClick={() => setActiveTab('history')}    
                >
                  <span className="nav-icon">📊</span>
                  <span className="nav-text">Service History</span>
                </button>
              </div>

              <div className="nav-section">
                <h3 className="nav-section-title">Business Operations</h3>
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
              </div>
            </nav>

            <div className="sidebar-footer">
              <div className="app-version">v1.0.0</div>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="app-main">
          <div className="main-content">
            {activeTab === 'billing' && (
              <BillingForm
                employees={employees}
                onInvoiceGenerated={handleInvoiceGenerated}
              />
            )}
            {activeTab === 'invoice' && currentInvoice && (
              <InvoiceDisplay
                invoice={currentInvoice}
                onNewInvoice={handleNewInvoice}
              />
            )}
            {activeTab === 'history' && (
              <ServiceHistory
                invoices={invoices}
                onInvoiceSelect={(invoice) => {
                  setCurrentInvoice(invoice);
                  setActiveTab('invoice');
                }}
              />
            )}
            {activeTab === 'employees' && (
              <EmployeeManagement
                employees={employees}
                onEmployeesUpdate={setEmployees}
              />
            )}
            {activeTab === 'detailing' && (
              <Detailing />
            )}
            {activeTab === 'billingModule' && (
              <BillingPage />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export default App;