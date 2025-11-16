const EMPLOYEES = {
  EMP1: { id: 'emp1', name: 'Employee 1', code: 'EMP1', profilePic: '/employees/emp1' },
  EMP2: { id: 'emp2', name: 'Employee 2', code: 'EMP2', profilePic: '/employees/emp2' },
  EMP3: { id: 'emp3', name: 'Employee 3', code: 'EMP3', profilePic: '/employees/emp3' },
  EMP4: { id: 'emp4', name: 'Employee 4', code: 'EMP4', profilePic: '/employees/emp4' },
  EMP5: { id: 'emp5', name: 'Employee 5', code: 'EMP5', profilePic: '/employees/emp5' }
};

// Function to get an employee by ID
const getEmployeeById = (id) => {
  return Object.values(EMPLOYEES).find(emp => emp.id === id);
};

// Function to get all employees
const getAllEmployees = () => {
  return Object.values(EMPLOYEES);  // This returns an array of all employee objects
};

// Export `EMPLOYEES`, `getEmployeeById`, and `getAllEmployees` separately
export { EMPLOYEES, getEmployeeById, getAllEmployees };
