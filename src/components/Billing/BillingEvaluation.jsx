import React, { useEffect, useMemo, useState } from 'react';
import googleSheetsService from '../../services/googleSheetsService';
import './BillingEvaluation.css';

function BillingEvaluation() {
  const [records, setRecords] = useState([]);
  const [search, setSearch] = useState('');
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let active = true;
    googleSheetsService.getBillingEvaluation().then(data => {
      if (active) setRecords(data);
    }).catch(error => {
      if (active) setLoadError(error.message || 'Unable to load billing evaluation history.');
    });
    return () => { active = false; };
  }, []);

  const visibleRecords = useMemo(() => records
    .filter(record => {
      const query = search.trim().toLowerCase();
      if (!query) return true;
      return [
        record.vehicleTypeName,
        record.subtypeName,
        record.serviceName,
        record.action,
        record.changedBy
      ].filter(Boolean).some(value => String(value).toLowerCase().includes(query));
    })
    .sort((a, b) => new Date(b.effectiveFrom) - new Date(a.effectiveFrom)), [records, search]);

  return (
    <section className="billing-evaluation">
      <header className="billing-evaluation-header">
        <div>
          <h1>Billing Evaluation</h1>
          <p>Audit trail of vehicle service charges, effective dates, and changes.</p>
        </div>
        <label>
          <span className="sr-only">Search billing history</span>
          <input
            type="search"
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder="Search vehicle or service"
          />
        </label>
      </header>
      {loadError && <p className="billing-evaluation-error" role="alert">{loadError}</p>}
      {visibleRecords.length === 0 ? (
        <div className="billing-evaluation-empty">
          {records.length === 0 ? 'No billing changes have been recorded yet.' : 'No records match your search.'}
        </div>
      ) : (
        <div className="billing-evaluation-table-wrap">
          <table className="billing-evaluation-table">
            <thead>
              <tr>
                <th>Vehicle</th>
                <th>Service</th>
                <th>Previous charge</th>
                <th>Updated charge</th>
                <th>Effective period</th>
                <th>Changed by</th>
              </tr>
            </thead>
            <tbody>
              {visibleRecords.map(record => (
                <tr key={record.id}>
                  <td>{record.vehicleTypeName}{record.subtypeName ? ` / ${record.subtypeName}` : ''}</td>
                  <td>
                    <strong>
                      {record.previousServiceName
                        ? `${record.previousServiceName} → ${record.serviceName}`
                        : record.serviceName}
                    </strong>
                    <small>{record.action?.replaceAll('_', ' ') || 'price changed'}</small>
                  </td>
                  <td>{record.previousPrice == null ? '—' : `₹${Number(record.previousPrice).toFixed(2)}`}</td>
                  <td>{record.newPrice == null ? '—' : `₹${Number(record.newPrice).toFixed(2)}`}</td>
                  <td>
                    {record.effectiveFrom || (record.action === 'price_baseline' ? 'Before tracking' : '—')}
                    {' – '}
                    {record.effectiveTo || 'Present'}
                  </td>
                  <td>{record.changedBy || 'Manager'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default BillingEvaluation;
