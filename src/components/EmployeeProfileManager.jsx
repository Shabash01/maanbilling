import React, { useState } from 'react';
import { format } from 'date-fns';
import EmployeeImage from './EmployeeImage';
import googleSheetsService from '../services/googleSheetsService';
import './EmployeeProfileManager.css';

function EmployeeProfileManager({ employees = [], onEmployeesUpdate }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [formData, setFormData] = useState({
    id: '',
    name: '',
    code: '',
    profilePic: '',
    phone: '',
    email: '',
    address: '',
    joinDate: ''
  });
  const [errors, setErrors] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});

  // Validation functions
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

  // Real-time field validation
  const validateField = (field, value) => {
    switch (field) {
      case 'phone':
        return validatePhone(value);
      case 'email':
        return validateEmail(value);
      default:
        return { isValid: true, message: '' };
    }
  };

  // Handle field blur for validation
  const handleFieldBlur = (field) => (e) => {
    const value = e.target.value;
    const validation = validateField(field, value);
    
    setFieldErrors(prev => ({
      ...prev,
      [field]: validation.message
    }));
  };

  const filteredEmployees = employees.filter(emp => {
    const searchLower = searchTerm.toLowerCase();
    return (
      emp.name.toLowerCase().includes(searchLower) ||
      emp.code.toLowerCase().includes(searchLower) ||
      emp.id.toLowerCase().includes(searchLower) ||
      (emp.phone && emp.phone.toLowerCase().includes(searchLower)) ||
      (emp.email && emp.email.toLowerCase().includes(searchLower))
    );
  });

  // Handle profile picture upload
  const handleProfilePictureUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file type
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
      if (!validTypes.includes(file.type)) {
        alert('Please select a valid image file (JPEG, PNG, GIF)');
        e.target.value = ''; // Clear the input
        return;
      }
      
      // Validate file size (max 2MB)
      if (file.size > 2 * 1024 * 1024) {
        alert('Please select an image smaller than 2MB');
        e.target.value = ''; // Clear the input
        return;
      }
      
      const reader = new FileReader();
      reader.onload = (event) => {
        setFormData(prev => ({
          ...prev,
          profilePic: event.target.result
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  // Remove profile picture
  const handleRemoveProfilePicture = () => {
    setFormData(prev => ({
      ...prev,
      profilePic: ''
    }));
    // Clear the file input
    const fileInput = document.querySelector('.profile-upload-input');
    if (fileInput) {
      fileInput.value = '';
    }
  };

  const handleAddNew = () => {
    setIsAdding(true);
    setIsEditing(false);
    setSelectedEmployee(null);
    setFormData({
      id: `emp${Date.now()}`,
      name: '',
      code: '',
      profilePic: '',
      phone: '',
      email: '',
      address: '',
      joinDate: format(new Date(), 'yyyy-MM-dd')
    });
    setErrors({});
    setFieldErrors({});
  };

  const handleEdit = (employee) => {
    setSelectedEmployee(employee);
    setIsEditing(true);
    setIsAdding(false);
    setFormData({
      id: employee.id,
      name: employee.name || '',
      code: employee.code || '',
      profilePic: employee.profilePic || '',
      phone: employee.phone || '',
      email: employee.email || '',
      address: employee.address || '',
      joinDate: employee.joinDate || format(new Date(), 'yyyy-MM-dd')
    });
    setErrors({});
    setFieldErrors({});
  };

  const handleCancel = () => {
    setIsEditing(false);
    setIsAdding(false);
    setSelectedEmployee(null);
    setFormData({
      id: '',
      name: '',
      code: '',
      profilePic: '',
      phone: '',
      email: '',
      address: '',
      joinDate: ''
    });
    setErrors({});
    setFieldErrors({});
  };

  // Validate entire form
  const validateForm = () => {
    const newErrors = {};
    const newFieldErrors = {};

    // Validate required fields
    if (!formData.name.trim()) {
      newErrors.name = 'Employee name is required';
    }

    if (!formData.code.trim()) {
      newErrors.code = 'Employee code is required';
    }

    // Validate phone
    const phoneValidation = validatePhone(formData.phone);
    if (!phoneValidation.isValid) {
      newFieldErrors.phone = phoneValidation.message;
    }

    // Validate email
    const emailValidation = validateEmail(formData.email);
    if (!emailValidation.isValid) {
      newFieldErrors.email = emailValidation.message;
    }

    setErrors(newErrors);
    setFieldErrors(prev => ({ ...prev, ...newFieldErrors }));

    return Object.keys(newErrors).length === 0 && 
           Object.values(newFieldErrors).every(error => !error);
  };

  const handleSave = async () => {
    if (!validateForm()) {
      alert('Please fix the validation errors before saving.');
      return;
    }

    const updatedEmployees = [...employees];
    let savedEmployee;
    
    if (isAdding) {
      // Add new employee
      savedEmployee = {
        ...formData,
        profilePic: formData.profilePic || '',
        status: 'active',
        createdAt: new Date().toISOString()
      };
      updatedEmployees.push(savedEmployee);
    } else if (isEditing && selectedEmployee) {
      // Update existing employee
      const index = updatedEmployees.findIndex(emp => emp.id === selectedEmployee.id);
      if (index !== -1) {
        savedEmployee = {
          ...updatedEmployees[index],
          ...formData,
          profilePic: formData.profilePic || updatedEmployees[index].profilePic
        };
        updatedEmployees[index] = savedEmployee;
      }
    }

    if (!savedEmployee) return;
    try {
      const result = await googleSheetsService.saveEmployee(savedEmployee);
      if (!result.success) throw new Error(result.error || 'Unable to save employee.');
      localStorage.setItem('maanWaterServiceEmployees', JSON.stringify(updatedEmployees));
      onEmployeesUpdate(updatedEmployees);
      handleCancel();
      alert(isAdding ? 'Employee added successfully!' : 'Employee updated successfully!');
    } catch (error) {
      console.error('Error saving employee:', error);
      alert(error.message || 'Unable to save employee. Please try again.');
    }
  };

  const handleDelete = (employee) => {
    if (window.confirm(`Are you sure you want to delete ${employee.name}? This action cannot be undone.`)) {
      const updatedEmployees = employees.filter(emp => emp.id !== employee.id);
      localStorage.setItem('maanWaterServiceEmployees', JSON.stringify(updatedEmployees));
      onEmployeesUpdate(updatedEmployees);
      if (selectedEmployee && selectedEmployee.id === employee.id) {
        handleCancel();
      }
      alert('Employee deleted successfully!');
    }
  };

  // Handle input changes with validation
  const handleInputChange = (field) => (e) => {
    const value = e.target.value;
    
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }

    // Real-time validation for specific fields
    if (['phone', 'email'].includes(field)) {
      const validation = validateField(field, value);
      setFieldErrors(prev => ({
        ...prev,
        [field]: validation.message
      }));
    }
  };

  return (
    <div className="employee-profile-manager">
      <div className="manager-header">
        <h2>Employee Profile Management</h2>
        <button className="add-employee-btn" onClick={handleAddNew}>
          ➕ Add New Employee
        </button>
      </div>

      <div className="search-section">
        <input
          type="text"
          placeholder="Search employees by name, code, phone, or email..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="employee-search-input"
        />
      </div>

      <div className="manager-content">
        <div className="employees-list-section">
          <h3>Employees ({filteredEmployees.length})</h3>
          <div className="employees-list">
            {filteredEmployees.length === 0 ? (
              <div className="no-employees">
                <p>No employees found.</p>
                {employees.length === 0 && (
                  <p>Click "Add New Employee" to get started.</p>
                )}
              </div>
            ) : (
              filteredEmployees.map(employee => (
                <div
                  key={employee.id}
                  className={`employee-list-item ${selectedEmployee?.id === employee.id ? 'selected' : ''}`}
                  onClick={() => handleEdit(employee)}
                >
                  <EmployeeImage
                    basePath={employee.profilePic || `/employees/${employee.id}`}
                    alt={employee.name}
                    className="employee-list-pic"
                    placeholderClassName="employee-list-placeholder"
                    placeholderText={employee.name.charAt(0)}
                    size="medium"
                  />
                  <div className="employee-list-info">
                    <div className="employee-list-name">{employee.name}</div>
                    <div className="employee-list-code">{employee.code}</div>
                    {employee.phone && (
                      <div className="employee-list-phone">📞 {employee.phone}</div>
                    )}
                  </div>
                  <div className="employee-list-actions">
                    <button
                      className="edit-btn-small"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleEdit(employee);
                      }}
                    >
                      ✏️
                    </button>
                    <button
                      className="delete-btn-small"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(employee);
                      }}
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {(isAdding || isEditing) && (
          <div className="employee-form-section">
            <div className="form-header">
              <h3>{isAdding ? 'Add New Employee' : 'Edit Employee'}</h3>
              <button className="close-btn" onClick={handleCancel}>✕</button>
            </div>

            <div className="employee-form">
              <div className="form-row">
                <div className="form-group">
                  <label>Employee Name *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={handleInputChange('name')}
                    placeholder="Enter employee name"
                    className={`form-input ${errors.name ? 'error' : ''}`}
                    required
                  />
                  {errors.name && <div className="error-message">{errors.name}</div>}
                </div>
                <div className="form-group">
                  <label>Employee Code *</label>
                  <input
                    type="text"
                    value={formData.code}
                    onChange={handleInputChange('code')}
                    placeholder="e.g., EMP1"
                    className={`form-input ${errors.code ? 'error' : ''}`}
                    required
                  />
                  {errors.code && <div className="error-message">{errors.code}</div>}
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Phone Number</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={handleInputChange('phone')}
                    onBlur={handleFieldBlur('phone')}
                    placeholder="Enter 10-digit mobile number"
                    className={`form-input ${fieldErrors.phone ? 'error' : ''}`}
                    maxLength="10"
                  />
                  {fieldErrors.phone && <div className="error-message">{fieldErrors.phone}</div>}
                  {formData.phone && !fieldErrors.phone && (
                    <div className="success-message">✓ Valid mobile number</div>
                  )}
                </div>
                <div className="form-group">
                  <label>Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={handleInputChange('email')}
                    onBlur={handleFieldBlur('email')}
                    placeholder="Enter email address"
                    className={`form-input ${fieldErrors.email ? 'error' : ''}`}
                  />
                  {fieldErrors.email && <div className="error-message">{fieldErrors.email}</div>}
                  {formData.email && !fieldErrors.email && (
                    <div className="success-message">✓ Valid email</div>
                  )}
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Join Date</label>
                  <input
                    type="date"
                    value={formData.joinDate}
                    onChange={handleInputChange('joinDate')}
                    className="form-input"
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Address</label>
                <textarea
                  value={formData.address}
                  onChange={handleInputChange('address')}
                  placeholder="Enter address"
                  rows="3"
                  className="form-textarea"
                />
              </div>

              {/* Profile Picture Upload Section */}
              <div className="form-group">
                <label>Profile Picture</label>
                <div className="profile-upload-section">
                  {formData.profilePic ? (
                    <div className="profile-preview">
                      <div className="preview-container">
                        <img 
                          src={formData.profilePic} 
                          alt="Profile Preview" 
                          className="preview-image"
                        />
                        <button 
                          type="button"
                          onClick={handleRemoveProfilePicture}
                          className="remove-pic-btn"
                        >
                          🗑️ Remove
                        </button>
                      </div>
                    </div>
                  ) : null}
                  
                  <input
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/gif"
                    onChange={handleProfilePictureUpload}
                    className="profile-upload-input"
                  />
                  <small>Upload employee profile picture (optional, max 2MB, JPEG/PNG/GIF)</small>
                </div>
              </div>

              <div className="form-actions">
                <button className="save-btn" onClick={handleSave}>
                  💾 {isAdding ? 'Add Employee' : 'Save Changes'}
                </button>
                <button className="cancel-btn" onClick={handleCancel}>
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {!isAdding && !isEditing && selectedEmployee && (
          <div className="employee-view-section">
            <div className="view-header">
              <h3>Employee Details</h3>
              <button className="close-btn" onClick={handleCancel}>✕</button>
            </div>
            <div className="employee-details-view">
              <div className="detail-profile">
                {selectedEmployee.profilePic ? (
                  <img 
                    src={selectedEmployee.profilePic} 
                    alt={selectedEmployee.name}
                    className="detail-profile-pic"
                  />
                ) : (
                  <div className="detail-profile-placeholder">
                    {selectedEmployee.name.charAt(0)}
                  </div>
                )}
              </div>
              <div className="detail-info">
                <div className="detail-item">
                  <strong>Name:</strong> {selectedEmployee.name}
                </div>
                <div className="detail-item">
                  <strong>Code:</strong> {selectedEmployee.code}
                </div>
                {selectedEmployee.phone && (
                  <div className="detail-item">
                    <strong>Phone:</strong> {selectedEmployee.phone}
                  </div>
                )}
                {selectedEmployee.email && (
                  <div className="detail-item">
                    <strong>Email:</strong> {selectedEmployee.email}
                  </div>
                )}
                {selectedEmployee.address && (
                  <div className="detail-item">
                    <strong>Address:</strong> {selectedEmployee.address}
                  </div>
                )}
                {selectedEmployee.joinDate && (
                  <div className="detail-item">
                    <strong>Join Date:</strong> {format(new Date(selectedEmployee.joinDate), 'MMMM dd, yyyy')}
                  </div>
                )}
              </div>
              <div className="view-actions">
                <button className="edit-btn" onClick={() => handleEdit(selectedEmployee)}>
                  ✏️ Edit Profile
                </button>
                <button className="delete-btn" onClick={() => handleDelete(selectedEmployee)}>
                  🗑️ Delete Employee
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default EmployeeProfileManager;