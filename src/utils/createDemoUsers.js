// src/utils/createDemoUsers.js - Run this once to create demo users
import bcrypt from 'bcryptjs';

const createDemoUsers = async () => {
  try {
    console.log('Creating demo users...');
    
    // Hash passwords
    const adminPassword = await bcrypt.hash('Admin@123', 10);
    const servicePassword = await bcrypt.hash('Service@123', 10);
    
    const demoUsers = [
      {
        id: 'admin_demo_001',
        username: 'admin',
        password: adminPassword,
        name: 'System Administrator',
        email: 'admin@maanwaterservice.com',
        phone: '+91 9876543210',
        address: 'Maan Water Service Station, Main Branch',
        role: 'Administrator',
        permissions: ['admin', 'manage_users', 'manage_billing', 'view_reports', 'manage_services'],
        isActive: true,
        isInitialAdmin: false,
        createdAt: new Date().toISOString(),
        lastLogin: null,
        profileImage: null
      },
      {
        id: 'service_demo_002',
        username: 'service',
        password: servicePassword,
        name: 'Service Provider',
        email: 'service@maanwaterservice.com',
        phone: '+91 9876543211',
        address: 'Maan Water Service Station',
        role: 'Service Provider',
        permissions: ['create_invoices', 'view_invoices', 'update_profile', 'view_services'],
        isActive: true,
        createdAt: new Date().toISOString(),
        lastLogin: null,
        profileImage: null
      }
    ];
    
    // Save to localStorage
    localStorage.setItem('maanWaterServiceUsers', JSON.stringify(demoUsers));
    console.log('Demo users created successfully!');
    console.log('Admin: admin / Admin@123');
    console.log('Service: service / Service@123');
    
    return demoUsers;
  } catch (error) {
    console.error('Error creating demo users:', error);
    throw error;
  }
};

// Run this function in browser console to create demo users
// createDemoUsers().then(() => console.log('Done!'))

export default createDemoUsers;