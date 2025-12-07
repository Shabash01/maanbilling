// config/employees.js

// Default employees configuration
const EMPLOYEES = {
  emp1: { 
    id: 'emp1', 
    name: 'Employee 1', 
    code: 'EMP1', 
    profilePic: '/employees/emp1' 
  },
  emp2: { 
    id: 'emp2', 
    name: 'Employee 2', 
    code: 'EMP2', 
    profilePic: '/employees/emp2' 
  },
  emp3: { 
    id: 'emp3', 
    name: 'Employee 3', 
    code: 'EMP3', 
    profilePic: '/employees/emp3' 
  },
  emp4: { 
    id: 'emp4', 
    name: 'Employee 4', 
    code: 'EMP4', 
    profilePic: '/employees/emp4' 
  },
  emp5: { 
    id: 'emp5', 
    name: 'Employee 5', 
    code: 'EMP5', 
    profilePic: '/employees/emp5' 
  }
};

// Function to get an employee by ID
const getEmployeeById = (id) => {
  return EMPLOYEES[id];
};

// Function to get all employees
const getAllEmployees = () => {
  return Object.values(EMPLOYEES);
};

// Load employees from localStorage or use defaults
const loadEmployees = () => {
  try {
    const savedEmployees = localStorage.getItem('maanWaterServiceEmployees');
    if (savedEmployees) {
      const parsed = JSON.parse(savedEmployees);
      return Array.isArray(parsed) ? parsed : getAllEmployees();
    }
  } catch (error) {
    console.error('Error loading employees from localStorage:', error);
  }
  return getAllEmployees();
};

// Export functions and default employees
export { EMPLOYEES, getEmployeeById, getAllEmployees, loadEmployees };
export default getAllEmployees;