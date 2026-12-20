import React, { useEffect, useMemo, useState } from 'react';
import googleSheetsService from '../services/googleSheetsService';
import './ClientManagement.css';

const emptyClient = {
  id: '',
  name: '',
  phone: '',
  email: '',
  address: '',
  companyName: '',
  notes: ''
};

function ClientManagement() {
  const [clients, setClients] = useState([]);
  const [form, setForm] = useState(emptyClient);
  const [search, setSearch] = useState('');
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let active = true;
    const loadClients = async () => {
      const localClients = JSON.parse(localStorage.getItem('maanWaterServiceClients') || '[]');
      setClients(localClients);
      try {
        const cloudClients = await googleSheetsService.getClients();
        if (!active) return;
        if (!cloudClients.length && localClients.length) {
          await googleSheetsService.saveClients(localClients);
          if (!active) return;
          setClients(localClients);
        } else {
          setClients(cloudClients);
        }
        setLoadError('');
      } catch (error) {
        if (active) setLoadError(error.message || 'Unable to load shared client records.');
      }
    };

    loadClients();
    return () => { active = false; };
  }, []);

  const visibleClients = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return clients;
    return clients.filter(client =>
      [client.name, client.phone, client.email, client.companyName]
        .some(value => String(value || '').toLowerCase().includes(query))
    );
  }, [clients, search]);

  const updateForm = (field, value) => {
    setForm(current => ({ ...current, [field]: value }));
    setSaveError('');
  };

  const resetForm = () => setForm(emptyClient);

  const handleSave = async event => {
    event.preventDefault();
    const name = form.name.trim();
    if (!name) {
      setSaveError('Client name is required.');
      return;
    }

    const normalizedName = name.toLocaleLowerCase();
    const duplicate = clients.some(client =>
      client.id !== form.id && client.name.trim().toLocaleLowerCase() === normalizedName
    );
    if (duplicate) {
      setSaveError('A client with this name already exists.');
      return;
    }

    const savedClient = {
      ...form,
      id: form.id || `client_${Date.now()}`,
      name,
      phone: form.phone.trim(),
      email: form.email.trim(),
      address: form.address.trim(),
      companyName: form.companyName.trim(),
      notes: form.notes.trim(),
      updatedAt: new Date().toISOString()
    };
    const nextClients = form.id
      ? clients.map(client => client.id === form.id ? savedClient : client)
      : [savedClient, ...clients];

    setIsSaving(true);
    setSaveError('');
    try {
      await googleSheetsService.saveClients(nextClients);
      setClients(nextClients);
      window.dispatchEvent(new Event('maanClientsUpdated'));
      resetForm();
    } catch (error) {
      setSaveError(error.message || 'Unable to save client details.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="client-management">
      <header className="client-management-header">
        <div>
          <h2>Client records</h2>
          <p>Add and update customer contact details for future invoices.</p>
        </div>
        <span>{clients.length} client{clients.length === 1 ? '' : 's'}</span>
      </header>

      {loadError && <p className="client-management-error" role="alert">{loadError}</p>}

      <div className="client-management-layout">
        <form className="client-management-form" onSubmit={handleSave}>
          <h3>{form.id ? 'Update client' : 'Add client'}</h3>
          <label>
            Client name *
            <input value={form.name} onChange={event => updateForm('name', event.target.value)} required />
          </label>
          <label>
            Phone
            <input value={form.phone} onChange={event => updateForm('phone', event.target.value)} inputMode="tel" />
          </label>
          <label>
            Email
            <input type="email" value={form.email} onChange={event => updateForm('email', event.target.value)} />
          </label>
          <label>
            Address
            <textarea value={form.address} onChange={event => updateForm('address', event.target.value)} rows="2" />
          </label>
          <label>
            Company
            <input value={form.companyName} onChange={event => updateForm('companyName', event.target.value)} />
          </label>
          <label>
            Notes
            <textarea value={form.notes} onChange={event => updateForm('notes', event.target.value)} rows="2" />
          </label>
          {saveError && <p className="client-management-error" role="alert">{saveError}</p>}
          <div className="client-form-actions">
            {form.id && <button type="button" onClick={resetForm}>Cancel edit</button>}
            <button type="submit" disabled={isSaving}>{isSaving ? 'Saving…' : form.id ? 'Update client' : 'Save client'}</button>
          </div>
        </form>

        <div className="client-directory">
          <input
            type="search"
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder="Search clients"
            aria-label="Search clients"
          />
          {visibleClients.length ? visibleClients.map(client => (
            <article key={client.id} className="client-record">
              <div>
                <h3>{client.name}</h3>
                <p>{[client.companyName, client.phone, client.email].filter(Boolean).join(' · ') || 'No contact details'}</p>
                {client.address && <small>{client.address}</small>}
                {client.notes && <small>{client.notes}</small>}
              </div>
              <button type="button" onClick={() => setForm({ ...emptyClient, ...client })}>Edit</button>
            </article>
          )) : (
            <div className="client-directory-empty">
              {clients.length ? 'No clients match your search.' : 'No clients have been added yet.'}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default ClientManagement;
