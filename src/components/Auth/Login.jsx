// src/components/Auth/Login.jsx - Complete fixed version
import React, { useState, useEffect } from 'react';
import bcrypt from 'bcryptjs';
import googleSheetsService from '../../services/googleSheetsService';
import './Login.css';

const Login = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [isFirstTimeSetup, setIsFirstTimeSetup] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [setupData, setSetupData] = useState({
    name: '',
    username: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: ''
  });

  useEffect(() => {
    checkFirstTimeSetup();
  }, []);

  const checkFirstTimeSetup = async () => {
    try {
      const cloudUsers = await googleSheetsService.getUsers();
      setIsFirstTimeSetup(cloudUsers.length === 0);
    } catch (error) {
      console.error('Error checking first time setup:', error);
      setIsFirstTimeSetup(false);
      setError(error.message || 'Unable to connect to the account service.');
    }
  };

  const hashPassword = async (password) => {
    const salt = await bcrypt.genSalt(10);
    return await bcrypt.hash(password, salt);
  };

  const verifyPassword = async (password, hashedPassword) => {
    return await bcrypt.compare(password, hashedPassword);
  };

  const handleSetupSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');

    // Validation
    if (!setupData.name.trim()) {
      setError('Full name is required');
      return;
    }

    if (!setupData.username.trim()) {
      setError('Username is required');
      return;
    }

    const normalizedUsername = setupData.username.trim().normalize('NFKC');
    if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{2,29}$/.test(normalizedUsername)) {
      setError('Username must be 3-30 characters and use letters, numbers, dots, underscores, or hyphens.');
      return;
    }

    if (!setupData.password) {
      setError('Password is required');
      return;
    }

    if (setupData.password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    if (setupData.password !== setupData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setIsLoading(true);

    try {
      // Hash the password
      const hashedPassword = await hashPassword(setupData.password);

      const newUser = {
        id: `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        username: normalizedUsername,
        password: hashedPassword,
        name: setupData.name.trim(),
        email: setupData.email || '',
        phone: setupData.phone || '',
        address: 'Maan Water Service Station',
        isActive: true,
        lastLogin: '',
        joiningDate: new Date().toISOString(),
        createdAt: new Date().toISOString()
      };

      // Register in the shared sheet first so duplicate usernames are rejected atomically.
      const registration = await googleSheetsService.registerUser(newUser);
      const registeredUser = {
        ...newUser,
        role: registration.role || 'Service Provider',
        permissions: registration.role === 'Administrator'
          ? ['admin', 'manage_users', 'manage_billing', 'view_reports', 'manage_services']
          : ['create_invoices', 'view_invoices', 'update_profile', 'view_services'],
        isInitialAdmin: registration.role === 'Administrator'
      };
      const users = JSON.parse(localStorage.getItem('maanWaterServiceUsers') || '[]');
      localStorage.setItem('maanWaterServiceUsers', JSON.stringify([...users, registeredUser]));

      setIsFirstTimeSetup(false);
      setIsSignUp(false);
      setSetupData({ name: '', username: '', email: '', phone: '', password: '', confirmPassword: '' });
      setUsername(registeredUser.username);
      setPassword('');
      setNotice('Account created. Please sign in with your username and password.');

    } catch (err) {
      if (err.code === 'USERNAME_EXISTS') {
        setIsFirstTimeSetup(false);
        setIsSignUp(false);
        setUsername(setupData.username.trim());
        setPassword('');
        setError(err.message || 'An account is already registered. Please sign in.');
      } else if (err.code === 'NAME_EXISTS') {
        setError(err.message || 'That full name is already registered.');
      } else {
        setError(err.message || 'Setup failed. Please try again.');
      }
      console.error('Setup error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setIsLoading(true);

    try {
      const users = await googleSheetsService.getUsers();

      if (users.length === 0) {
        setError('No users found. Please set up the system.');
        setIsFirstTimeSetup(true);
        return;
      }
      const normalizedUsername = username.trim().normalize('NFKC').toLowerCase();
      const matchingUsers = users.filter(u =>
        u.username?.trim().normalize('NFKC').toLowerCase() === normalizedUsername &&
        u.isActive !== false
      );
      if (matchingUsers.length > 1) {
        setError('This username appears more than once in the account records. Contact an administrator.');
        return;
      }
      const user = matchingUsers[0];

      if (!user) {
        setError('Invalid username or password');
        return;
      }

      // Verify password
      const passwordValid = await verifyPassword(password, user.password);
      if (!passwordValid) {
        setError('Invalid username or password');
        return;
      }

      // Update last login
      user.lastLogin = new Date().toISOString();
      localStorage.setItem('maanWaterServiceUsers', JSON.stringify(users));

      // Call onLogin with user data (excluding password)
      const { password: _, ...userWithoutPassword } = user;
      onLogin(userWithoutPassword);

    } catch (err) {
      setError('Login failed. Please try again.');
      console.error('Login error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (field, value) => {
    setSetupData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // First Time Setup Form
  if (isFirstTimeSetup || isSignUp) {
    return (
      <div className="login-container">
        <div className="login-card setup-mode">
          <div className="login-header">
            <img src={`${import.meta.env.BASE_URL}logo.png`} alt="Maan Water Service Logo" className="login-logo" />
            <h1>Maan Water Service Station</h1>
            <p className="login-subtitle">{isFirstTimeSetup ? 'Initial System Setup' : 'Create Account'}</p>
          </div>

          <form onSubmit={handleSetupSubmit} className="login-form">
            <div className="setup-info">
              <h3>{isFirstTimeSetup ? 'Create Administrator Account' : 'Create a User Account'}</h3>
              <p>{isFirstTimeSetup
                ? 'This first account will be the administrator account.'
                : 'Choose a unique username. New accounts are created with service-provider access.'}</p>
            </div>

            {error && (
              <div className="error-message">
                ⚠️ {error}
              </div>
            )}

            <div className="form-group">
              <label htmlFor="setupName">Full Name *</label>
              <input
                id="setupName"
                type="text"
                value={setupData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                placeholder="Enter your full name"
                required
                disabled={isLoading}
                autoComplete="name"
              />
            </div>

            <div className="form-group">
              <label htmlFor="setupUsername">Username *</label>
              <input
                id="setupUsername"
                type="text"
                value={setupData.username}
                onChange={(e) => handleInputChange('username', e.target.value)}
                placeholder="Choose a username (min. 3 chars)"
                required
                disabled={isLoading}
                autoComplete="username"
                minLength="3"
                maxLength="30"
                pattern="[A-Za-z0-9][A-Za-z0-9._-]{2,29}"
                title="Use 3-30 letters, numbers, dots, underscores, or hyphens."
              />
            </div>

            <div className="form-group">
              <label htmlFor="setupEmail">Email Address</label>
              <input
                id="setupEmail"
                type="email"
                value={setupData.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
                placeholder="Enter your email (optional)"
                disabled={isLoading}
                autoComplete="email"
              />
            </div>

            <div className="form-group">
              <label htmlFor="setupPhone">Phone Number</label>
              <input
                id="setupPhone"
                type="tel"
                value={setupData.phone}
                onChange={(e) => handleInputChange('phone', e.target.value)}
                placeholder="Enter your phone number (optional)"
                disabled={isLoading}
                autoComplete="tel"
              />
            </div>

            <div className="form-group">
              <label htmlFor="setupPassword">Password * (min. 8 characters)</label>
              <input
                id="setupPassword"
                type="password"
                value={setupData.password}
                onChange={(e) => handleInputChange('password', e.target.value)}
                placeholder="Create a strong password"
                required
                minLength="8"
                disabled={isLoading}
                autoComplete="new-password"
              />
              <small className="password-hint">
                Use uppercase, lowercase, numbers, and special characters
              </small>
            </div>

            <div className="form-group">
              <label htmlFor="setupConfirmPassword">Confirm Password *</label>
              <input
                id="setupConfirmPassword"
                type="password"
                value={setupData.confirmPassword}
                onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
                placeholder="Confirm your password"
                required
                disabled={isLoading}
                autoComplete="new-password"
              />
            </div>

            <button
              type="submit"
              className="login-btn setup-btn"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <span className="spinner"></span>
                  Creating Account...
                </>
              ) : (
                isFirstTimeSetup ? '🚀 Complete Setup' : 'Create Account'
              )}
            </button>

            {isFirstTimeSetup && <div className="security-tips">
              <h4>Security Recommendations:</h4>
              <ul>
                <li>Use a unique password not used elsewhere</li>
                <li>Include uppercase, lowercase, numbers, and symbols</li>
                <li>Consider using a password manager</li>
                <li>You can add more users after setup</li>
              </ul>
            </div>}
            {!isFirstTimeSetup && (
              <p className="auth-switch">
                Already have an account?{' '}
                <button type="button" onClick={() => { setIsSignUp(false); setError(''); }}>
                  Sign in
                </button>
              </p>
            )}
          </form>
        </div>
      </div>
    );
  }

  // Normal Login Form
  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <img src={`${import.meta.env.BASE_URL}logo.png`} alt="Maan Water Service Logo" className="login-logo" />
          <h1>Maan Water Service Station</h1>
          <p className="login-subtitle">Business Management System</p>
        </div>

        <form onSubmit={handleLoginSubmit} className="login-form">
          {error && (
            <div className="error-message">
              ⚠️ {error}
            </div>
          )}
          {notice && <div className="success-message" role="status">{notice}</div>}

          <div className="form-group">
            <label htmlFor="username">Username</label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your username"
              required
              disabled={isLoading}
              autoComplete="username"
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
              disabled={isLoading}
              autoComplete="current-password"
            />
          </div>

          <div className="form-options">
            <label className="remember-me">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                disabled={isLoading}
              />
              <span>Remember me on this device</span>
            </label>
            <button type="button" className="forgot-password">
              Forgot Password?
            </button>
          </div>

          <button
            type="submit"
            className="login-btn"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <span className="spinner"></span>
                Logging in...
              </>
            ) : (
              '🚪 Login'
            )}
          </button>
        </form>

        <p className="auth-switch">
          Need an account?{' '}
          <button type="button" onClick={() => { setIsSignUp(true); setError(''); setNotice(''); }}>
            Sign up
          </button>
        </p>

        <div className="login-footer">
          <p>Need help? Contact support: support@maanwaterservice.com</p>
          <p className="version-info">Version 1.0.0 | Secure Authentication Enabled</p>
          <p className="reset-info">
            <small>To reset system: Clear browser localStorage</small>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;