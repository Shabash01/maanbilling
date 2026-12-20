import React, { useState, useEffect } from 'react';
import googleSheetsService from '../../services/googleSheetsService';
import './BillingPage.css';

// Custom Dropdown Component
const CustomDropdown = ({ options, value, onChange, placeholder, disabled = false }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = React.useRef(null);

  const selectedOption = options.find(option => option.value === value);

  const handleSelect = (optionValue) => {
    onChange(optionValue);
    setIsOpen(false);
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className={`custom-dropdown ${isOpen ? 'open' : ''} ${disabled ? 'disabled' : ''}`} ref={dropdownRef}>
      <div
        className="dropdown-header"
        onClick={() => !disabled && setIsOpen(!isOpen)}
      >
        <span className="dropdown-selected">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <span className="dropdown-arrow">▼</span>
      </div>

      {isOpen && (
        <div className="dropdown-list">
          {options.map(option => (
            <div
              key={option.value}
              className={`dropdown-item ${value === option.value ? 'selected' : ''}`}
              onClick={() => handleSelect(option.value)}
            >
              <span className="dropdown-item-label">
                {option.label}
              </span>
              {value === option.value && (
                <span className="dropdown-check">✓</span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

function BillingPage() {
  const [heldInvoices, setHeldInvoices] = useState([]);
  const [collectedInvoices, setCollectedInvoices] = useState([]);
  const [filteredInvoices, setFilteredInvoices] = useState([]);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [selectedInvoices, setSelectedInvoices] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [activeTab, setActiveTab] = useState('held'); // 'held' or 'collected'
  const [loadError, setLoadError] = useState('');

  // Status options for dropdown
  const statusOptions = [
    { value: 'all', label: 'All Status' },
    { value: 'held', label: '⏳ Held' },
    { value: 'collected', label: '✅ Collected' }
  ];

  // Load invoices from localStorage
  useEffect(() => {
    loadInvoices();
  }, []);

  // Filter invoices when search term or status filter changes
  useEffect(() => {
    filterInvoices();
  }, [heldInvoices, searchTerm, statusFilter]);

  const loadInvoices = async () => {
    try {
      const allInvoices = await googleSheetsService.getHeldInvoices();
      const companyInvoices = allInvoices.filter(invoice =>
        invoice.customer && invoice.customer.company && invoice.customer.company.name
      );
      setHeldInvoices(companyInvoices);
      setLoadError('');

      // Load collected invoices
      const savedCollected = localStorage.getItem('collectedInvoices');
      if (savedCollected) {
        setCollectedInvoices(JSON.parse(savedCollected));
      }
    } catch (error) {
      console.error('Error loading invoices:', error);
      const localHeldInvoices = JSON.parse(localStorage.getItem('heldInvoices') || '[]');
      setHeldInvoices(localHeldInvoices.filter(invoice =>
        invoice.customer && invoice.customer.company && invoice.customer.company.name
      ));
      setLoadError(error.message || 'Unable to load invoices from Google Sheets.');
    }
  };

  const filterInvoices = () => {
    let filtered = heldInvoices;

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(invoice =>
        invoice.customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (invoice.customer.company && invoice.customer.company.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        invoice.id.toString().includes(searchTerm)
      );
    }

    // Apply status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(invoice => invoice.status === statusFilter);
    }

    setFilteredInvoices(filtered);
  };

  // Bulk Actions
  const handleBulkSend = () => {
    if (selectedInvoices.length === 0) {
      alert('Please select invoices to send');
      return;
    }
    alert(`📤 Ready to send ${selectedInvoices.length} invoices\n\nThis will send invoices to all selected customers.`);
  };

  const handleBulkCollect = () => {
    if (selectedInvoices.length === 0) {
      alert('Please select invoices to collect payment');
      return;
    }

    // Collect payment for all selected invoices
    selectedInvoices.forEach(invoice => {
      handleCollectPayment(invoice);
    });

    const totalAmount = selectedInvoices.reduce((sum, inv) => sum + inv.total, 0);
    alert(`✅ Payment collected for ${selectedInvoices.length} invoices\n\nTotal Amount: ₹${totalAmount.toFixed(2)}`);
    setSelectedInvoices([]);
  };

  const handleBulkDownload = () => {
    if (selectedInvoices.length === 0) {
      alert('Please select invoices to download');
      return;
    }

    selectedInvoices.forEach(invoice => {
      handleDownloadPDF(invoice);
    });

    setTimeout(() => {
      alert(`📄 Downloaded ${selectedInvoices.length} invoices as PDF`);
    }, 1000);
  };

  const handleSelectAll = (e) => {
    if (activeTab === 'held') {
      if (e.target.checked) {
        setSelectedInvoices(filteredInvoices);
      } else {
        setSelectedInvoices([]);
      }
    }
  };

  const handleSelectInvoice = (invoice, checked) => {
    if (activeTab === 'held') {
      if (checked) {
        setSelectedInvoices(prev => [...prev, invoice]);
      } else {
        setSelectedInvoices(prev => prev.filter(inv => inv.id !== invoice.id));
      }
    }
  };

  // Handle collection and move to collected invoices
  const handleCollectPayment = (invoice) => {
    // Create collected invoice object
    const collectedInvoice = {
      ...invoice,
      status: 'collected',
      collectedAmount: invoice.total,
      collectionDate: new Date().toISOString().split('T')[0],
      collectedBy: 'Admin',
      collectionTimestamp: new Date().toISOString()
    };

    // Remove from held invoices
    const updatedHeldInvoices = heldInvoices.filter(inv => inv.id !== invoice.id);
    setHeldInvoices(updatedHeldInvoices);
    localStorage.setItem('heldInvoices', JSON.stringify(updatedHeldInvoices));

    // Sync held invoices update
    googleSheetsService.saveHeldInvoices(updatedHeldInvoices);

    // Add to collected invoices
    const updatedCollectedInvoices = [...collectedInvoices, collectedInvoice];
    setCollectedInvoices(updatedCollectedInvoices);
    localStorage.setItem('collectedInvoices', JSON.stringify(updatedCollectedInvoices));

    // Sync collected invoices update
    googleSheetsService.saveCollectedInvoices(updatedCollectedInvoices);

    // Also update the main service invoices storage
    const serviceInvoices = JSON.parse(localStorage.getItem('maanWaterServiceInvoices')) || [];
    const updatedServiceInvoices = serviceInvoices.map(inv =>
      inv.id === invoice.id ? collectedInvoice : inv
    );
    localStorage.setItem('maanWaterServiceInvoices', JSON.stringify(updatedServiceInvoices));

    // Keep the Invoices page and Service History in sync with the payment status
    googleSheetsService.saveInvoice(collectedInvoice);
  };

  // PDF Download Functionality
  const handleDownloadPDF = (invoice) => {
    const printContent = generatePrintableContent(invoice);

    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Invoice #${invoice.id}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; color: #333; }
          .invoice-header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #333; padding-bottom: 20px; }
          .invoice-header h1 { color: #2c3e50; margin: 0; }
          .invoice-header p { color: #7f8c8d; margin: 5px 0; }
          .invoice-info { margin-bottom: 20px; }
          .detail-section { margin-bottom: 25px; }
          .detail-section h3 { color: #2c3e50; border-bottom: 1px solid #ddd; padding-bottom: 5px; }
          table { width: 100%; border-collapse: collapse; margin: 20px 0; }
          th, td { border: 1px solid #ddd; padding: 12px; text-align: left; }
          th { background-color: #f8f9fa; font-weight: bold; }
          .summary-row { display: flex; justify-content: space-between; margin: 8px 0; padding: 8px 0; border-bottom: 1px solid #eee; }
          .total { font-weight: bold; font-size: 1.1em; border-top: 2px solid #333; margin-top: 10px; }
          .discount { color: #e74c3c; }
          .footer { text-align: center; margin-top: 40px; color: #7f8c8d; font-style: italic; }
          .signature-section { margin-top: 30px; text-align: center; }
          .signature-image { max-width: 300px; border: 1px solid #ddd; margin: 10px 0; }
          @media print { body { margin: 0; } .no-print { display: none; } }
        </style>
      </head>
      <body>
        ${printContent}
        <div class="footer">
          <p>Thank you for your business!</p>
          <p>This is a computer-generated invoice.</p>
        </div>
        <br>
        <div class="no-print" style="text-align: center; margin-top: 20px;">
          <button onclick="window.print()" style="padding: 10px 20px; background: #3498db; color: white; border: none; border-radius: 5px; cursor: pointer;">
            🖨️ Print Invoice
          </button>
          <button onclick="window.close()" style="padding: 10px 20px; background: #95a5a6; color: white; border: none; border-radius: 5px; cursor: pointer; margin-left: 10px;">
            Close Window
          </button>
        </div>
      </body>
      </html>
    `);

    printWindow.document.close();
    printWindow.focus();

    setTimeout(() => {
      printWindow.print();
    }, 500);
  };

  const generatePrintableContent = (invoice) => {
    const vehicleType = invoice.vehicle.typeName;
    const heldDate = invoice.heldDate ? new Date(invoice.heldDate).toLocaleDateString() : 'N/A';
    const status = invoice.status === 'collected' ? 'PAID' : 'PENDING';

    return `
      <div class="invoice-header">
        <h1>MAAN WATER SERVICE STATION</h1>
        <p>Professional Vehicle Cleaning Services</p>
        <h2>BILLING INVOICE</h2>
      </div>

      <div class="invoice-info">
        <div style="display: flex; justify-content: space-between;">
          <div>
            <p><strong>Invoice #:</strong> ${invoice.id}</p>
            <p><strong>Date:</strong> ${new Date(invoice.date).toLocaleDateString()}</p>
            <p><strong>Held Date:</strong> ${heldDate}</p>
          </div>
          <div>
            <p><strong>Status:</strong> ${status}</p>
            ${invoice.collectionDate ? `<p><strong>Collection Date:</strong> ${new Date(invoice.collectionDate).toLocaleDateString()}</p>` : ''}
          </div>
        </div>
      </div>

      <div class="detail-section">
        <h3>Customer Information</h3>
        <p><strong>Name:</strong> ${invoice.customer.name}</p>
        ${invoice.customer.company ? `<p><strong>Company:</strong> ${invoice.customer.company.name}</p>` : ''}
        ${invoice.customer.phone ? `<p><strong>Phone:</strong> ${invoice.customer.phone}</p>` : ''}
        ${invoice.customer.email ? `<p><strong>Email:</strong> ${invoice.customer.email}</p>` : ''}
      </div>

      <div class="detail-section">
        <h3>Vehicle Information</h3>
        <p><strong>Type:</strong> ${vehicleType}</p>
        ${invoice.vehicle.subtypeName ? `<p><strong>Sub Type:</strong> ${invoice.vehicle.subtypeName}</p>` : ''}
        ${invoice.vehicle.license ? `<p><strong>License Plate:</strong> ${invoice.vehicle.license}</p>` : ''}
      </div>

      <div class="detail-section">
        <h3>Services Provided</h3>
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Service</th>
              <th>Price (₹)</th>
            </tr>
          </thead>
          <tbody>
            ${invoice.items.map((item, index) => `
              <tr>
                <td>${index + 1}</td>
                <td>${item.serviceName}</td>
                <td>₹${item.price.toFixed(2)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      <div class="detail-section">
        <h3>Payment Summary</h3>
        <div style="max-width: 400px; margin: 0 auto;">
          <div class="summary-row">
            <span>Subtotal:</span>
            <span>₹${invoice.subtotal.toFixed(2)}</span>
          </div>
          ${invoice.tips > 0 ? `
            <div class="summary-row">
              <span>Tips:</span>
              <span>₹${invoice.tips.toFixed(2)}</span>
            </div>
          ` : ''}
          ${invoice.additionalCharge > 0 ? `
            <div class="summary-row">
              <span>Additional Charge:</span>
              <span>₹${invoice.additionalCharge.toFixed(2)}</span>
            </div>
          ` : ''}
          ${invoice.discount > 0 ? `
            <div class="summary-row discount">
              <span>Discount:</span>
              <span>-₹${invoice.discount.toFixed(2)}</span>
            </div>
          ` : ''}
          <div class="summary-row total">
            <span>TOTAL AMOUNT:</span>
            <span>₹${invoice.total.toFixed(2)}</span>
          </div>
          ${invoice.collectedAmount ? `
            <div class="summary-row">
              <span>Collected Amount:</span>
              <span>₹${invoice.collectedAmount.toFixed(2)}</span>
            </div>
          ` : ''}
        </div>
      </div>

      ${invoice.signature ? `
        <div class="signature-section">
          <h3>Customer Signature</h3>
          <img src="${invoice.signature}" alt="Customer Signature" class="signature-image" />
        </div>
      ` : ''}
    `;
  };

  const handleViewInvoice = (invoice) => {
    setSelectedInvoice(invoice);
    setShowInvoiceModal(true);
  };

  const closeInvoiceModal = () => {
    setShowInvoiceModal(false);
    setSelectedInvoice(null);
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'held':
        return <span className="status-badge held">⏳ Held</span>;
      case 'collected':
        return <span className="status-badge collected">✅ Collected</span>;
      default:
        return <span className="status-badge unknown">❓ Unknown</span>;
    }
  };

  const getTotalHeldAmount = () => {
    return heldInvoices.reduce((sum, inv) => sum + inv.total, 0);
  };

  const getTotalCollectedAmount = () => {
    return collectedInvoices.reduce((sum, inv) => sum + inv.total, 0);
  };

  const getLastSentInfo = (invoice) => {
    if (!invoice.lastSent) return null;

    return (
      <div className="sent-info">
        <small>
          Last sent: {new Date(invoice.lastSent).toLocaleDateString()}
          {invoice.sentVia && ` via ${invoice.sentVia}`}
          {invoice.sentCount > 1 && ` (${invoice.sentCount} times)`}
        </small>
      </div>
    );
  };

  // Render signature in table
  const renderSignature = (invoice) => {
    if (!invoice.signature) {
      return <span className="no-signature">No Signature</span>;
    }

    return (
      <div className="signature-preview-small">
        <img
          src={invoice.signature}
          alt="Customer Signature"
          className="signature-thumbnail"
          title="Click to view signature"
        />
      </div>
    );
  };

  const currentInvoices = activeTab === 'held' ? filteredInvoices : collectedInvoices;

  return (
    <div className="billing-page">
      <div className="billing-header">
        <h1>🏢 Billing Management</h1>
        <p>Manage company invoices and payment collections</p>
        {loadError && <p className="error-message" role="alert">{loadError}</p>}
      </div>

      {/* Statistics Cards */}
      <div className="stats-container">
        <div className="stat-card">
          <div className="stat-icon">📋</div>
          <div className="stat-info">
            <h3>{heldInvoices.length}</h3>
            <p>Held Invoices</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">💰</div>
          <div className="stat-info">
            <h3>₹{getTotalHeldAmount().toFixed(2)}</h3>
            <p>Pending Amount</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">✅</div>
          <div className="stat-info">
            <h3>{collectedInvoices.length}</h3>
            <p>Collected Invoices</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">💵</div>
          <div className="stat-info">
            <h3>₹{getTotalCollectedAmount().toFixed(2)}</h3>
            <p>Collected Amount</p>
          </div>
        </div>
      </div>

      {/* Tabs for Held vs Collected */}
      <div className="billing-tabs">
        <button
          className={`tab-btn ${activeTab === 'held' ? 'active' : ''}`}
          onClick={() => setActiveTab('held')}
        >
          ⏳ Held Bills ({heldInvoices.length})
        </button>
        <button
          className={`tab-btn ${activeTab === 'collected' ? 'active' : ''}`}
          onClick={() => setActiveTab('collected')}
        >
          ✅ Collected Bills ({collectedInvoices.length})
        </button>
      </div>

      {/* Filters and Search - Only show for held bills */}
      {activeTab === 'held' && (
        <div className="billing-filters">

          <div className="search-box">
            <input
              type="text"
              placeholder="Search by customer name, company, or invoice ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
          </div>

          <div className="filter-group">
            <label>Status:</label>
            <CustomDropdown
              options={statusOptions}
              value={statusFilter}
              onChange={setStatusFilter}
              placeholder="Select Status"
            />
          </div>
        </div>
      )}

      {/* Bulk Action Buttons - Only for held bills */}
      {activeTab === 'held' && (
        <div className="bulk-actions-section">
          <div className="bulk-actions-header">
            <h3>Invoice Actions</h3>
            <div className="selection-info">
              {selectedInvoices.length > 0 && (
                <span className="selected-count">
                  {selectedInvoices.length} invoice(s) selected
                </span>
              )}
            </div>
          </div>

          <div className="bulk-action-buttons">
            <button
              onClick={handleBulkDownload}
              className="bulk-action-btn pdf-btn"
              disabled={selectedInvoices.length === 0}
              title="Download selected invoices as PDF"
            >
              📄 Download PDF
            </button>

            <button
              onClick={handleBulkSend}
              className="bulk-action-btn send-btn"
              disabled={selectedInvoices.length === 0}
              title="Send selected invoices to customers"
            >
              📤 Send Invoices
            </button>

            <button
              onClick={handleBulkCollect}
              className="bulk-action-btn collect-btn"
              disabled={selectedInvoices.length === 0}
              title="Collect payment for selected invoices"
            >
              💰 Collect Payments
            </button>
          </div>
        </div>
      )}

      {/* Invoices Table */}
      <div className="invoices-table-container">
        {currentInvoices.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              {activeTab === 'held' ? '⏳' : '✅'}
            </div>
            <h3>
              {activeTab === 'held' ? 'No Held Invoices' : 'No Collected Invoices'}
            </h3>
            <p>
              {activeTab === 'held'
                ? 'Company invoices held from the Current Invoice page will appear here.'
                : 'Collected payments will appear here.'
              }
            </p>
          </div>
        ) : (
          <table className={`invoices-table ${activeTab === 'collected' ? 'collected-view' : ''}`}>
            <thead>
              <tr>
                {activeTab === 'held' && (
                  <th>
                    <input
                      type="checkbox"
                      onChange={handleSelectAll}
                      checked={selectedInvoices.length === currentInvoices.length && currentInvoices.length > 0}
                    />
                  </th>
                )}
                <th>Invoice ID</th>
                <th>Customer</th>
                <th>Company</th>
                <th>Vehicle</th>
                <th>Amount</th>
                <th>Signature</th>
                <th>{activeTab === 'held' ? 'Held Date' : 'Collected Date'}</th>
                {/* Status column only for held bills */}
                {activeTab === 'held' && <th>Status</th>}
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {currentInvoices.map((invoice) => (
                <tr key={invoice.id} className={`invoice-row ${activeTab === 'collected' ? 'collected' : ''}`}>
                  {activeTab === 'held' && (
                    <td>
                      <input
                        type="checkbox"
                        checked={selectedInvoices.some(inv => inv.id === invoice.id)}
                        onChange={(e) => handleSelectInvoice(invoice, e.target.checked)}
                      />
                    </td>
                  )}
                  <td className="invoice-id">#{invoice.id}</td>
                  <td className="customer-info">
                    <strong>{invoice.customer.name}</strong>
                    {invoice.customer.phone && <div className="customer-phone">{invoice.customer.phone}</div>}
                    {getLastSentInfo(invoice)}
                  </td>
                  <td className="company-info">
                    <strong>{invoice.customer.company?.name || 'No Company'}</strong>
                  </td>
                  <td className="vehicle-info">
                    {invoice.vehicle.typeName}
                    {invoice.vehicle.license && <div className="vehicle-license">{invoice.vehicle.license}</div>}
                  </td>
                  <td className={`amount ${activeTab === 'collected' ? 'collected-amount' : ''}`}>
                    ₹{invoice.total.toFixed(2)}
                  </td>
                  <td className="signature-cell">
                    {renderSignature(invoice)}
                  </td>
                  <td className="date-info">
                    {activeTab === 'held'
                      ? (invoice.heldDate ? new Date(invoice.heldDate).toLocaleDateString() : 'N/A')
                      : (invoice.collectionDate ? new Date(invoice.collectionDate).toLocaleDateString() : 'N/A')
                    }
                  </td>
                  {/* Status cell only for held bills */}
                  {activeTab === 'held' && (
                    <td className="status-cell">
                      {getStatusBadge(invoice.status)}
                    </td>
                  )}
                  <td className="quick-actions-cell">
                    <button
                      onClick={() => handleViewInvoice(invoice)}
                      className="quick-action-btn view-btn"
                      title="View Invoice Details"
                    >
                      👁️
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Invoice Detail Modal */}
      {showInvoiceModal && selectedInvoice && (
        <div className="modal-overlay">
          <div className="invoice-detail-modal">
            <div className="modal-header">
              <h3>Invoice Details - #{selectedInvoice.id}</h3>
              <button
                className="close-btn"
                onClick={closeInvoiceModal}
                title="Close"
              >
                ×
              </button>
            </div>
            <div className="modal-content">
              <div className="invoice-detail-sections">
                <div className="detail-section">
                  <h4>Customer Information</h4>
                  <p><strong>Name:</strong> {selectedInvoice.customer.name}</p>
                  {selectedInvoice.customer.company && (
                    <p><strong>Company:</strong> {selectedInvoice.customer.company.name}</p>
                  )}
                  {selectedInvoice.customer.phone && (
                    <p><strong>Phone:</strong> {selectedInvoice.customer.phone}</p>
                  )}
                  {selectedInvoice.customer.email && (
                    <p><strong>Email:</strong> {selectedInvoice.customer.email}</p>
                  )}
                </div>

                <div className="detail-section">
                  <h4>Vehicle Information</h4>
                  <p><strong>Type:</strong> {selectedInvoice.vehicle.typeName}</p>
                  {selectedInvoice.vehicle.subtypeName && (
                    <p><strong>Sub Type:</strong> {selectedInvoice.vehicle.subtypeName}</p>
                  )}
                  {selectedInvoice.vehicle.license && (
                    <p><strong>License Plate:</strong> {selectedInvoice.vehicle.license}</p>
                  )}
                </div>

                <div className="detail-section">
                  <h4>Services Provided</h4>
                  <div className="services-list">
                    {selectedInvoice.items.map((item, index) => (
                      <div key={index} className="service-item">
                        <span>{item.serviceName}</span>
                        <span>₹{item.price.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="detail-section">
                  <h4>Payment Summary</h4>
                  <div className="payment-summary">
                    <div className="summary-row">
                      <span>Subtotal:</span>
                      <span>₹{selectedInvoice.subtotal.toFixed(2)}</span>
                    </div>
                    {selectedInvoice.tips > 0 && (
                      <div className="summary-row">
                        <span>Tips:</span>
                        <span>₹{selectedInvoice.tips.toFixed(2)}</span>
                      </div>
                    )}
                    {selectedInvoice.additionalCharge > 0 && (
                      <div className="summary-row">
                        <span>Additional Charge:</span>
                        <span>₹{selectedInvoice.additionalCharge.toFixed(2)}</span>
                      </div>
                    )}
                    {selectedInvoice.discount > 0 && (
                      <div className="summary-row discount">
                        <span>Discount:</span>
                        <span>-₹{selectedInvoice.discount.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="summary-row total">
                      <span>TOTAL AMOUNT:</span>
                      <span>₹{selectedInvoice.total.toFixed(2)}</span>
                    </div>
                    {selectedInvoice.collectedAmount && (
                      <div className="summary-row">
                        <span>Collected Amount:</span>
                        <span>₹{selectedInvoice.collectedAmount.toFixed(2)}</span>
                      </div>
                    )}
                  </div>
                </div>

                {selectedInvoice.notes && (
                  <div className="detail-section">
                    <h4>Notes</h4>
                    <p>{selectedInvoice.notes}</p>
                  </div>
                )}

                {/* Signature in modal */}
                {selectedInvoice.signature && (
                  <div className="detail-section">
                    <h4>Customer Signature</h4>
                    <div className="signature-preview-modal">
                      <img
                        src={selectedInvoice.signature}
                        alt="Customer Signature"
                        className="signature-image-modal"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="modal-actions">
              <button
                onClick={() => handleDownloadPDF(selectedInvoice)}
                className="action-btn pdf-btn"
              >
                📄 Download PDF
              </button>
              {selectedInvoice.status === 'held' && (
                <button
                  onClick={() => handleCollectPayment(selectedInvoice)}
                  className="action-btn collect-btn"
                >
                  💰 Collect Payment
                </button>
              )}
              <button
                onClick={closeInvoiceModal}
                className="cancel-btn"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default BillingPage;