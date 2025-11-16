import React, { useState, useEffect } from 'react';
import './CompanyDetails.css';

const COMPANY_STORAGE_KEY = "maanWaterCompanyDetails";

const CompanyDetails = () => {
  const [companies, setCompanies] = useState([]);
  const [editingCompany, setEditingCompany] = useState(null);
  const [searchTerm, setSearchTerm] = useState(''); // NEW: Search state
  const [formData, setFormData] = useState({
    name: '',
    contactPersons: [{ name: '', phone: '', position: '' }]
  });

  // Load companies from localStorage
  useEffect(() => {
    loadCompanies();
  }, []);

  const loadCompanies = () => {
    try {
      const savedCompanies = localStorage.getItem(COMPANY_STORAGE_KEY);
      if (savedCompanies) {
        setCompanies(JSON.parse(savedCompanies));
      }
    } catch (error) {
      console.error('Error loading companies:', error);
    }
  };

  const saveCompanies = (companiesList) => {
    localStorage.setItem(COMPANY_STORAGE_KEY, JSON.stringify(companiesList));
    setCompanies(companiesList);
  };

  // NEW: Filter companies based on search term
  const filteredCompanies = companies.filter(company =>
    company.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (company.contactPersons && company.contactPersons.some(person =>
      person.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      person.phone.includes(searchTerm)
    ))
  );

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleContactPersonChange = (index, field, value) => {
    const updatedContactPersons = [...formData.contactPersons];
    
    // NEW: Validate phone number for 10 digits
    if (field === 'phone') {
      // Remove all non-digit characters and limit to 10 digits
      const cleanedValue = value.replace(/\D/g, '').slice(0, 10);
      updatedContactPersons[index] = {
        ...updatedContactPersons[index],
        [field]: cleanedValue
      };
    } else {
      updatedContactPersons[index] = {
        ...updatedContactPersons[index],
        [field]: value
      };
    }
    
    setFormData(prev => ({
      ...prev,
      contactPersons: updatedContactPersons
    }));
  };

  const addContactPerson = () => {
    setFormData(prev => ({
      ...prev,
      contactPersons: [...prev.contactPersons, { name: '', phone: '', position: '' }]
    }));
  };

  const removeContactPerson = (index) => {
    if (formData.contactPersons.length > 1) {
      const updatedContactPersons = formData.contactPersons.filter((_, i) => i !== index);
      setFormData(prev => ({
        ...prev,
        contactPersons: updatedContactPersons
      }));
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      contactPersons: [{ name: '', phone: '', position: '' }]
    });
    setEditingCompany(null);
  };

  const validateForm = () => {
    if (!formData.name.trim()) {
      alert('Company name is required');
      return false;
    }

    // Validate contact persons
    for (let person of formData.contactPersons) {
      // NEW: Validate phone number format (exactly 10 digits if provided)
      if (person.phone && person.phone.length !== 10) {
        alert('Contact person phone number must be exactly 10 digits');
        return false;
      }

      if (person.name && (!person.phone || !person.position)) {
        alert('If contact person name is provided, phone and position are required');
        return false;
      }
      if (person.phone && (!person.name || !person.position)) {
        alert('If contact person phone is provided, name and position are required');
        return false;
      }
      if (person.position && (!person.name || !person.phone)) {
        alert('If contact person position is provided, name and phone are required');
        return false;
      }
    }

    return true;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    const companyData = {
      id: editingCompany ? editingCompany.id : `company_${Date.now()}`,
      name: formData.name.trim(),
      contactPersons: formData.contactPersons.filter(person => 
        person.name.trim() && person.phone.trim() && person.position.trim()
      ),
      updatedAt: new Date().toISOString()
    };

    let updatedCompanies;
    if (editingCompany) {
      updatedCompanies = companies.map(company => 
        company.id === editingCompany.id ? companyData : company
      );
    } else {
      updatedCompanies = [...companies, companyData];
    }

    saveCompanies(updatedCompanies);
    resetForm();
    alert(`Company ${editingCompany ? 'updated' : 'added'} successfully!`);
  };

  const handleEdit = (company) => {
    setEditingCompany(company);
    setFormData({
      name: company.name,
      contactPersons: company.contactPersons.length > 0 
        ? company.contactPersons 
        : [{ name: '', phone: '', position: '' }]
    });
    // NEW: Scroll to form when editing
    document.querySelector('.company-form-section').scrollIntoView({ 
      behavior: 'smooth' 
    });
  };

  const handleDelete = (companyId) => {
    if (window.confirm('Are you sure you want to delete this company?')) {
      const updatedCompanies = companies.filter(company => company.id !== companyId);
      saveCompanies(updatedCompanies);
      if (editingCompany && editingCompany.id === companyId) {
        resetForm();
      }
    }
  };

  const positionOptions = ['Owner', 'Driver', 'Contractor', 'Manager', 'Broker', 'Others'];

  return (
    <div className="company-details-container">
      <h2>Company Details Management</h2>
      
      <div className="company-management-layout">
        {/* Form Section */}
        <div className="company-form-section">
          <h3>{editingCompany ? 'Edit Company' : 'Add New Company'}</h3>
          <form onSubmit={handleSubmit} className="company-form">
            <div className="form-group">
              <label>Company Name *</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                placeholder="Enter company name"
                required
              />
            </div>

            <div className="contact-persons-section">
              <h4>Contact Persons</h4>
              {formData.contactPersons.map((person, index) => (
                <div key={index} className="contact-person-card">
                  <div className="contact-person-header">
                    <h5>Contact Person {index + 1}</h5>
                    {formData.contactPersons.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeContactPerson(index)}
                        className="remove-contact-btn"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  
                  <div className="contact-person-fields">
                    <div className="form-group">
                      <label>Name</label>
                      <input
                        type="text"
                        value={person.name}
                        onChange={(e) => handleContactPersonChange(index, 'name', e.target.value)}
                        placeholder="Contact person name"
                      />
                    </div>
                    
                    <div className="form-group">
                      <label>Phone *</label>
                      <input
                        type="tel"
                        value={person.phone}
                        onChange={(e) => handleContactPersonChange(index, 'phone', e.target.value)}
                        placeholder="10-digit phone number"
                        pattern="[0-9]{10}"
                        inputMode="numeric"
                        maxLength="10"
                        minLength="10"
                      />
                      {person.phone && person.phone.length !== 10 && (
                        <span className="phone-error">Phone must be exactly 10 digits</span>
                      )}
                    </div>
                    
                    <div className="form-group">
                      <label>Position *</label>
                      <select
                        value={person.position}
                        onChange={(e) => handleContactPersonChange(index, 'position', e.target.value)}
                        className="position-select"
                      >
                        <option value="">Select Position</option>
                        {positionOptions.map(position => (
                          <option key={position} value={position}>{position}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              ))}
              
              <button
                type="button"
                onClick={addContactPerson}
                className="add-contact-btn"
              >
                + Add Another Contact Person
              </button>
            </div>

            <div className="form-actions">
              <button type="submit" className="submit-btn">
                {editingCompany ? 'Update Company' : 'Add Company'}
              </button>
              <button type="button" onClick={resetForm} className="cancel-btn">
                Cancel
              </button>
            </div>
          </form>
        </div>

        {/* List Section */}
        <div className="company-list-section">
          <div className="company-list-header">
            <h3>Saved Companies ({filteredCompanies.length})</h3>
            
            {/* NEW: Search Bar */}
            <div className="search-container">
              <input
                type="text"
                placeholder="Search companies or contacts..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="search-input"
              />
              {searchTerm && (
                <button 
                  onClick={() => setSearchTerm('')}
                  className="clear-search-btn"
                  title="Clear search"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {filteredCompanies.length === 0 ? (
            <div className="no-companies-message">
              {searchTerm ? (
                <p>No companies found with the given input</p>
              ) : (
                <p>No companies added yet. Add your first company using the form.</p>
              )}
            </div>
          ) : (
            <div className="companies-grid">
              {filteredCompanies.map(company => (
                <div key={company.id} className="company-card">
                  <div className="company-card-header">
                    <h4>{company.name}</h4>
                    <div className="company-actions">
                      <button
                        onClick={() => handleEdit(company)}
                        className="edit-btn"
                        title="Edit Company"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(company.id)}
                        className="delete-btn"
                        title="Delete Company"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                  
                  {company.contactPersons && company.contactPersons.length > 0 && (
                    <div className="contact-persons-list">
                      <h5>Contact Persons:</h5>
                      {company.contactPersons.map((person, index) => (
                        <div key={index} className="contact-person-item">
                          <strong>{person.name}</strong>
                          <div>📞 {person.phone}</div>
                          <div>💼 {person.position}</div>
                        </div>
                      ))}
                    </div>
                  )}
                  
                  <div className="company-footer">
                    <small>Updated: {new Date(company.updatedAt).toLocaleDateString()}</small>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CompanyDetails;