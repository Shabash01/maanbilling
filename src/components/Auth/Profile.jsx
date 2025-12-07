import React, { useState, useEffect } from 'react';
import './Profile.css';

const Profile = ({ currentUser, onUpdateUser }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    username: '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
    contact: {
      name: '',
      phone: '',
      email: '',
      address: ''
    }
  });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (currentUser) {
      setFormData({
        username: currentUser.username || '',
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
        contact: currentUser.contact || {
          name: '',
          phone: '',
          email: '',
          address: ''
        }
      });
    }
  }, [currentUser]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleContactChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      contact: {
        ...prev.contact,
        [name]: value
      }
    }));
  };

  const validateForm = () => {
    if (formData.newPassword && formData.newPassword !== formData.confirmPassword) {
      setError('New passwords do not match');
      return false;
    }
    if (formData.newPassword && formData.newPassword.length < 3) {
      setError('Password must be at least 3 characters long');
      return false;
    }
    return true;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!validateForm()) return;

    try {
      const users = JSON.parse(localStorage.getItem('appUsers') || '[]');
      const currentUsers = users.length > 0 ? users : [
        {
          id: '1',
          username: 'Master',
          password: '123',
          role: 'admin',
          contact: { name: 'Administrator', phone: '', email: '', address: '' },
          canChangeCredentials: true
        },
        {
          id: '2',
          username: 'service provider',
          password: '456',
          role: 'employee',
          contact: { name: 'Service Provider', phone: '', email: '', address: '' },
          canChangeCredentials: true
        }
      ];

      const userIndex = currentUsers.findIndex(u => u.id === currentUser.id);
      
      if (userIndex === -1) {
        setError('User not found');
        return;
      }

      // Verify current password if changing credentials
      if (formData.currentPassword && currentUsers[userIndex].password !== formData.currentPassword) {
        setError('Current password is incorrect');
        return;
      }

      // Update user data
      const updatedUser = {
        ...currentUsers[userIndex],
        username: formData.username,
        contact: formData.contact
      };

      // Update password if provided
      if (formData.newPassword) {
        updatedUser.password = formData.newPassword;
      }

      currentUsers[userIndex] = updatedUser;

      // Update localStorage
      localStorage.setItem('appUsers', JSON.stringify(currentUsers));
      
      // Update current user session
      const updatedCurrentUser = {
        ...currentUser,
        username: formData.username,
        contact: formData.contact
      };
      localStorage.setItem('currentUser', JSON.stringify(updatedCurrentUser));
      
      onUpdateUser(updatedCurrentUser);
      setMessage('Profile updated successfully!');
      setIsEditing(false);
      
      // Clear password fields
      setFormData(prev => ({
        ...prev,
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      }));

    } catch (err) {
      setError('Failed to update profile');
    }
  };

  if (!currentUser) {
    return <div>Please log in to view profile</div>;
  }

  return (
    <div className="profile-container">
      <div className="profile-header">
        <h1>👤 User Profile</h1>
        <p>Manage your account settings and contact information</p>
      </div>

      <div className="profile-card">
        <div className="profile-section">
          <div className="section-header">
            <h3>Account Information</h3>
            <button 
                onClick={() => setIsEditing(!isEditing)}
                className="fixed-edit-btn"
            >
                {isEditing ? '❌ Cancel' : '✏️ Edit Profile'}
            </button>
          </div>

          <form onSubmit={handleSave} className="profile-form">
            {message && <div className="success-message">{message}</div>}
            {error && <div className="error-message">{error}</div>}

            <div className="form-grid">
              <div className="form-group">
                <label>Username *</label>
                <input
                  type="text"
                  name="username"
                  value={formData.username}
                  onChange={handleInputChange}
                  required
                  disabled={!isEditing}
                />
              </div>

              <div className="form-group">
                <label>Role</label>
                <input
                  type="text"
                  value={currentUser.role}
                  disabled
                  className="disabled-input"
                />
              </div>

              <div className="form-group">
                <label>Full Name *</label>
                <input
                  type="text"
                  name="name"
                  value={formData.contact.name}
                  onChange={handleContactChange}
                  required
                  disabled={!isEditing}
                />
              </div>

              <div className="form-group">
                <label>Phone</label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.contact.phone}
                  onChange={handleContactChange}
                  disabled={!isEditing}
                />
              </div>

              <div className="form-group">
                <label>Email</label>
                <input
                  type="email"
                  name="email"
                  value={formData.contact.email}
                  onChange={handleContactChange}
                  disabled={!isEditing}
                />
              </div>

              <div className="form-group full-width">
                <label>Address</label>
                <textarea
                  name="address"
                  value={formData.contact.address}
                  onChange={handleContactChange}
                  disabled={!isEditing}
                  rows="3"
                />
              </div>
            </div>

            {currentUser.canChangeCredentials && (
              <div className="password-section">
                <h4>Change Password</h4>
                <div className="form-grid">
                  <div className="form-group">
                    <label>Current Password</label>
                    <input
                      type="password"
                      name="currentPassword"
                      value={formData.currentPassword}
                      onChange={handleInputChange}
                      disabled={!isEditing}
                      placeholder="Enter current password"
                    />
                  </div>

                  <div className="form-group">
                    <label>New Password</label>
                    <input
                      type="password"
                      name="newPassword"
                      value={formData.newPassword}
                      onChange={handleInputChange}
                      disabled={!isEditing}
                      placeholder="Enter new password"
                    />
                  </div>

                  <div className="form-group">
                    <label>Confirm New Password</label>
                    <input
                      type="password"
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleInputChange}
                      disabled={!isEditing}
                      placeholder="Confirm new password"
                    />
                  </div>
                </div>
              </div>
            )}

            {isEditing && (
              <div className="form-actions">
                <button type="submit" className="save-btn">
                  Save Changes
                </button>
                <button 
                  type="button" 
                  onClick={() => setIsEditing(false)}
                  className="cancel-btn"
                >
                  Cancel
                </button>
              </div>
            )}
          </form>
        </div>

        <div className="profile-info">
          <h4>Profile Information</h4>
          <div className="info-grid">
            <div className="info-item">
              <span className="info-label">User ID:</span>
              <span className="info-value">{currentUser.id}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Role:</span>
              <span className="info-value role-badge">{currentUser.role}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Username:</span>
              <span className="info-value">{currentUser.username}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Full Name:</span>
              <span className="info-value">{currentUser.contact?.name || 'Not set'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;