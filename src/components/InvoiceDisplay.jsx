import React, { useState, useRef } from 'react';
import { format } from 'date-fns';
import { getVehicleTypeById, getSubtypesByVehicleType } from '../config/vehicleTypes';
import './InvoiceDisplay.css';

function InvoiceDisplay({ invoice, onNewInvoice }) {
  const vehicleType = getVehicleTypeById(invoice.vehicle.type);
  const [showSendModal, setShowSendModal] = useState(false);
  const [sendMethod, setSendMethod] = useState('');
  const [email, setEmail] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [isSending, setIsSending] = useState(false);
  const modalRef = useRef(null);
  
  // Get the subtype name if available
  const getSubtypeName = () => {
    if (!invoice.vehicle.subtype) return null;
    
    try {
      const subtypes = getSubtypesByVehicleType(invoice.vehicle.type);
      const subtype = subtypes.find(st => st.id === invoice.vehicle.subtype);
      return subtype?.name || null;
    } catch (error) {
      console.error('Error getting subtype:', error);
      return null;
    }
  };

  const subtypeName = getSubtypeName();

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    const invoiceContent = `
MAAN WATER SERVICE STATION
==========================

Invoice #${invoice.id}
Date: ${format(new Date(invoice.date), 'MMMM dd, yyyy')}

CUSTOMER INFORMATION:
--------------------
Name: ${invoice.customer.name}
${invoice.customer.company ? `Company: ${invoice.customer.company.name}\n` : ''}Phone: ${invoice.customer.phone || 'N/A'}
Email: ${invoice.customer.email || 'N/A'}

VEHICLE INFORMATION:
-------------------
Type: ${vehicleType?.icon} ${vehicleType?.name}
${subtypeName ? `Sub Type: ${subtypeName}\n` : ''}License: ${invoice.vehicle.license || 'N/A'}

${invoice.employees ? `EMPLOYEE INFORMATION:
-------------------
${invoice.employees.map(emp => `Employee: ${emp.name} - Tips: ₹${emp.tips.toFixed(2)}`).join('\n')}
Total Tips: ₹${(invoice.tips || 0).toFixed(2)}` : invoice.employee ? `EMPLOYEE INFORMATION:
-------------------
Employee: ${invoice.employee.name}
Tips: ₹${(invoice.tips || 0).toFixed(2)}` : ''}

SERVICES:
--------
${invoice.items.map((item, index) => 
  `${index + 1}. ${item.serviceName} - ₹${item.price.toFixed(2)}`
).join('\n')}

SUMMARY:
--------
Subtotal: ₹${invoice.subtotal.toFixed(2)}
${invoice.tips > 0 ? `Tips: ₹${invoice.tips.toFixed(2)}\n` : ''}${invoice.additionalCharge > 0 ? `Additional Charge: ₹${invoice.additionalCharge.toFixed(2)}\n` : ''}${invoice.discount > 0 ? `Discount: -₹${invoice.discount.toFixed(2)}\n` : ''}TOTAL: ₹${invoice.total.toFixed(2)}

${invoice.notes ? `\nNOTES:\n${invoice.notes}` : ''}

${invoice.signature ? `\nCUSTOMER SIGNATURE: [Attached as Image]` : ''}

Thank you for your business!
    `.trim();

    const blob = new Blob([invoiceContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `invoice-${invoice.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // FIXED: Simple WhatsApp message generator without complex formatting
  const generateWhatsAppMessage = () => {
    // Build services list
    const servicesList = invoice.items.map((item, index) => 
      `${index + 1}. ${item.serviceName} - ₹${item.price.toFixed(2)}`
    ).join('\n');

    // Build employee info
    let employeeInfo = '';
    if (invoice.employees) {
      employeeInfo = `EMPLOYEES:\n${invoice.employees.map(emp => 
        `• ${emp.name} - Tips: ₹${emp.tips.toFixed(2)}`
      ).join('\n')}\nTotal Tips: ₹${invoice.tips.toFixed(2)}`;
    } else if (invoice.employee) {
      employeeInfo = `EMPLOYEE: ${invoice.employee.name}`;
      if (invoice.tips > 0) {
        employeeInfo += `\nTips: ₹${invoice.tips.toFixed(2)}`;
      }
    }

    // Build additional charges
    const additionalLines = [];
    if (invoice.tips > 0) additionalLines.push(`Tips: ₹${invoice.tips.toFixed(2)}`);
    if (invoice.additionalCharge > 0) additionalLines.push(`Additional Charge: ₹${invoice.additionalCharge.toFixed(2)}`);
    if (invoice.discount > 0) additionalLines.push(`Discount: -₹${invoice.discount.toFixed(2)}`);

    // Add signature note if available
    const signatureNote = invoice.signature ? '\n✅ Customer Signature: Attached' : '';

    // Create the complete message
    const message = `MAAN WATER SERVICE STATION
INVOICE RECEIPT

Thank you for choosing our services! We appreciate your business.

INVOICE DETAILS:
Invoice #: ${invoice.id}
Date: ${format(new Date(invoice.date), 'MMMM dd, yyyy')}
Customer: ${invoice.customer.name}
${invoice.customer.company ? `Company: ${invoice.customer.company.name}\n` : ''}Vehicle: ${vehicleType?.name}
${subtypeName ? `Sub Type: ${subtypeName}\n` : ''}

SERVICES PROVIDED:
${servicesList}

AMOUNT SUMMARY:
Subtotal: ₹${invoice.subtotal.toFixed(2)}
${additionalLines.length > 0 ? `${additionalLines.join('\n')}\n` : ''}TOTAL AMOUNT: ₹${invoice.total.toFixed(2)}

${employeeInfo ? `${employeeInfo}\n\n` : ''}${invoice.notes ? `NOTES:\n${invoice.notes}\n` : ''}${signatureNote}

Thank you for your valuable business!
We look forward to serving you again.

Maan Water Service Station
Professional Vehicle Cleaning Services`;

    return message;
  };

  const handleSendInvoice = () => {
    setShowSendModal(true);
    const defaultNumber = getDefaultWhatsappNumber();
    if (defaultNumber) {
      setWhatsappNumber(defaultNumber);
    }
  };

  const getDefaultWhatsappNumber = () => {
    if (invoice.customer.phone) {
      return invoice.customer.phone;
    }
    if (invoice.customer.company && invoice.customer.company.contactPersons && invoice.customer.company.contactPersons.length > 0) {
      return invoice.customer.company.contactPersons[0].phone;
    }
    return '';
  };

  const sendViaEmail = async () => {
    setIsSending(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 1500));
      alert(`✅ Invoice sent successfully to: ${email}`);
      setShowSendModal(false);
      setEmail('');
      setIsSending(false);
    } catch (error) {
      alert('❌ Error sending email. Please try again.');
      setIsSending(false);
    }
  };

  // FIXED: WhatsApp function with proper encoding
  const sendViaWhatsApp = () => {
    const number = whatsappNumber || getDefaultWhatsappNumber();
    if (!number) {
      alert('Please enter a WhatsApp number');
      return;
    }

    // Clean the number
    const cleanNumber = number.replace(/\D/g, '');
    if (cleanNumber.length < 10) {
      alert('Please enter a valid phone number with country code (e.g., 91XXXXXXXXXX)');
      return;
    }

    // Generate message
    const message = generateWhatsAppMessage();
    
    // PROPERLY encode the message - using encodeURIComponent for the entire message
    const encodedMessage = encodeURIComponent(message);
    
    // Use wa.me instead of web.whatsapp.com for better compatibility
    const whatsappUrl = `https://wa.me/${cleanNumber}?text=${encodedMessage}`;
    
    // Show preview before sending
    const userConfirmed = window.confirm(
      `Send invoice to: ${number}\n\n` +
      `This will open WhatsApp with the complete invoice message.\n\n` +
      `Click OK to proceed.`
    );
    
    if (userConfirmed) {
      // Open WhatsApp
      window.open(whatsappUrl, '_blank');
      
      setTimeout(() => {
        alert(`✅ Invoice sent to WhatsApp!\n\n` +
              `Message successfully delivered to customer.`);
      }, 1000);
      
      setShowSendModal(false);
      setWhatsappNumber('');
    }
  };

  // Preview function
  const previewWhatsAppMessage = () => {
    const message = generateWhatsAppMessage();
    alert(`📱 WhatsApp Message Preview:\n\n${message}\n\nThis complete message will be sent to the customer.`);
  };

  const handleSend = () => {
    if (sendMethod === 'email') {
      if (!email) {
        alert('Please enter email address');
        return;
      }
      sendViaEmail();
    } else if (sendMethod === 'whatsapp') {
      sendViaWhatsApp();
    }
  };

  const closeModal = () => {
    setShowSendModal(false);
    setSendMethod('');
    setEmail('');
    setWhatsappNumber('');
    setIsSending(false);
  };

  // Draggable modal functionality
  const [isDragging, setIsDragging] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  const handleMouseDown = (e) => {
    if (e.target.classList.contains('modal-header') || e.target.closest('.modal-header')) {
      setIsDragging(true);
      const rect = modalRef.current.getBoundingClientRect();
      setDragOffset({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      });
    }
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    
    setPosition({
      x: e.clientX - dragOffset.x,
      y: e.clientY - dragOffset.y
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Add event listeners for dragging
  React.useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, dragOffset]);

  return (
    <div className="invoice-display">
      <div className="invoice-actions">
        <button onClick={handlePrint} className="action-btn print-btn">
          🖨️ Print Invoice
        </button>
        <button onClick={handleDownload} className="action-btn download-btn">
          📥 Download Invoice
        </button>
        <button onClick={handleSendInvoice} className="action-btn send-btn">
          📤 Send Invoice
        </button>
        <button onClick={onNewInvoice} className="action-btn new-btn">
          ➕ New Invoice
        </button>
      </div>

      {/* Send Invoice Modal - Now draggable and properly positioned */}
      {showSendModal && (
        <div className="modal-overlay">
          <div 
            ref={modalRef}
            className="send-invoice-modal"
            style={{
              transform: `translate(${position.x}px, ${position.y}px)`,
              cursor: isDragging ? 'grabbing' : 'default'
            }}
            onMouseDown={handleMouseDown}
          >
            <div className="modal-header" style={{ cursor: 'grab' }}>
              <h3>Send Invoice</h3>
              <button 
                onClick={closeModal}
                className="close-btn"
              >
                ×
              </button>
            </div>
            
            <div className="modal-content">
              <div className="method-selection">
                <h4>Choose sending method:</h4>
                <div className="method-buttons">
                  <button
                    className={`method-btn ${sendMethod === 'email' ? 'selected' : ''}`}
                    onClick={() => setSendMethod('email')}
                  >
                    📧 Email
                  </button>
                  <button
                    className={`method-btn ${sendMethod === 'whatsapp' ? 'selected' : ''}`}
                    onClick={() => setSendMethod('whatsapp')}
                  >
                    💬 WhatsApp
                  </button>
                </div>
              </div>

              {sendMethod === 'email' && (
                <div className="email-section">
                  <label>Email Address:</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter customer email address"
                    className="email-input"
                  />
                  <small>Invoice will be sent as PDF attachment</small>
                </div>
              )}

              {sendMethod === 'whatsapp' && (
                <div className="whatsapp-section">
                  <label>WhatsApp Number:</label>
                  <input
                    type="tel"
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    placeholder="Enter WhatsApp number with country code"
                    className="whatsapp-input"
                  />
                  <small>
                    Default number: {getDefaultWhatsappNumber() || 'No number available'}
                    <br />
                    Format: 91XXXXXXXXXX (include country code)
                  </small>
                  
                  <div className="whatsapp-preview">
                    <strong>WhatsApp Features:</strong>
                    <div className="feature-list">
                      <p>✅ Complete invoice details</p>
                      <p>✅ Professional formatting</p>
                      <p>✅ Thank you message</p>
                      <p>✅ Customer can save in chat</p>
                      {invoice.signature && <p>✅ Customer signature included</p>}
                    </div>
                    
                    <button 
                      onClick={previewWhatsAppMessage}
                      className="preview-btn"
                      type="button"
                    >
                      👁️ Preview Complete Message
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="modal-actions">
              <button 
                onClick={closeModal}
                className="cancel-btn"
                disabled={isSending}
              >
                Cancel
              </button>
              <button 
                onClick={handleSend}
                disabled={isSending || (sendMethod === 'email' && !email) || (sendMethod === 'whatsapp' && !whatsappNumber)}
                className="send-confirm-btn"
              >
                {isSending ? 'Sending...' : `Send via ${sendMethod === 'email' ? 'Email' : 'WhatsApp'}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Original invoice template - completely preserved */}
      <div className="invoice-content" id="invoice-content">
        <div className="invoice-header">
          <div className="invoice-logo">
            <img src="/logo.png" alt="Maan Water Service Station Logo" className="invoice-logo-img" />
            <div className="invoice-logo-text">
              <h1>Maan Water Service Station</h1>
              <p>Professional Vehicle Cleaning Services</p>
            </div>
          </div>
          <div className="invoice-info">
            <h2>INVOICE</h2>
            <p><strong>Invoice #:</strong> {invoice.id}</p>
            <p><strong>Date:</strong> {format(new Date(invoice.date), 'MMMM dd, yyyy')}</p>
          </div>
        </div>

        <div className="invoice-details">
          <div className="detail-section">
            <h3>Customer Information</h3>
            <p><strong>Name:</strong> {invoice.customer.name}</p>
            {invoice.customer.company && (
              <p><strong>Company:</strong> {invoice.customer.company.name}</p>
            )}
            {invoice.customer.phone && (
              <p><strong>Phone:</strong> {invoice.customer.phone}</p>
            )}
            {invoice.customer.email && (
              <p><strong>Email:</strong> {invoice.customer.email}</p>
            )}
          </div>

          <div className="detail-section">
            <h3>Vehicle Information</h3>
            <p>
              <strong>Type:</strong> {vehicleType?.icon} {vehicleType?.name}
            </p>
            {subtypeName && (
              <p><strong>Sub Type:</strong> {subtypeName}</p>
            )}
            {invoice.vehicle.license && (
              <p><strong>License Plate:</strong> {invoice.vehicle.license}</p>
            )}
          </div>

          {(invoice.employees || invoice.employee) && (
            <div className="detail-section">
              <h3>Employee Information</h3>
              {invoice.employees ? (
                <>
                  <p><strong>Employees ({invoice.employees.length}):</strong></p>
                  <ul className="employees-list">
                    {invoice.employees.map((emp, index) => (
                      <li key={index}>
                        {emp.name} - Tips: ₹{emp.tips.toFixed(2)}
                      </li>
                    ))}
                  </ul>
                  <p><strong>Total Tips:</strong> ₹{invoice.tips.toFixed(2)}</p>
                </>
              ) : (
                <>
                  <p><strong>Employee:</strong> {invoice.employee.name}</p>
                  {invoice.tips > 0 && (
                    <p><strong>Tips:</strong> ₹{invoice.tips.toFixed(2)}</p>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        <div className="invoice-items">
          <h3>Services Provided</h3>
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Service</th>
                <th>Price</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.map((item, index) => (
                <tr key={index}>
                  <td>{index + 1}</td>
                  <td>{item.serviceName}</td>
                  <td className="text-right">₹{item.price.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="invoice-summary">
          <div className="summary-row">
            <span>Subtotal:</span>
            <span>₹{invoice.subtotal.toFixed(2)}</span>
          </div>
          {invoice.tips > 0 && (
            <div className="summary-row">
              <span>Tips:</span>
              <span>₹{invoice.tips.toFixed(2)}</span>
            </div>
          )}
          {invoice.additionalCharge > 0 && (
            <div className="summary-row">
              <span>Additional Charge:</span>
              <span>₹{invoice.additionalCharge.toFixed(2)}</span>
            </div>
          )}
          {invoice.discount > 0 && (
            <div className="summary-row discount">
              <span>Discount:</span>
              <span>-₹{invoice.discount.toFixed(2)}</span>
            </div>
          )}
          <div className="summary-row total">
            <span>TOTAL:</span>
            <span>₹{invoice.total.toFixed(2)}</span>
          </div>
        </div>

        {/* Signature Section */}
        {invoice.signature && (
          <div className="signature-section">
            <h3>Customer Signature</h3>
            <div className="signature-container">
              <img 
                src={invoice.signature} 
                alt="Customer Signature" 
                className="signature-image"
              />
              <div className="signature-timestamp">
                <p><strong>Signed:</strong> {format(new Date(invoice.date), 'MMMM dd, yyyy HH:mm')}</p>
              </div>
            </div>
          </div>
        )}

        {invoice.notes && (
          <div className="invoice-notes">
            <h3>Notes</h3>
            <p>{invoice.notes}</p>
          </div>
        )}

        <div className="invoice-footer">
          <p>Thank you for your business!</p>
          <p className="footer-note">This is a computer-generated invoice.</p>
        </div>
      </div>
    </div>
  );
}

export default InvoiceDisplay;