// src/utils/auth.js - Authentication utilities
import bcrypt from 'bcryptjs';

// Session management
export const SESSION_TIMEOUT = 8 * 60 * 60 * 1000; // 8 hours

// Generate secure random password
export const generateSecurePassword = (length = 12) => {
  const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
  let password = '';
  for (let i = 0; i < length; i++) {
    password += charset.charAt(Math.floor(Math.random() * charset.length));
  }
  return password;
};

// Hash password with bcrypt
export const hashPassword = async (password) => {
  try {
    const salt = await bcrypt.genSalt(10);
    return await bcrypt.hash(password, salt);
  } catch (error) {
    console.error('Password hashing error:', error);
    throw new Error('Failed to hash password');
  }
};

// Verify password
export const verifyPassword = async (password, hashedPassword) => {
  try {
    return await bcrypt.compare(password, hashedPassword);
  } catch (error) {
    console.error('Password verification error:', error);
    return false;
  }
};

// Create new session
export const createSession = (userId) => {
  const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const expiresAt = new Date(Date.now() + SESSION_TIMEOUT);
  
  const session = {
    id: sessionId,
    userId: userId,
    loginTime: new Date().toISOString(),
    expiresAt: expiresAt.toISOString()
  };
  
  localStorage.setItem('maanWaterSession', JSON.stringify(session));
  return session;
};

// Validate session
export const validateSession = () => {
  try {
    const sessionStr = localStorage.getItem('maanWaterSession');
    const userStr = localStorage.getItem('maanWaterServiceUser');
    
    if (!sessionStr || !userStr) {
      return { valid: false, reason: 'No session or user found' };
    }
    
    const session = JSON.parse(sessionStr);
    const user = JSON.parse(userStr);
    
    // Check session ID matches
    if (user.sessionId !== session.id) {
      return { valid: false, reason: 'Session ID mismatch' };
    }
    
    // Check expiration
    const expiresAt = new Date(session.expiresAt);
    const now = new Date();
    
    if (now > expiresAt) {
      clearAuthStorage();
      return { valid: false, reason: 'Session expired' };
    }
    
    // Check if user still exists in users storage
    const users = JSON.parse(localStorage.getItem('maanWaterServiceUsers') || '[]');
    const userExists = users.some(u => u.id === user.id && u.isActive !== false);
    
    if (!userExists) {
      clearAuthStorage();
      return { valid: false, reason: 'User no longer exists' };
    }
    
    return { 
      valid: true, 
      session: session,
      user: user,
      timeLeft: expiresAt - now
    };
  } catch (error) {
    console.error('Session validation error:', error);
    clearAuthStorage();
    return { valid: false, reason: 'Validation error' };
  }
};

// Clear authentication storage
export const clearAuthStorage = () => {
  localStorage.removeItem('maanWaterServiceUser');
  localStorage.removeItem('maanWaterSession');
};

// Create new user
export const createUser = async (userData) => {
  try {
    const hashedPassword = await hashPassword(userData.password);
    
    const newUser = {
      id: `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      username: userData.username.trim(),
      password: hashedPassword,
      name: userData.name.trim(),
      email: userData.email?.trim() || '',
      phone: userData.phone?.trim() || '',
      address: userData.address?.trim() || '',
      role: userData.role || 'Service Provider',
      permissions: getPermissionsByRole(userData.role),
      isActive: true,
      createdAt: new Date().toISOString(),
      lastLogin: null,
      profileImage: userData.profileImage || null
    };
    
    return newUser;
  } catch (error) {
    console.error('Error creating user:', error);
    throw error;
  }
};

// Get permissions based on role
export const getPermissionsByRole = (role) => {
  switch (role) {
    case 'Administrator':
      return ['admin', 'manage_users', 'manage_billing', 'view_reports', 'manage_services', 'manage_inventory'];
    case 'Service Provider':
      return ['create_invoices', 'view_invoices', 'update_profile', 'view_services'];
    case 'Manager':
      return ['manage_billing', 'view_reports', 'view_employees', 'manage_services'];
    case 'Employee':
      return ['create_invoices', 'update_profile'];
    default:
      return ['view_invoices', 'update_profile'];
  }
};

// Check if user has permission
export const hasPermission = (user, permission) => {
  if (!user) return false;
  
  // Admin has all permissions
  if (user.permissions && user.permissions.includes('admin')) return true;
  
  // Check specific permission
  if (user.permissions && user.permissions.includes(permission)) return true;
  
  // Fallback to role-based permissions
  const rolePermissions = getPermissionsByRole(user.role);
  return rolePermissions.includes(permission);
};

// Get all users
export const getAllUsers = () => {
  try {
    const users = localStorage.getItem('maanWaterServiceUsers');
    return users ? JSON.parse(users) : [];
  } catch (error) {
    console.error('Error getting users:', error);
    return [];
  }
};

// Update user
export const updateUser = async (userId, updates) => {
  try {
    const users = getAllUsers();
    const userIndex = users.findIndex(u => u.id === userId);
    
    if (userIndex === -1) {
      throw new Error('User not found');
    }
    
    // If password is being updated, hash it
    if (updates.password) {
      updates.password = await hashPassword(updates.password);
    }
    
    users[userIndex] = {
      ...users[userIndex],
      ...updates,
      lastUpdated: new Date().toISOString()
    };
    
    localStorage.setItem('maanWaterServiceUsers', JSON.stringify(users));
    return users[userIndex];
  } catch (error) {
    console.error('Error updating user:', error);
    throw error;
  }
};

// Delete user (soft delete)
export const deleteUser = (userId) => {
  try {
    const users = getAllUsers();
    const userIndex = users.findIndex(u => u.id === userId);
    
    if (userIndex === -1) {
      throw new Error('User not found');
    }
    
    // Soft delete by marking as inactive
    users[userIndex].isActive = false;
    users[userIndex].deletedAt = new Date().toISOString();
    
    localStorage.setItem('maanWaterServiceUsers', JSON.stringify(users));
    return true;
  } catch (error) {
    console.error('Error deleting user:', error);
    throw error;
  }
};