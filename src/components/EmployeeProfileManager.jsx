import React, { useState } from 'react';
import { format } from 'date-fns';
import EmployeeImage from './EmployeeImage';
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

  const handleAddNew = () => {
    setIsAdding(true);
    setIsEditing(false);
    setSelectedEmployee(null);
    setFormData({
      id: `emp${Date.now()}`,
      name: '',
      code: '',
      profilePic: '/employees/emp',
      phone: '',
      email: '',
      address: '',
      joinDate: format(new Date(), 'yyyy-MM-dd')
    });
  };

  const handleEdit = (employee) => {
    setSelectedEmployee(employee);
    setIsEditing(true);
    setIsAdding(false);
    setFormData({
      id: employee.id,
      name: employee.name || '',
      code: employee.code || '',
      profilePic: employee.profilePic || '/employees/emp',
      phone: employee.phone || '',
      email: employee.email || '',
      address: employee.address || '',
      joinDate: employee.joinDate || format(new Date(), 'yyyy-MM-dd')
    });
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
  };

  const handleSave = () => {
    if (!formData.name || !formData.code) {
      alert('Please fill in employee name and code.');
      return;
    }

    const updatedEmployees = [...employees];
    
    if (isAdding) {
      // Add new employee
      const newEmployee = {
        ...formData,
        profilePic: formData.profilePic || `/employees/${formData.id}`
      };
      updatedEmployees.push(newEmployee);
    } else if (isEditing && selectedEmployee) {
      // Update existing employee
      const index = updatedEmployees.findIndex(emp => emp.id === selectedEmployee.id);
      if (index !== -1) {
        updatedEmployees[index] = {
          ...updatedEmployees[index],
          ...formData,
          profilePic: formData.profilePic || updatedEmployees[index].profilePic
        };
      }
    }

    // Save to localStorage
    localStorage.setItem('maanWaterServiceEmployees', JSON.stringify(updatedEmployees));
    onEmployeesUpdate(updatedEmployees);
    
    // Reset form
    handleCancel();
    alert(isAdding ? 'Employee added successfully!' : 'Employee updated successfully!');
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

  const handleImagePathChange = (e) => {
    const value = e.target.value;
    // If user enters full path, use it; otherwise assume it's just the base name
    if (value.startsWith('/')) {
      setFormData({ ...formData, profilePic: value });
    } else if (value) {
      setFormData({ ...formData, profilePic: `/employees/${value}` });
    } else {
      setFormData({ ...formData, profilePic: `/employees/${formData.id}` });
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
                  />
                  <div className="employee-list-info">
                    <div className="employee-list-name">{employee.name}</div>
                    <div className="employee-list-code">{employee.code}</div>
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
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Enter employee name"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Employee Code *</label>
                  <input
                    type="text"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                    placeholder="e.g., EMP1"
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Profile Picture Path</label>
                  <input
                    type="text"
                    value={formData.profilePic}
                    onChange={handleImagePathChange}
                    placeholder="/employees/emp1 or just emp1"
                  />
                  <small className="form-hint">
                    Enter base path (e.g., /employees/emp1) or just filename (e.g., emp1). 
                    System will try .webp, .jpg, .jpeg, .png formats.
                  </small>
                </div>
                <div className="form-group">
                  <label>Join Date</label>
                  <input
                    type="date"
                    value={formData.joinDate}
                    onChange={(e) => setFormData({ ...formData, joinDate: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Phone Number</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="Enter phone number"
                  />
                </div>
                <div className="form-group">
                  <label>Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="Enter email address"
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Address</label>
                <textarea
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Enter address"
                  rows="3"
                />
              </div>

              {formData.profilePic && (
                <div className="profile-preview">
                  <label>Profile Picture Preview</label>
                  <div className="preview-container">
                    <EmployeeImage
                      basePath={formData.profilePic}
                      alt={formData.name || 'Employee'}
                      className="preview-image"
                      placeholderClassName="preview-placeholder"
                      placeholderText={formData.name.charAt(0) || '?'}
                    />
                  </div>
                </div>
              )}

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
                <EmployeeImage
                  basePath={selectedEmployee.profilePic || `/employees/${selectedEmployee.id}`}
                  alt={selectedEmployee.name}
                  className="detail-profile-pic"
                  placeholderClassName="detail-profile-placeholder"
                  placeholderText={selectedEmployee.name.charAt(0)}
                />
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

