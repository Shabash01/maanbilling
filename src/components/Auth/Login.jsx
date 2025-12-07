import React, { useState, useEffect } from 'react';
import './Login.css';

const Login = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Check if user is already logged in
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
      onLogin(JSON.parse(savedUser));
    }
  }, [onLogin]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1000));

      const users = JSON.parse(localStorage.getItem('appUsers') || '[]');
      
      // Default credentials if no users exist
      const defaultUsers = [
        {
          id: '1',
          username: 'Master',
          password: '123',
          role: 'admin',
          contact: {
            name: 'Administrator',
            phone: '',
            email: '',
            address: ''
          },
          canChangeCredentials: true
        },
        {
          id: '2',
          username: 'service provider',
          password: '456',
          role: 'employee',
          contact: {
            name: 'Service Provider',
            phone: '',
            email: '',
            address: ''
          },
          canChangeCredentials: true
        }
      ];

      const allUsers = users.length > 0 ? users : defaultUsers;
      
      const user = allUsers.find(u => 
        u.username.toLowerCase() === username.toLowerCase() && 
        u.password === password
      );

      if (user) {
        const userData = {
          id: user.id,
          username: user.username,
          role: user.role,
          contact: user.contact,
          canChangeCredentials: user.canChangeCredentials
        };
        
        localStorage.setItem('currentUser', JSON.stringify(userData));
        localStorage.setItem('appUsers', JSON.stringify(allUsers));
        onLogin(userData);
      } else {
        setError('Invalid username or password');
      }
    } catch (err) {
      setError('Login failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <div className="logo">
            <img src="/logo.png" alt="Maan Water Service Station Logo" className="app-logo" />
            <h1> Maan Water Service</h1>
          </div>
          <h2>Welcome Back</h2>
          <p>Please sign in to your account</p>
        </div>

        <form onSubmit={handleLogin} className="login-form">
          {error && <div className="error-message">{error}</div>}
          
          <div className="form-group">
            <label htmlFor="username">Username</label>
            <input
              type="text"
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your username"
              required
              disabled={isLoading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
              disabled={isLoading}
            />
          </div>

          <button 
            type="submit" 
            className="login-btn"
            disabled={isLoading}
          >
            {isLoading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        {/* <div className="login-footer">
          <div className="demo-accounts">
            <h4>Demo Accounts:</h4>
            <div className="account-info">
              <strong>Admin:</strong> Master / 123
            </div>
            <div className="account-info">
              <strong>Employee:</strong> service provider / 456
            </div>
          </div>
        </div> */}
      </div>
    </div>
  );
};

export default Login;