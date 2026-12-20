// src/components/Auth/Profile.jsx - Updated with password management
import React, { useState, useEffect } from 'react';
import bcrypt from 'bcryptjs';
import './Profile.css';

const Profile = ({ user, onUpdate, onCancel }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    role: '',
    profileImage: null,
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [previewImage, setPreviewImage] = useState(null);
  const [passwordError, setPasswordError] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '',
        address: user.address || '',
        role: user.role || 'Administrator',
        profileImage: user.profileImage || null,
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
      if (user.profileImage) {
        setPreviewImage(user.profileImage);
      }
    }
  }, [user]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear password error when user types
    if (name.includes('Password')) {
      setPasswordError('');
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file size (max 2MB)
      if (file.size > 2 * 1024 * 1024) {
        alert('Image size should be less than 2MB');
        return;
      }
      
      // Validate file type
      if (!file.type.startsWith('image/')) {
        alert('Please select an image file');
        return;
      }

      // Create a preview URL
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewImage(reader.result);
        setFormData(prev => ({
          ...prev,
          profileImage: reader.result
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = () => {
    setPreviewImage(null);
    setFormData(prev => ({
      ...prev,
      profileImage: null
    }));
  };

  const validateCurrentPassword = async () => {
    if (!formData.currentPassword) {
      return { valid: false, error: 'Current password is required' };
    }

    try {
      // Get user from storage to verify current password
      const storedUsers = localStorage.getItem('maanWaterServiceUsers');
      if (!storedUsers) return { valid: false, error: 'User not found' };

      const users = JSON.parse(storedUsers);
      const currentUser = users.find(u => u.id === user.id);
      
      if (!currentUser) return { valid: false, error: 'User not found' };

      const isValid = await bcrypt.compare(formData.currentPassword, currentUser.password);
      
      return { 
        valid: isValid, 
        error: isValid ? '' : 'Current password is incorrect' 
      };
    } catch (error) {
      console.error('Password validation error:', error);
      return { valid: false, error: 'Password verification failed' };
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setPasswordError('');
    
    // Check if password is being changed
    const isPasswordChange = formData.newPassword || formData.confirmPassword || formData.currentPassword;
    
    if (isPasswordChange) {
      setIsChangingPassword(true);
      
      // Validate all password fields are filled
      if (!formData.currentPassword || !formData.newPassword || !formData.confirmPassword) {
        setPasswordError('All password fields are required for password change');
        setIsChangingPassword(false);
        return;
      }
      
      if (formData.newPassword.length < 8) {
        setPasswordError('New password must be at least 8 characters long');
        setIsChangingPassword(false);
        return;
      }
      
      if (formData.newPassword !== formData.confirmPassword) {
        setPasswordError('New passwords do not match');
        setIsChangingPassword(false);
        return;
      }
      
      // Verify current password
      const validation = await validateCurrentPassword();
      if (!validation.valid) {
        setPasswordError(validation.error);
        setIsChangingPassword(false);
        return;
      }
    }

    // Create updated user object
    const updatedUser = {
      ...user,
      name: formData.name.trim(),
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      address: formData.address.trim(),
      role: formData.role,
      profileImage: formData.profileImage,
      lastUpdated: new Date().toISOString()
    };

    // If password was changed, add the hashed password
    if (isPasswordChange) {
      try {
        const hashedPassword = await bcrypt.hash(formData.newPassword, 10);
        updatedUser.newPassword = hashedPassword;
      } catch (error) {
        console.error('Password hashing error:', error);
        setPasswordError('Failed to secure new password');
        setIsChangingPassword(false);
        return;
      }
    }

    // Call the update function
    onUpdate(updatedUser);
    setIsChangingPassword(false);
  };

  const handleCancel = () => {
    // Clear password fields
    setFormData(prev => ({
      ...prev,
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    }));
    setPasswordError('');
    onCancel();
  };

  const generateSecurePassword = () => {
    const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
    let password = '';
    for (let i = 0; i < 12; i++) {
      password += charset.charAt(Math.floor(Math.random() * charset.length));
    }
    
    setFormData(prev => ({
      ...prev,
      newPassword: password,
      confirmPassword: password
    }));
  };

  return (
    <div className="profile-container">
      <form onSubmit={handleSubmit} className="profile-form">
        <div className="profile-header">
          <h2>User Profile</h2>
          <p className="profile-subtitle">Manage your account settings</p>
        </div>

        {/* Profile Image Section */}
        <div className="profile-image-section">
          <div className="image-preview">
            {previewImage ? (
              <img src={previewImage} alt="Profile Preview" className="profile-preview" />
            ) : (
              <div className="profile-placeholder">
                <span className="placeholder-icon">👤</span>
              </div>
            )}
          </div>
          <div className="image-actions">
            <label className="image-upload-btn">
              📷 Upload Photo (max 2MB)
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                style={{ display: 'none' }}
              />
            </label>
            {previewImage && (
              <button
                type="button"
                className="remove-image-btn"
                onClick={handleRemoveImage}
              >
                ❌ Remove
              </button>
            )}
          </div>
        </div>

        {/* Personal Information */}
        <div className="form-section">
          <h3 className="section-title">Personal Information</h3>
          
          <div className="form-group">
            <label>Full Name *</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              placeholder="Enter your full name"
              required
            />
          </div>

          <div className="form-group">
            <label>Email Address *</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              placeholder="Enter your email"
              required
            />
          </div>

          <div className="form-group">
            <label>Phone Number</label>
            <input
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleInputChange}
              placeholder="Enter your phone number"
            />
          </div>

          <div className="form-group">
            <label>Address</label>
            <textarea
              name="address"
              value={formData.address}
              onChange={handleInputChange}
              placeholder="Enter your address"
              rows="3"
            />
          </div>

          <div className="form-group">
            <label>Role</label>
            <select
              name="role"
              value={formData.role}
              onChange={handleInputChange}
              disabled={user?.isInitialAdmin}
            >
              <option value="Administrator">Administrator</option>
              <option value="Service Provider">Service Provider</option>
              <option value="Manager">Manager</option>
              <option value="Employee">Employee</option>
            </select>
            {user?.isInitialAdmin && (
              <small className="role-hint">Initial admin role cannot be changed</small>
            )}
          </div>
        </div>

        {/* Password Change Section */}
        <div className="form-section">
          <h3 className="section-title">Change Password</h3>
          <p className="section-subtitle">Leave blank to keep current password</p>
          
          {passwordError && (
            <div className="error-message">{passwordError}</div>
          )}
          
          <div className="form-group">
            <label>Current Password</label>
            <input
              type="password"
              name="currentPassword"
              value={formData.currentPassword}
              onChange={handleInputChange}
              placeholder="Enter current password"
            />
          </div>

          <div className="form-group">
            <div className="password-header">
              <label>New Password (min. 8 characters)</label>
              <button 
                type="button" 
                className="generate-password-btn"
                onClick={generateSecurePassword}
              >
                🔐 Generate Secure
              </button>
            </div>
            <input
              type="password"
              name="newPassword"
              value={formData.newPassword}
              onChange={handleInputChange}
              placeholder="Enter new password"
              minLength="8"
            />
          </div>

          <div className="form-group">
            <label>Confirm New Password</label>
            <input
              type="password"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleInputChange}
              placeholder="Confirm new password"
            />
          </div>
          
          {formData.newPassword && (
            <div className="password-strength">
              <div className={`strength-indicator ${
                formData.newPassword.length >= 12 ? 'strong' :
                formData.newPassword.length >= 8 ? 'medium' : 'weak'
              }`}>
                <div className="strength-bar"></div>
              </div>
              <small>
                Strength: {
                  formData.newPassword.length >= 12 ? 'Strong' :
                  formData.newPassword.length >= 8 ? 'Medium' : 'Weak'
                }
              </small>
            </div>
          )}
        </div>

        {/* Account Information */}
        <div className="form-section">
          <h3 className="section-title">Account Information</h3>
          <div className="account-info">
            <div className="info-item">
              <span className="info-label">User ID:</span>
              <span className="info-value">{user?.id || 'N/A'}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Joined:</span>
              <span className="info-value">
                {user?.joiningDate ? new Date(user.joiningDate).toLocaleDateString() : 'N/A'}
              </span>
            </div>
            <div className="info-item">
              <span className="info-label">Last Login:</span>
              <span className="info-value">
                {user?.lastLogin ? new Date(user.lastLogin).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : 'Never'}
              </span>
            </div>
            {user?.isInitialAdmin && (
              <div className="info-item">
                <span className="info-label">Account Type:</span>
                <span className="info-value admin-badge">Initial Administrator</span>
              </div>
            )}
          </div>
        </div>

        {/* Form Actions */}
        <div className="form-actions">
          <button
            type="button"
            className="cancel-btn"
            onClick={handleCancel}
            disabled={isChangingPassword}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="save-btn"
            disabled={isChangingPassword}
          >
            {isChangingPassword ? (
              <>
                <span className="spinner"></span>
                Updating...
              </>
            ) : (
              '💾 Save Changes'
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default Profile;