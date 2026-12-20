import React, { useMemo, useRef, useState } from 'react';
import BillingForm from './BillingForm';
import ClientManagement from './ClientManagement';
import CompanyDetails from './CompanyDetails';
import Detailing from './Detailing';
import EmployeeProfileManager from './EmployeeProfileManager';
import InvoiceDisplay from './InvoiceDisplay';
import './ManagerSection.css';

const sections = [
  { id: 'pending', label: 'Pending invoices' },
  { id: 'service', label: 'Create invoice' },
  { id: 'vehicles', label: 'Vehicles & services' },
  { id: 'employees', label: 'Employees' },
  { id: 'clients', label: 'Clients' },
  { id: 'companies', label: 'Companies' }
];

function ManagerSection({ employees, onEmployeesUpdate, invoices, onInvoiceGenerated, onMarkCollected, currentUser }) {
  const [activeSection, setActiveSection] = useState('pending');
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [collectionError, setCollectionError] = useState('');
  const [collectingInvoiceId, setCollectingInvoiceId] = useState(null);
  const invoiceDisplayRef = useRef(null);
  const pendingInvoices = useMemo(
    () => invoices.filter(invoice => invoice.status !== 'collected' && invoice.status !== 'paid')
      .sort((a, b) => new Date(b.date) - new Date(a.date)),
    [invoices]
  );

  const collectInvoice = async (invoice) => {
    setCollectionError('');
    setCollectingInvoiceId(invoice.id);
    try {
      await onMarkCollected(invoice);
      setSelectedInvoice(null);
    } catch (error) {
      setCollectionError(error.message || 'Unable to mark this invoice as collected.');
    } finally {
      setCollectingInvoiceId(null);
    }
  };

  return (
    <section className="manager-section">
      <header className="manager-section-header">
        <div>
          <h1>Manager workspace</h1>
          <p>Manage services, invoices, employees, and client records.</p>
        </div>
      </header>

      <nav className="manager-section-tabs" aria-label="Manager workspace">
        {sections.map(section => (
          <button
            key={section.id}
            type="button"
            className={activeSection === section.id ? 'active' : ''}
            onClick={() => setActiveSection(section.id)}
          >
            {section.label}
            {section.id === 'pending' && <span>{pendingInvoices.length}</span>}
          </button>
        ))}
      </nav>

      {activeSection === 'pending' && (
        <div className="manager-pending">
          <div className="manager-pending-heading">
            <div>
              <h2>Pending client invoices</h2>
              <p>Collected invoices are automatically removed from this list.</p>
            </div>
            {collectionError && <p className="manager-collection-error" role="alert">{collectionError}</p>}
            <strong>{pendingInvoices.length} pending</strong>
          </div>

          {pendingInvoices.length === 0 ? (
            <div className="manager-empty-state">There are no pending invoices.</div>
          ) : (
            <div className="manager-invoice-table-wrap">
              <table className="manager-invoice-table">
                <thead>
                  <tr>
                    <th>Invoice</th>
                    <th>Date</th>
                    <th>Client</th>
                    <th>Vehicle</th>
                    <th>Amount</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingInvoices.map(invoice => (
                    <tr key={invoice.id}>
                      <td>#{invoice.id}</td>
                      <td>{invoice.date ? new Date(invoice.date).toLocaleDateString() : '—'}</td>
                      <td>
                        <strong>{invoice.customer?.name || 'Unknown client'}</strong>
                        {invoice.customer?.company?.name && <small>{invoice.customer.company.name}</small>}
                      </td>
                      <td>{invoice.vehicle?.typeName || invoice.vehicle?.type || '—'}</td>
                      <td>₹{Number(invoice.total || 0).toFixed(2)}</td>
                      <td className="manager-invoice-actions">
                        <button type="button" onClick={() => setSelectedInvoice(invoice)}>Download / view</button>
                        <button
                          type="button"
                          className="manager-collect-button"
                          onClick={() => collectInvoice(invoice)}
                          disabled={collectingInvoiceId === invoice.id}
                        >
                          {collectingInvoiceId === invoice.id ? 'Saving…' : 'Mark collected'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeSection === 'service' && (
        <BillingForm
          employees={employees}
          onInvoiceGenerated={onInvoiceGenerated}
          onNavigate={tab => setActiveSection(tab === 'detailing' ? 'companies' : tab)}
        />
      )}

      {activeSection === 'vehicles' && (
        <Detailing
          onNavigate={tab => setActiveSection(tab === 'billing' ? 'service' : tab)}
          canAccessCompanyDetails={false}
          currentUser={currentUser}
        />
      )}

      {activeSection === 'employees' && (
        <EmployeeProfileManager employees={employees} onEmployeesUpdate={onEmployeesUpdate} />
      )}

      {activeSection === 'clients' && <ClientManagement />}
      {activeSection === 'companies' && <CompanyDetails />}

      {selectedInvoice && (
        <div className="manager-invoice-modal" role="dialog" aria-modal="true" aria-label={`Invoice ${selectedInvoice.id}`}>
          <div className="manager-invoice-modal-content">
            <div className="manager-invoice-modal-header">
              <h2>Pending invoice #{selectedInvoice.id}</h2>
              <button type="button" onClick={() => setSelectedInvoice(null)} aria-label="Close invoice">×</button>
            </div>
            <InvoiceDisplay
              ref={invoiceDisplayRef}
              invoice={selectedInvoice}
              onNewInvoice={() => setSelectedInvoice(null)}
            />
            <div className="manager-invoice-modal-actions">
              <button type="button" onClick={() => invoiceDisplayRef.current?.downloadInvoice()}>
                Download PDF
              </button>
              <button
                type="button"
                className="manager-collect-button"
                onClick={() => collectInvoice(selectedInvoice)}
                disabled={collectingInvoiceId === selectedInvoice.id}
              >
                {collectingInvoiceId === selectedInvoice.id ? 'Saving…' : 'Mark collected'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default ManagerSection;
