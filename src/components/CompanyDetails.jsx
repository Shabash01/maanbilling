import React, { useState, useEffect } from 'react';
import './CompanyDetails.css';
import googleSheetsService from '../services/googleSheetsService';

const COMPANY_STORAGE_KEY = "maanWaterCompanyDetails";

export default function CompanyDetails({ onNavigate }) {
  const [companies, setCompanies] = useState([]);
  const [editingCompany, setEditingCompany] = useState(null);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [companyForm, setCompanyForm] = useState({
    id: '',
    name: '',
    address: '',
    phone: '',
    email: '',
    gstin: '',
    website: '',
    logo: '',
    contactPersons: []
  });
  const [errors, setErrors] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});

  // Validation functions (keep your existing validation functions here)
  const validatePhone = (phone) => {
    if (!phone) return { isValid: true, message: '' };
    const phoneRegex = /^[6-9]\d{9}$/;
    const isValid = phoneRegex.test(phone);
    return {
      isValid,
      message: isValid ? '' : 'Please enter a valid 10-digit Indian mobile number'
    };
  };

  const validateEmail = (email) => {
    if (!email) return { isValid: true, message: '' };
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const isValid = emailRegex.test(email);
    return {
      isValid,
      message: isValid ? '' : 'Please enter a valid email address'
    };
  };

  const validateGSTIN = (gstin) => {
    if (!gstin) return { isValid: true, message: '' };
    const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
    const isValid = gstinRegex.test(gstin.toUpperCase());
    return {
      isValid,
      message: isValid ? '' : 'Please enter a valid GSTIN (15 characters alphanumeric)'
    };
  };

  const validateWebsite = (website) => {
    if (!website) return { isValid: true, message: '' };
    try {
      const urlRegex = /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([/\w .-]*)*\/?$/;
      const isValid = urlRegex.test(website.toLowerCase());
      return {
        isValid,
        message: isValid ? '' : 'Please enter a valid website URL'
      };
    } catch {
      return { isValid: false, message: 'Please enter a valid website URL' };
    }
  };

  const validateContactPersonPhone = (phone) => {
    if (!phone) return { isValid: true, message: '' };
    return validatePhone(phone);
  };

  const validateContactPersonEmail = (email) => {
    if (!email) return { isValid: true, message: '' };
    return validateEmail(email);
  };

  const validateField = (field, value) => {
    switch (field) {
      case 'phone':
        return validatePhone(value);
      case 'email':
        return validateEmail(value);
      case 'gstin':
        return validateGSTIN(value);
      case 'website':
        return validateWebsite(value);
      default:
        return { isValid: true, message: '' };
    }
  };

  const handleFieldBlur = (field) => (e) => {
    const value = e.target.value;
    const validation = validateField(field, value);

    setFieldErrors(prev => ({
      ...prev,
      [field]: validation.message
    }));
  };

  const handleContactPersonFieldBlur = (index, field) => (e) => {
    const value = e.target.value;
    let validation = { isValid: true, message: '' };

    if (field === 'phone') {
      validation = validateContactPersonPhone(value);
    } else if (field === 'email') {
      validation = validateContactPersonEmail(value);
    }

    setFieldErrors(prev => ({
      ...prev,
      [`contact_${index}_${field}`]: validation.message
    }));
  };

  // Load companies from localStorage
  useEffect(() => {
    const loadCompanies = async () => {
      try {
        const savedCompanies = localStorage.getItem(COMPANY_STORAGE_KEY);
        const localCompanies = savedCompanies ? JSON.parse(savedCompanies) : [];
        const cloudCompanies = await googleSheetsService.getCompanyDetails();
        const companiesData = Array.isArray(cloudCompanies) && cloudCompanies.length
          ? cloudCompanies
          : Array.isArray(localCompanies) ? localCompanies : [];
        setCompanies(companiesData);
        localStorage.setItem(COMPANY_STORAGE_KEY, JSON.stringify(companiesData));
      } catch (error) {
        console.error('Error loading companies:', error);
        const savedCompanies = localStorage.getItem(COMPANY_STORAGE_KEY);
        setCompanies(savedCompanies ? JSON.parse(savedCompanies) : []);
      }
    };

    loadCompanies();
  }, []);

  // Save companies to localStorage
  const saveCompanies = (updatedCompanies) => {
    localStorage.setItem(COMPANY_STORAGE_KEY, JSON.stringify(updatedCompanies));
    setCompanies(updatedCompanies);

    // Sync to Google Sheets
    googleSheetsService.saveCompanyDetails(updatedCompanies).then(result => {
      if (!result.success) {
        console.error('Unable to sync client details:', result.error);
        alert(result.error || 'Client details were saved locally but could not be synced.');
      }
    });
  };

  // Handle form input changes with validation
  const handleInputChange = (field) => (e) => {
    const value = e.target.value;

    setCompanyForm(prev => ({
      ...prev,
      [field]: value
    }));

    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }

    if (['phone', 'email', 'gstin', 'website'].includes(field)) {
      const validation = validateField(field, value);
      setFieldErrors(prev => ({
        ...prev,
        [field]: validation.message
      }));
    }
  };

  // Handle contact person changes with validation
  const handleContactPersonChange = (index, field, value) => {
    const updatedContactPersons = [...companyForm.contactPersons];
    updatedContactPersons[index] = {
      ...updatedContactPersons[index],
      [field]: value
    };

    setCompanyForm(prev => ({
      ...prev,
      contactPersons: updatedContactPersons
    }));

    const errorKey = `contact_${index}_${field}`;
    if (errors[errorKey]) {
      setErrors(prev => ({
        ...prev,
        [errorKey]: ''
      }));
    }

    if (['phone', 'email'].includes(field)) {
      let validation = { isValid: true, message: '' };
      if (field === 'phone') {
        validation = validateContactPersonPhone(value);
      } else if (field === 'email') {
        validation = validateContactPersonEmail(value);
      }

      setFieldErrors(prev => ({
        ...prev,
        [errorKey]: validation.message
      }));
    }
  };

  // Add new contact person
  const addContactPerson = () => {
    setCompanyForm(prev => ({
      ...prev,
      contactPersons: [
        ...prev.contactPersons,
        { name: '', phone: '', email: '' }
      ]
    }));
  };

  // Remove contact person
  const removeContactPerson = (index) => {
    const updatedContactPersons = companyForm.contactPersons.filter((_, i) => i !== index);

    const newErrors = { ...errors };
    const newFieldErrors = { ...fieldErrors };

    ['name', 'phone', 'email'].forEach(field => {
      delete newErrors[`contact_${index}_${field}`];
      delete newFieldErrors[`contact_${index}_${field}`];
    });

    setErrors(newErrors);
    setFieldErrors(newFieldErrors);

    setCompanyForm(prev => ({
      ...prev,
      contactPersons: updatedContactPersons
    }));
  };

  // Handle logo upload
  const handleLogoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
      if (!validTypes.includes(file.type)) {
        alert('Please select a valid image file (JPEG, PNG, GIF)');
        return;
      }

      if (file.size > 2 * 1024 * 1024) {
        alert('Please select an image smaller than 2MB');
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        setCompanyForm(prev => ({
          ...prev,
          logo: event.target.result
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  // Validate entire form
  const validateForm = () => {
    const newErrors = {};
    const newFieldErrors = {};

    if (!companyForm.name.trim()) {
      newErrors.name = 'Company name is required';
    }

    const phoneValidation = validatePhone(companyForm.phone);
    if (!phoneValidation.isValid) {
      newFieldErrors.phone = phoneValidation.message;
    }

    const emailValidation = validateEmail(companyForm.email);
    if (!emailValidation.isValid) {
      newFieldErrors.email = emailValidation.message;
    }

    const gstinValidation = validateGSTIN(companyForm.gstin);
    if (!gstinValidation.isValid) {
      newFieldErrors.gstin = gstinValidation.message;
    }

    const websiteValidation = validateWebsite(companyForm.website);
    if (!websiteValidation.isValid) {
      newFieldErrors.website = websiteValidation.message;
    }

    companyForm.contactPersons.forEach((contact, index) => {
      if (contact.name && !contact.name.trim()) {
        newErrors[`contact_${index}_name`] = 'Contact person name is required if provided';
      }

      const contactPhoneValidation = validateContactPersonPhone(contact.phone);
      if (!contactPhoneValidation.isValid) {
        newFieldErrors[`contact_${index}_phone`] = contactPhoneValidation.message;
      }

      const contactEmailValidation = validateContactPersonEmail(contact.email);
      if (!contactEmailValidation.isValid) {
        newFieldErrors[`contact_${index}_email`] = contactEmailValidation.message;
      }
    });

    setErrors(newErrors);
    setFieldErrors(prev => ({ ...prev, ...newFieldErrors }));

    return Object.keys(newErrors).length === 0 &&
      Object.values(newFieldErrors).every(error => !error);
  };

  // Start adding new company
  const startAddNew = () => {
    setCompanyForm({
      id: `company_${Date.now()}`,
      name: '',
      address: '',
      phone: '',
      email: '',
      gstin: '',
      website: '',
      logo: '',
      contactPersons: []
    });
    setErrors({});
    setFieldErrors({});
    setIsAddingNew(true);
    setEditingCompany(null);
  };

  // Start editing company
  const startEdit = (company) => {
    setCompanyForm({ ...company });
    setErrors({});
    setFieldErrors({});
    setEditingCompany(company.id);
    setIsAddingNew(false);
  };

  // Cancel editing/adding
  const handleCancel = () => {
    setEditingCompany(null);
    setIsAddingNew(false);
    setCompanyForm({
      id: '',
      name: '',
      address: '',
      phone: '',
      email: '',
      gstin: '',
      website: '',
      logo: '',
      contactPersons: []
    });
    setErrors({});
    setFieldErrors({});
  };

  // Save company
  const handleSave = () => {
    if (!validateForm()) {
      alert('Please fix the validation errors before saving.');
      return;
    }

    let updatedCompanies;

    if (isAddingNew) {
      updatedCompanies = [...companies, companyForm];
    } else {
      updatedCompanies = companies.map(company =>
        company.id === editingCompany ? companyForm : company
      );
    }

    saveCompanies(updatedCompanies);

    const message = `Company ${isAddingNew ? 'added' : 'updated'} successfully!`;
    const hasDraft = localStorage.getItem('maanWaterBillingDraft');

    if (hasDraft && onNavigate) {
      if (window.confirm(`${message}\n\nWould you like to return to your draft invoice now?`)) {
        onNavigate('billing');
      }
    } else {
      alert(message);
    }

    handleCancel();
  };

  // Delete company
  const handleDelete = (companyId) => {
    if (window.confirm('Are you sure you want to delete this company?')) {
      const updatedCompanies = companies.filter(company => company.id !== companyId);
      saveCompanies(updatedCompanies);
      alert('Company deleted successfully!');
    }
  };

  // Format GSTIN for display
  const formatGSTIN = (gstin) => {
    if (!gstin) return '';
    return gstin.toUpperCase();
  };

  // Format phone number for display
  const formatPhone = (phone) => {
    if (!phone) return '';
    return phone.replace(/(\d{3})(\d{3})(\d{4})/, '$1-$2-$3');
  };

  return (
    <div className="company-details">
      <div className="company-header">
        <h3>🏢 Company Management</h3>
        <p>Manage company information and contact persons for billing</p>
      </div>

      {/* Action Buttons */}
      <div className="company-actions">
        <button onClick={startAddNew} className="add-company-btn">
          ➕ Add New Company
        </button>
        <div className="companies-count">
          {companies.length} company(s) registered
        </div>
      </div>

      {/* Company Form */}
      {(isAddingNew || editingCompany) && (
        <div className="company-form-container">
          <div className="company-form">
            {/* UPDATED: Form Header with properly sized cancel button */}
            <div className="form-header">
              <h4>{isAddingNew ? 'Add New Company' : 'Edit Company'}</h4>
              <button onClick={handleCancel} className="cancel-form-btn">
                Cancel
              </button>
            </div>

            <div className="form-section">
              <h5>Basic Information</h5>

              <div className="form-group">
                <label>Company Name *</label>
                <input
                  type="text"
                  value={companyForm.name}
                  onChange={handleInputChange('name')}
                  placeholder="Enter company name"
                  className={`form-input ${errors.name ? 'error' : ''}`}
                />
                {errors.name && <div className="error-message">{errors.name}</div>}
              </div>

              <div className="form-group">
                <label>Company Logo</label>
                <div className="logo-upload-section">
                  {companyForm.logo && (
                    <div className="logo-preview">
                      <img src={companyForm.logo} alt="Company Logo Preview" />
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/gif"
                    onChange={handleLogoUpload}
                    className="logo-upload-input"
                  />
                  <small>Upload company logo (optional, max 2MB, JPEG/PNG/GIF)</small>
                </div>
              </div>
            </div>

            <div className="form-section">
              <h5>Company Contact Information</h5>

              <div className="form-group">
                <label>Address</label>
                <textarea
                  value={companyForm.address}
                  onChange={handleInputChange('address')}
                  placeholder="Enter company address"
                  rows="3"
                  className="form-textarea"
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Phone Number</label>
                  <input
                    type="tel"
                    value={companyForm.phone}
                    onChange={handleInputChange('phone')}
                    onBlur={handleFieldBlur('phone')}
                    placeholder="Enter 10-digit mobile number"
                    className={`form-input ${fieldErrors.phone ? 'error' : ''}`}
                    maxLength="10"
                  />
                  {fieldErrors.phone && <div className="error-message">{fieldErrors.phone}</div>}
                  {companyForm.phone && !fieldErrors.phone && (
                    <div className="success-message">✓ Valid mobile number</div>
                  )}
                </div>

                <div className="form-group">
                  <label>Email</label>
                  <input
                    type="email"
                    value={companyForm.email}
                    onChange={handleInputChange('email')}
                    onBlur={handleFieldBlur('email')}
                    placeholder="Enter email address"
                    className={`form-input ${fieldErrors.email ? 'error' : ''}`}
                  />
                  {fieldErrors.email && <div className="error-message">{fieldErrors.email}</div>}
                  {companyForm.email && !fieldErrors.email && (
                    <div className="success-message">✓ Valid email</div>
                  )}
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>GSTIN</label>
                  <input
                    type="text"
                    value={companyForm.gstin}
                    onChange={handleInputChange('gstin')}
                    onBlur={handleFieldBlur('gstin')}
                    placeholder="Enter 15-character GSTIN"
                    className={`form-input ${fieldErrors.gstin ? 'error' : ''}`}
                    maxLength="15"
                    style={{ textTransform: 'uppercase' }}
                  />
                  {fieldErrors.gstin && <div className="error-message">{fieldErrors.gstin}</div>}
                  {companyForm.gstin && !fieldErrors.gstin && (
                    <div className="success-message">✓ Valid GSTIN format</div>
                  )}
                </div>

                <div className="form-group">
                  <label>Website</label>
                  <input
                    type="url"
                    value={companyForm.website}
                    onChange={handleInputChange('website')}
                    onBlur={handleFieldBlur('website')}
                    placeholder="Enter website URL"
                    className={`form-input ${fieldErrors.website ? 'error' : ''}`}
                  />
                  {fieldErrors.website && <div className="error-message">{fieldErrors.website}</div>}
                  {companyForm.website && !fieldErrors.website && (
                    <div className="success-message">✓ Valid website URL</div>
                  )}
                </div>
              </div>
            </div>

            {/* Contact Persons Section */}
            <div className="form-section">
              <div className="section-header">
                <h5>Contact Persons</h5>
                <button type="button" onClick={addContactPerson} className="add-contact-btn">
                  👤 Add Contact Person
                </button>
              </div>

              {companyForm.contactPersons.length === 0 ? (
                <div className="no-contacts-message">
                  <p>No contact persons added. Click "Add Contact Person" to add one.</p>
                </div>
              ) : (
                companyForm.contactPersons.map((contact, index) => (
                  <div key={index} className="contact-person-card">
                    <div className="contact-person-header">
                      <h6>Contact Person #{index + 1}</h6>
                      <button
                        type="button"
                        onClick={() => removeContactPerson(index)}
                        className="remove-contact-btn"
                      >
                        🗑️ Remove
                      </button>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Name {contact.phone || contact.email ? '*' : ''}</label>
                        <input
                          type="text"
                          value={contact.name}
                          onChange={(e) => handleContactPersonChange(index, 'name', e.target.value)}
                          placeholder="Enter contact person name"
                          className={`form-input ${errors[`contact_${index}_name`] ? 'error' : ''}`}
                        />
                        {errors[`contact_${index}_name`] && (
                          <div className="error-message">{errors[`contact_${index}_name`]}</div>
                        )}
                      </div>

                      <div className="form-group">
                        <label>Phone</label>
                        <input
                          type="tel"
                          value={contact.phone}
                          onChange={(e) => handleContactPersonChange(index, 'phone', e.target.value)}
                          onBlur={handleContactPersonFieldBlur(index, 'phone')}
                          placeholder="Enter 10-digit mobile number"
                          className={`form-input ${fieldErrors[`contact_${index}_phone`] ? 'error' : ''}`}
                          maxLength="10"
                        />
                        {fieldErrors[`contact_${index}_phone`] && (
                          <div className="error-message">{fieldErrors[`contact_${index}_phone`]}</div>
                        )}
                        {contact.phone && !fieldErrors[`contact_${index}_phone`] && (
                          <div className="success-message">✓ Valid mobile number</div>
                        )}
                      </div>
                    </div>

                    <div className="form-group">
                      <label>Email</label>
                      <input
                        type="email"
                        value={contact.email}
                        onChange={(e) => handleContactPersonChange(index, 'email', e.target.value)}
                        onBlur={handleContactPersonFieldBlur(index, 'email')}
                        placeholder="Enter email address"
                        className={`form-input ${fieldErrors[`contact_${index}_email`] ? 'error' : ''}`}
                      />
                      {fieldErrors[`contact_${index}_email`] && (
                        <div className="error-message">{fieldErrors[`contact_${index}_email`]}</div>
                      )}
                      {contact.email && !fieldErrors[`contact_${index}_email`] && (
                        <div className="success-message">✓ Valid email</div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* UPDATED: Form Actions with properly sized buttons */}
            <div className="form-actions">
              <button onClick={handleSave} className="save-company-btn">
                💾 {isAddingNew ? 'Add Company' : 'Update Company'}
              </button>
              <button onClick={handleCancel} className="cancel-company-btn">
                ❌ Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Companies List */}
      {!isAddingNew && !editingCompany && (
        <div className="companies-list">
          {companies.length === 0 ? (
            <div className="no-companies-message">
              <div className="empty-state">
                <h4>No Companies Added Yet</h4>
                <p>Click "Add New Company" to create your first company profile.</p>
                <button onClick={startAddNew} className="add-first-company-btn">
                  ➕ Add Your First Company
                </button>
              </div>
            </div>
          ) : (
            <div className="companies-grid">
              {companies.map((company) => (
                <div key={company.id} className="company-card">
                  <div className="company-card-header">
                    {company.logo && (
                      <div className="company-logo">
                        <img src={company.logo} alt={company.name} />
                      </div>
                    )}
                    <div className="company-title">
                      <h4>{company.name}</h4>
                      {company.gstin && (
                        <span className="gstin-badge" title="GSTIN">
                          🏷️ {formatGSTIN(company.gstin)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="company-details">
                    {company.address && (
                      <div className="detail-item">
                        <label>📍 Address:</label>
                        <span>{company.address}</span>
                      </div>
                    )}
                    {company.phone && (
                      <div className="detail-item">
                        <label>📞 Phone:</label>
                        <span>{formatPhone(company.phone)}</span>
                      </div>
                    )}
                    {company.email && (
                      <div className="detail-item">
                        <label>📧 Email:</label>
                        <span>{company.email}</span>
                      </div>
                    )}
                    {company.website && (
                      <div className="detail-item">
                        <label>🌐 Website:</label>
                        <span>
                          <a href={company.website.startsWith('http') ? company.website : `https://${company.website}`}
                            target="_blank"
                            rel="noopener noreferrer">
                            {company.website}
                          </a>
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Contact Persons */}
                  {company.contactPersons && company.contactPersons.length > 0 && (
                    <div className="contact-persons-section">
                      <h5>👥 Contact Persons:</h5>
                      <div className="contact-persons-list">
                        {company.contactPersons.map((contact, index) => (
                          <div key={index} className="contact-person-item">
                            <strong>{contact.name}</strong>
                            {contact.phone && <span>📞 {formatPhone(contact.phone)}</span>}
                            {contact.email && <span>📧 {contact.email}</span>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="company-card-actions">
                    <button onClick={() => startEdit(company)} className="edit-btn">
                      ✏️ Edit
                    </button>
                    <button onClick={() => handleDelete(company.id)} className="delete-btn">
                      🗑️ Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Usage Instructions */}
      <div className="company-usage-info">
        <h4>💡 Validation Rules</h4>
        <ul>
          <li><strong>Mobile Number:</strong> 10 digits, must start with 6-9</li>
          <li><strong>Email:</strong> Valid email format (user@domain.com)</li>
          <li><strong>GSTIN:</strong> 15 characters alphanumeric format</li>
          <li><strong>Website:</strong> Valid URL format</li>
          <li><strong>Logo:</strong> JPEG/PNG/GIF, max 2MB</li>
          <li>Contact person name is required if phone or email is provided</li>
        </ul>
      </div>
    </div>
  );
}