import React, { useState } from 'react';
import { format } from 'date-fns';
import { getVehicleTypeById } from '../config/vehicleTypes';
import { getEmployeeById } from '../config/employees';
import EmployeeImage from './EmployeeImage';
import CustomDropdown from './CustomDropdown'; // ADDED: Import CustomDropdown
import './ServiceHistory.css';

function ServiceHistory({ invoices, onInvoiceSelect }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('date');
  const [sortOrder, setSortOrder] = useState('desc');

  // ADDED: Sort options for CustomDropdown
  const sortOptions = [
    { value: 'date', label: 'Date' },
    { value: 'customer', label: 'Customer' },
    { value: 'total', label: 'Total' }
  ];

  const historyInvoices = (Array.isArray(invoices) ? invoices : []).map(invoice => ({
    ...invoice,
    id: String(invoice.id || ''),
    date: invoice.date || invoice.createdAt || new Date().toISOString(),
    customer: {
      ...(invoice.customer || {}),
      name: String(invoice.customer?.name || invoice.customerName || ''),
      phone: String(invoice.customer?.phone || invoice.phone || ''),
      email: String(invoice.customer?.email || invoice.email || '')
    },
    vehicle: {
      ...(invoice.vehicle || {}),
      type: invoice.vehicle?.type || invoice.vehicleTypeId || invoice.vehicleType || '',
      typeName: invoice.vehicle?.typeName || invoice.vehicleTypeName || invoice.vehicleType || '',
      license: invoice.vehicle?.license || invoice.licensePlate || ''
    },
    employee: invoice.employee ? {
      ...invoice.employee,
      name: String(invoice.employee.name || ''),
      tips: Number(invoice.employee.tips) || 0
    } : null,
    items: Array.isArray(invoice.items) ? invoice.items.map(item => ({
      ...item,
      serviceName: String(item?.serviceName || item?.name || '')
    })) : [],
    employees: Array.isArray(invoice.employees)
      ? invoice.employees.map(employee => ({
        ...employee,
        name: String(employee?.name || ''),
        tips: Number(employee?.tips) || 0
      }))
      : [],
    total: Number(invoice.total) || 0
  }));

  const filteredInvoices = historyInvoices
    .filter(invoice => {
      const searchLower = searchTerm.toLowerCase();
      return (
        invoice.customer.name.toLowerCase().includes(searchLower) ||
        invoice.customer.phone?.toLowerCase().includes(searchLower) ||
        invoice.customer.email?.toLowerCase().includes(searchLower) ||
        invoice.vehicle.license?.toLowerCase().includes(searchLower) ||
        invoice.id.includes(searchLower) ||
        String(invoice.employee?.name || '').toLowerCase().includes(searchLower) ||
        invoice.employees.some(emp => emp.name.toLowerCase().includes(searchLower))
      );
    })
    .sort((a, b) => {
      let comparison = 0;
      
      switch (sortBy) {
        case 'date':
          comparison = new Date(a.date) - new Date(b.date);
          break;
        case 'customer':
          comparison = a.customer.name.localeCompare(b.customer.name);
          break;
        case 'total':
          comparison = a.total - b.total;
          break;
        default:
          comparison = 0;
      }
      
      return sortOrder === 'asc' ? comparison : -comparison;
    });

  const totalRevenue = historyInvoices.reduce((sum, invoice) => sum + invoice.total, 0);
  const totalInvoices = historyInvoices.length;

  // Style for consistent image sizing
  const imageStyle = {
    width: '35px',
    height: '35px',
    minWidth: '35px',
    minHeight: '35px',
    borderRadius: '50%',
    objectFit: 'cover',
    border: '2px solid #667eea'
  };

  return (
    <div className="service-history">
      <div className="history-header">
        <h2>📊 Service History</h2>
        <div className="stats">
          <div className="stat-card">
            <span className="stat-label">Total Invoices</span>
            <span className="stat-value">{totalInvoices}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Total Revenue</span>
            <span className="stat-value">₹{totalRevenue.toFixed(2)}</span>
          </div>
        </div>
      </div>

      <div className="history-controls">
        <div className="search-box">
          <input
            type="text"
            placeholder="Search customers, vehicles, invoices..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="sort-controls">
          <label>Sort by:</label>
          <CustomDropdown
            options={sortOptions}
            value={sortBy}
            onChange={setSortBy}
            placeholder="Select sort option"
            className="sort-dropdown"
          />
          <button
            onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
            className="sort-order-btn"
            aria-label={`Sort ${sortOrder === 'asc' ? 'descending' : 'ascending'}`}
          >
            {sortOrder === 'asc' ? '↑' : '↓'}
          </button>
        </div>
      </div>

      {filteredInvoices.length === 0 ? (
        <div className="empty-state">
          {historyInvoices.length === 0 ? (
            <>
              <p>No invoices yet.</p>
              <p>Create your first invoice to get started!</p>
            </>
          ) : (
            <>
              <p>No invoices found matching your search.</p>
              <button onClick={() => setSearchTerm('')}>Clear Search</button>
            </>
          )}
        </div>
      ) : (
        <div className="invoices-list">
          {filteredInvoices.map(invoice => {
            const vehicleType = getVehicleTypeById(invoice.vehicle.type);
            return (
              <div
                key={invoice.id}
                className="invoice-card"
                onClick={() => onInvoiceSelect(invoice)}
              >
                <div className="invoice-card-header">
                  <div className="invoice-card-id">
                    <strong>Invoice #{invoice.id}</strong>
                    <span className="invoice-date">
                      {Number.isNaN(new Date(invoice.date).getTime())
                        ? 'Date unavailable'
                        : format(new Date(invoice.date), 'MMM dd, yyyy')}
                    </span>
                  </div>
                  <div className="invoice-card-total">
                    ₹{invoice.total.toFixed(2)}
                  </div>
                </div>
                <div className="invoice-card-body">
                  <div className="invoice-card-info">
                    <p>
                      <strong>Customer:</strong> {invoice.customer.name}
                    </p>
                    <p>
                      <strong>Vehicle:</strong> {vehicleType?.icon} {vehicleType?.name}
                      {invoice.vehicle.license && ` (${invoice.vehicle.license})`}
                    </p>
                    <p>
                      <strong>Services:</strong> {invoice.items.length} service(s)
                    </p>
                    {(invoice.employees || invoice.employee) && (
                      <div className="invoice-employees">
                        <strong>Employee{invoice.employees ? 's' : ''}:</strong>
                        <div className="employees-list-inline">
                          {invoice.employees 
                            ? invoice.employees.map((emp, idx) => {
                                const employeeData = getEmployeeById(emp.id);
                                return (
                                  <div key={idx} className="employee-item">
                                    {employeeData && (
                                      <EmployeeImage
                                        basePath={employeeData.profilePic}
                                        alt={emp.name}
                                        className="employee-profile-pic-tiny"
                                        placeholderClassName="employee-avatar-placeholder-tiny"
                                        placeholderText={emp.name.charAt(0)}
                                        style={imageStyle}
                                      />
                                    )}
                                    <span>{emp.name} (₹{(Number(emp.tips) || 0).toFixed(2)})</span>
                                  </div>
                                );
                              })
                            : (
                              <div className="employee-item">
                                {(() => {
                                  const employeeData = getEmployeeById(invoice.employee.id);
                                  return (
                                    <>
                                      {employeeData && (
                                        <EmployeeImage
                                          basePath={employeeData.profilePic}
                                          alt={invoice.employee.name}
                                          className="employee-profile-pic-tiny"
                                          placeholderClassName="employee-avatar-placeholder-tiny"
                                          placeholderText={invoice.employee.name.charAt(0)}
                                          style={imageStyle}
                                        />
                                      )}
                                      <span>
                                        {invoice.employee.name}
                                        {Number(invoice.tips) > 0 && (
                                          <span className="tips-badge"> Tips: ₹{Number(invoice.tips).toFixed(2)}</span>
                                        )}
                                      </span>
                                    </>
                                  );
                                })()}
                              </div>
                            )}
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="invoice-card-services">
                    {invoice.items.slice(0, 3).map((item, index) => (
                      <span key={index} className="service-tag">
                        {item.serviceName}
                      </span>
                    ))}
                    {invoice.items.length > 3 && (
                      <span className="service-tag more">
                        +{invoice.items.length - 3} more
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default ServiceHistory;