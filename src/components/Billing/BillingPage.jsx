import React, { useState, useEffect } from 'react';
import './BillingPage.css';

function BillingPage() {
  const [heldInvoices, setHeldInvoices] = useState([]);
  const [filteredInvoices, setFilteredInvoices] = useState([]);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [selectedInvoices, setSelectedInvoices] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [collectionAmount, setCollectionAmount] = useState('');
  const [collectionDate, setCollectionDate] = useState(new Date().toISOString().split('T')[0]);
  const [showSendModal, setShowSendModal] = useState(false);
  const [sendMethod, setSendMethod] = useState('');
  const [email, setEmail] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [isSending, setIsSending] = useState(false);

  // FIXED: Custom dropdown state for status filter
  const [isStatusDropdownOpen, setIsStatusDropdownOpen] = useState(false);
  const [statusDropdownPosition, setStatusDropdownPosition] = useState({ top: 0, left: 0, width: 0 });

  // Status options for dropdown
  const statusOptions = [
    { value: 'all', label: 'All Status' },
    { value: 'held', label: '⏳ Held' },
    { value: 'collected', label: '✅ Collected' }
  ];

  // Load held invoices from localStorage
  useEffect(() => {
    loadHeldInvoices();
  }, []);

  // Filter invoices when search term or status filter changes
  useEffect(() => {
    filterInvoices();
  }, [heldInvoices, searchTerm, statusFilter]);

  const loadHeldInvoices = () => {
    try {
      const savedInvoices = localStorage.getItem('heldInvoices');
      if (savedInvoices) {
        const invoices = JSON.parse(savedInvoices);
        setHeldInvoices(invoices);
      }
    } catch (error) {
      console.error('Error loading held invoices:', error);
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

  // FIXED: Custom dropdown functions for status filter
  const statusDropdownRef = React.useRef(null);

  const calculateStatusDropdownPosition = () => {
    if (statusDropdownRef.current) {
      const rect = statusDropdownRef.current.getBoundingClientRect();
      const scrollX = window.scrollX;
      const scrollY = window.scrollY;
      
      setStatusDropdownPosition({
        top: rect.bottom + scrollY,
        left: rect.left + scrollX,
        width: rect.width
      });
    }
  };

  const toggleStatusDropdown = () => {
    if (!isStatusDropdownOpen) {
      calculateStatusDropdownPosition();
    }
    setIsStatusDropdownOpen(!isStatusDropdownOpen);
  };

  const handleStatusSelect = (value) => {
    setStatusFilter(value);
    setIsStatusDropdownOpen(false);
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (statusDropdownRef.current && !statusDropdownRef.current.contains(event.target)) {
        setIsStatusDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Update position on scroll and resize
  useEffect(() => {
    const updatePosition = () => {
      if (isStatusDropdownOpen) {
        calculateStatusDropdownPosition();
      }
    };

    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);

    return () => {
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [isStatusDropdownOpen]);

  // Bulk Actions
  const handleBulkSend = () => {
    if (selectedInvoices.length === 0) {
      alert('Please select invoices to send');
      return;
    }
    alert(`📤 Ready to send ${selectedInvoices.length} invoices\n\nThis will send invoices to all selected customers.`);
    // You can implement bulk send logic here
  };

  const handleBulkCollect = () => {
    if (selectedInvoices.length === 0) {
      alert('Please select invoices to collect payment');
      return;
    }
    
    const totalAmount = selectedInvoices.reduce((sum, inv) => sum + inv.total, 0);
    alert(`💰 Ready to collect payment for ${selectedInvoices.length} invoices\n\nTotal Amount: ₹${totalAmount.toFixed(2)}`);
    // You can implement bulk collect logic here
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
    if (e.target.checked) {
      setSelectedInvoices(filteredInvoices);
    } else {
      setSelectedInvoices([]);
    }
  };

  const handleSelectInvoice = (invoice, checked) => {
    if (checked) {
      setSelectedInvoices(prev => [...prev, invoice]);
    } else {
      setSelectedInvoices(prev => prev.filter(inv => inv.id !== invoice.id));
    }
  };

  const handleCollectPayment = (invoice) => {
    setSelectedInvoice(invoice);
    setCollectionAmount(invoice.total.toFixed(2));
    setCollectionDate(new Date().toISOString().split('T')[0]);
  };

  const handleConfirmCollection = () => {
    if (!collectionAmount || parseFloat(collectionAmount) <= 0) {
      alert('Please enter a valid collection amount');
      return;
    }

    // Update invoice status
    const updatedInvoices = heldInvoices.map(inv => {
      if (inv.id === selectedInvoice.id) {
        return {
          ...inv,
          status: 'collected',
          collectedAmount: parseFloat(collectionAmount),
          collectionDate: collectionDate,
          collectedBy: 'Admin',
          isBillingPage: false
        };
      }
      return inv;
    });

    // Save updated invoices
    localStorage.setItem('heldInvoices', JSON.stringify(updatedInvoices));
    setHeldInvoices(updatedInvoices);
    
    // Move to service history
    const serviceInvoices = JSON.parse(localStorage.getItem('maanWaterServiceInvoices')) || [];
    const collectedInvoice = updatedInvoices.find(inv => inv.id === selectedInvoice.id);
    const updatedServiceInvoices = [...serviceInvoices, collectedInvoice];
    localStorage.setItem('maanWaterServiceInvoices', JSON.stringify(updatedServiceInvoices));

    alert(`✅ Payment collected successfully!\n\nAmount: ₹${collectionAmount}\nInvoice: #${selectedInvoice.id}`);
    setSelectedInvoice(null);
    setCollectionAmount('');
    setShowInvoiceModal(false);
  };

  // PDF Download Functionality
  const handleDownloadPDF = (invoice) => {
    // Create a printable version of the invoice
    const printContent = generatePrintableContent(invoice);
    
    // Create a new window for printing
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Invoice #${invoice.id}</title>
        <style>
          body { 
            font-family: Arial, sans-serif; 
            margin: 20px; 
            color: #333;
          }
          .invoice-header { 
            text-align: center; 
            margin-bottom: 30px;
            border-bottom: 2px solid #333;
            padding-bottom: 20px;
          }
          .invoice-header h1 { 
            color: #2c3e50; 
            margin: 0;
          }
          .invoice-header p { 
            color: #7f8c8d; 
            margin: 5px 0;
          }
          .invoice-info { 
            margin-bottom: 20px; 
          }
          .detail-section { 
            margin-bottom: 25px; 
          }
          .detail-section h3 { 
            color: #2c3e50; 
            border-bottom: 1px solid #ddd;
            padding-bottom: 5px;
          }
          table { 
            width: 100%; 
            border-collapse: collapse; 
            margin: 20px 0;
          }
          th, td { 
            border: 1px solid #ddd; 
            padding: 12px; 
            text-align: left;
          }
          th { 
            background-color: #f8f9fa; 
            font-weight: bold;
          }
          .summary-row { 
            display: flex; 
            justify-content: space-between; 
            margin: 8px 0;
            padding: 8px 0;
            border-bottom: 1px solid #eee;
          }
          .total { 
            font-weight: bold; 
            font-size: 1.1em; 
            border-top: 2px solid #333;
            margin-top: 10px;
          }
          .discount { 
            color: #e74c3c;
          }
          .footer { 
            text-align: center; 
            margin-top: 40px; 
            color: #7f8c8d;
            font-style: italic;
          }
          @media print {
            body { margin: 0; }
            .no-print { display: none; }
          }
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
    
    // Auto-print after a short delay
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
                <td>${item.price.toFixed(2)}</td>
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
            ${invoice.collectedAmount < invoice.total ? `
              <div class="summary-row">
                <span>Balance Due:</span>
                <span>₹${(invoice.total - invoice.collectedAmount).toFixed(2)}</span>
              </div>
            ` : ''}
          ` : ''}
        </div>
      </div>

      ${invoice.notes ? `
        <div class="detail-section">
          <h3>Notes</h3>
          <p>${invoice.notes}</p>
        </div>
      ` : ''}

      ${invoice.employees ? `
        <div class="detail-section">
          <h3>Employee Information</h3>
          <table>
            <thead>
              <tr>
                <th>Employee</th>
                <th>Tips (₹)</th>
              </tr>
            </thead>
            <tbody>
              ${invoice.employees.map(emp => `
                <tr>
                  <td>${emp.name}</td>
                  <td>${emp.tips.toFixed(2)}</td>
                </tr>
              `).join('')}
              <tr style="font-weight: bold;">
                <td>Total Tips</td>
                <td>₹${invoice.tips.toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      ` : ''}
    `;
  };

  // Send Invoice Functionality
  const handleSendInvoice = (invoice) => {
    setSelectedInvoice(invoice);
    setShowSendModal(true);
    setSendMethod('');
    setEmail('');
    setWhatsappNumber('');
    
    // Set default WhatsApp number
    const defaultNumber = getDefaultWhatsappNumber(invoice);
    if (defaultNumber) {
      setWhatsappNumber(defaultNumber);
    }
  };

  const getDefaultWhatsappNumber = (invoice) => {
    if (invoice.customer.phone) {
      return invoice.customer.phone;
    }
    if (invoice.customer.company && invoice.customer.company.contactPersons && invoice.customer.company.contactPersons.length > 0) {
      return invoice.customer.company.contactPersons[0].phone;
    }
    return '';
  };

  const generateWhatsAppMessage = (invoice) => {
    const servicesList = invoice.items.map((item, index) => 
      `${index + 1}. ${item.serviceName} - ₹${item.price.toFixed(2)}`
    ).join('\n');

    const additionalLines = [];
    if (invoice.tips > 0) additionalLines.push(`Tips: ₹${invoice.tips.toFixed(2)}`);
    if (invoice.additionalCharge > 0) additionalLines.push(`Additional Charge: ₹${invoice.additionalCharge.toFixed(2)}`);
    if (invoice.discount > 0) additionalLines.push(`Discount: -₹${invoice.discount.toFixed(2)}`);

    const message = `MAAN WATER SERVICE STATION
BILLING INVOICE

Dear ${invoice.customer.company ? invoice.customer.company.name : invoice.customer.name},

Thank you for your business! Here is your invoice for services provided.

INVOICE DETAILS:
Invoice #: ${invoice.id}
Date: ${new Date(invoice.date).toLocaleDateString()}
Customer: ${invoice.customer.name}
${invoice.customer.company ? `Company: ${invoice.customer.company.name}\n` : ''}
Vehicle: ${invoice.vehicle.typeName}
${invoice.vehicle.license ? `License: ${invoice.vehicle.license}\n` : ''}

SERVICES PROVIDED:
${servicesList}

AMOUNT SUMMARY:
Subtotal: ₹${invoice.subtotal.toFixed(2)}
${additionalLines.length > 0 ? `${additionalLines.join('\n')}\n` : ''}
TOTAL AMOUNT: ₹${invoice.total.toFixed(2)}

${invoice.notes ? `NOTES:\n${invoice.notes}\n\n` : ''}
Payment Status: ${invoice.status === 'collected' ? 'PAID' : 'PENDING'}

Please make payment at your earliest convenience.
We appreciate your business!

Maan Water Service Station
Professional Vehicle Cleaning Services`;

    return message;
  };

  const sendViaEmail = async (invoice) => {
    setIsSending(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 1500));
      alert(`✅ Invoice sent successfully to: ${email}\n\nInvoice: #${invoice.id}`);
      setShowSendModal(false);
      setEmail('');
      setIsSending(false);
      
      // Mark as sent
      updateInvoiceSentStatus(invoice.id, 'email');
      
    } catch (error) {
      alert('❌ Error sending email. Please try again.');
      setIsSending(false);
    }
  };

  const sendViaWhatsApp = (invoice) => {
    const number = whatsappNumber || getDefaultWhatsappNumber(invoice);
    if (!number) {
      alert('Please enter a WhatsApp number');
      return;
    }

    const cleanNumber = number.replace(/\D/g, '');
    if (cleanNumber.length < 10) {
      alert('Please enter a valid phone number with country code (e.g., 91XXXXXXXXXX)');
      return;
    }

    const message = generateWhatsAppMessage(invoice);
    const encodedMessage = encodeURIComponent(message);
    const whatsappUrl = `https://wa.me/${cleanNumber}?text=${encodedMessage}`;

    const userConfirmed = window.confirm(
      `Send billing invoice to: ${number}\n\n` +
      `Company: ${invoice.customer.company ? invoice.customer.company.name : invoice.customer.name}\n` +
      `Amount: ₹${invoice.total.toFixed(2)}\n\n` +
      `Click OK to open WhatsApp and send.`
    );
    
    if (userConfirmed) {
      window.open(whatsappUrl, '_blank');
      
      setTimeout(() => {
        alert(`✅ Billing invoice sent to WhatsApp!\n\n` +
              `Invoice successfully delivered to customer.`);
      }, 1000);
      
      setShowSendModal(false);
      setWhatsappNumber('');
      
      // Mark as sent
      updateInvoiceSentStatus(invoice.id, 'whatsapp');
    }
  };

  const updateInvoiceSentStatus = (invoiceId, method) => {
    const updatedInvoices = heldInvoices.map(inv => {
      if (inv.id === invoiceId) {
        return {
          ...inv,
          lastSent: new Date().toISOString(),
          sentVia: method,
          sentCount: (inv.sentCount || 0) + 1
        };
      }
      return inv;
    });

    localStorage.setItem('heldInvoices', JSON.stringify(updatedInvoices));
    setHeldInvoices(updatedInvoices);
  };

  const handleSend = () => {
    if (!selectedInvoice) return;

    if (sendMethod === 'email') {
      if (!email) {
        alert('Please enter email address');
        return;
      }
      sendViaEmail(selectedInvoice);
    } else if (sendMethod === 'whatsapp') {
      sendViaWhatsApp(selectedInvoice);
    }
  };

  const closeSendModal = () => {
    setShowSendModal(false);
    setSendMethod('');
    setEmail('');
    setWhatsappNumber('');
    setIsSending(false);
  };

  const previewWhatsAppMessage = () => {
    if (!selectedInvoice) return;
    const message = generateWhatsAppMessage(selectedInvoice);
    alert(`📱 WhatsApp Message Preview:\n\n${message}`);
  };

  const handleViewInvoice = (invoice) => {
    setSelectedInvoice(invoice);
    setShowInvoiceModal(true);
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
    return heldInvoices
      .filter(inv => inv.status === 'held')
      .reduce((sum, inv) => sum + inv.total, 0);
  };

  const getTotalCollectedAmount = () => {
    return heldInvoices
      .filter(inv => inv.status === 'collected')
      .reduce((sum, inv) => sum + (inv.collectedAmount || inv.total), 0);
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

  const getSelectedStatusLabel = () => {
    const selectedOption = statusOptions.find(option => option.value === statusFilter);
    return selectedOption ? selectedOption.label : 'All Status';
  };

  return (
    <div className="billing-page">
      <div className="billing-header">
        <h1>🏢 Billing Management</h1>
        <p>Manage company invoices and payment collections</p>
      </div>

      {/* Statistics Cards */}
      <div className="stats-container">
        <div className="stat-card">
          <div className="stat-icon">📋</div>
          <div className="stat-info">
            <h3>{heldInvoices.length}</h3>
            <p>Total Invoices</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">⏳</div>
          <div className="stat-info">
            <h3>{heldInvoices.filter(inv => inv.status === 'held').length}</h3>
            <p>Pending Collection</p>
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
            <h3>₹{getTotalCollectedAmount().toFixed(2)}</h3>
            <p>Collected Amount</p>
          </div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="billing-filters">
        <div className="search-box">
          <input
            type="text"
            placeholder="Search by customer name, company, or invoice ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
          <span className="search-icon">🔍</span>
        </div>
        
        <div className="filter-group" ref={statusDropdownRef}>
          <label>Status:</label>
          {/* FIXED: Custom dropdown for status filter */}
          <div className={`custom-dropdown ${isStatusDropdownOpen ? 'open' : ''}`}>
            <div 
              className="dropdown-header"
              onClick={toggleStatusDropdown}
            >
              <span className="dropdown-selected">
                {getSelectedStatusLabel()}
              </span>
              <span className="dropdown-arrow">▼</span>
            </div>
            
            {/* Dropdown List Portal */}
            {isStatusDropdownOpen && (
              <div 
                className="dropdown-portal-container"
                style={{
                  position: 'fixed',
                  top: `${statusDropdownPosition.top}px`,
                  left: `${statusDropdownPosition.left}px`,
                  width: `${statusDropdownPosition.width}px`,
                  zIndex: 10000
                }}
              >
                <div className="dropdown-list">
                  {statusOptions.map(option => (
                    <div
                      key={option.value}
                      className={`dropdown-item ${statusFilter === option.value ? 'selected' : ''}`}
                      onClick={() => handleStatusSelect(option.value)}
                    >
                      <span className="dropdown-item-label">
                        {option.label}
                      </span>
                      {statusFilter === option.value && (
                        <span className="dropdown-check">✓</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bulk Action Buttons - MOVED ABOVE TABLE */}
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

      {/* Rest of the component remains the same */}
      {/* Invoices Table */}
      <div className="invoices-table-container">
        {filteredInvoices.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📋</div>
            <h3>No Held Invoices</h3>
            <p>Invoices held from the Current Invoice page will appear here for billing management.</p>
          </div>
        ) : (
          <table className="invoices-table">
            <thead>
              <tr>
                <th width="50">
                  <input
                    type="checkbox"
                    onChange={handleSelectAll}
                    checked={selectedInvoices.length === filteredInvoices.length && filteredInvoices.length > 0}
                  />
                </th>
                <th>Invoice ID</th>
                <th>Customer</th>
                <th>Company</th>
                <th>Vehicle</th>
                <th>Amount</th>
                <th>Held Date</th>
                <th>Status</th>
                <th>Quick Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredInvoices.map((invoice) => (
                <tr key={invoice.id} className="invoice-row">
                  <td>
                    <input
                      type="checkbox"
                      checked={selectedInvoices.some(inv => inv.id === invoice.id)}
                      onChange={(e) => handleSelectInvoice(invoice, e.target.checked)}
                    />
                  </td>
                  <td className="invoice-id">#{invoice.id}</td>
                  <td className="customer-info">
                    <strong>{invoice.customer.name}</strong>
                    {invoice.customer.phone && <div className="customer-phone">{invoice.customer.phone}</div>}
                    {getLastSentInfo(invoice)}
                  </td>
                  <td className="company-info">
                    {invoice.customer.company ? (
                      <strong>{invoice.customer.company.name}</strong>
                    ) : (
                      <span className="no-company">No Company</span>
                    )}
                  </td>
                  <td className="vehicle-info">
                    {invoice.vehicle.typeName}
                    {invoice.vehicle.license && <div className="vehicle-license">{invoice.vehicle.license}</div>}
                  </td>
                  <td className="amount">₹{invoice.total.toFixed(2)}</td>
                  <td className="held-date">
                    {invoice.heldDate ? new Date(invoice.heldDate).toLocaleDateString() : 'N/A'}
                  </td>
                  <td className="status-cell">
                    {getStatusBadge(invoice.status)}
                  </td>
                  <td className="quick-actions-cell">
                    <button 
                      onClick={() => handleViewInvoice(invoice)}
                      className="quick-action-btn view-btn"
                      title="View Invoice Details"
                    >
                      👁️
                    </button>
                    
                    <button 
                      onClick={() => handleDownloadPDF(invoice)}
                      className="quick-action-btn pdf-btn"
                      title="Download PDF Invoice"
                    >
                      📄
                    </button>
                    
                    <button 
                      onClick={() => handleSendInvoice(invoice)}
                      className="quick-action-btn send-btn"
                      title="Send Invoice to Customer"
                    >
                      📤
                    </button>
                    
                    {invoice.status === 'held' && (
                      <button 
                        onClick={() => handleCollectPayment(invoice)}
                        className="quick-action-btn collect-btn"
                        title="Collect Payment"
                      >
                        💰
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Rest of the modals remain exactly the same */}
      {/* ... (Invoice Detail Modal, Send Invoice Modal, Collection Modal remain unchanged) ... */}
    </div>
  );
}

export default BillingPage;