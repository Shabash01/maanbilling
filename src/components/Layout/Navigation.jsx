import React, { useState } from 'react';
import './Navigation.css';

const Navigation = ({ currentUser, activeTab, onTabChange, onLogout }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Define accessible tabs based on user role
  const getAccessibleTabs = () => {
    const allTabs = {
      billing: '💳 Billing',
      invoice: '🧾 Invoice',
      history: '📋 Service History',
      employees: '👥 Employees',
      'employee-profiles': '👤 Profiles',
      detailing: '🚗 Detailing',
      investment: '💰 Investment',
      expense: '📊 Expense',
      chart: '📈 Analytics',
      profile: '👤 Profile'
    };

    if (currentUser?.role === 'admin') {
      return allTabs;
    }

    // Employee restricted access
    const restrictedTabs = ['history', 'employees', 'employee-profiles'];
    return Object.fromEntries(
      Object.entries(allTabs).filter(([key]) => !restrictedTabs.includes(key))
    );
  };

  const accessibleTabs = getAccessibleTabs();

  return (
    <nav className="navigation">
      <div className="nav-header">
        <div className="nav-brand">
          <h2>💧 Maan Water Service</h2>
          {currentUser && (
            <span className="user-role">{currentUser.role}</span>
          )}
        </div>
        
        <button 
          className="menu-toggle"
          onClick={() => setIsMenuOpen(!isMenuOpen)}
        >
          ☰
        </button>
      </div>

      {currentUser && (
        <div className={`nav-content ${isMenuOpen ? 'open' : ''}`}>
          <div className="nav-tabs">
            {Object.entries(accessibleTabs).map(([key, label]) => (
              <button
                key={key}
                className={`nav-tab ${activeTab === key ? 'active' : ''}`}
                onClick={() => {
                  onTabChange(key);
                  setIsMenuOpen(false);
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="nav-user">
            <div className="user-info">
              <span className="username">Welcome, {currentUser.username}</span>
            </div>
            <button onClick={onLogout} className="logout-btn">
              🚪 Logout
            </button>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navigation;