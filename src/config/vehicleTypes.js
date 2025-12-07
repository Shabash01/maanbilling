// vehicleTypes.js
export const VEHICLE_TYPES = {
  motorcycle: {
    id: 'motorcycle',
    name: 'Motorcycle',
    icon: '🏍️',
    subtypes: []
  },
  car: {
    id: 'car',
    name: 'Car',
    icon: '🚗',
    subtypes: []
  },
  suv: {
    id: 'suv',
    name: 'SUV',
    icon: '🚙',
    subtypes: []
  },
  pickup_truck: {
    id: 'pickup_truck',
    name: 'Pickup Truck',
    icon: '🛻',
    subtypes: []
  },
  van: {
    id: 'van',
    name: 'Van',
    icon: '🚐',
    subtypes: []
  },
  small_truck: {
    id: 'small_truck',
    name: 'Small Truck',
    icon: '🚚',
    subtypes: []
  },
  medium_truck: {
    id: 'medium_truck',
    name: 'Medium Truck',
    icon: '🚛',
    subtypes: []
  },
  large_truck: {
    id: 'large_truck',
    name: 'Large Truck',
    icon: '🚛',
    subtypes: []
  },
  semi_truck: {
    id: 'semi_truck',
    name: 'Semi Truck',
    icon: '🚛',
    subtypes: []
  },
  bus: {
    id: 'bus',
    name: 'Bus',
    icon: '🚌',
    subtypes: []
  },
  rv: {
    id: 'rv',
    name: 'RV / Motorhome',
    icon: '🚐',
    subtypes: []
  }
};

// Local storage keys
export const VEHICLE_SUBTYPES_STORAGE_KEY = "maanWaterVehicleSubtypes";
export const VEHICLE_TYPES_STORAGE_KEY = "maanWaterVehicleTypes";

// Function to get all vehicle types (merged with saved updates)
export const getAllVehicleTypes = () => {
  try {
    console.log('getAllVehicleTypes called');
    
    // Get saved vehicle types from localStorage
    const savedVehicleTypes = JSON.parse(localStorage.getItem(VEHICLE_TYPES_STORAGE_KEY)) || {};
    console.log('Saved vehicle types from localStorage:', savedVehicleTypes);
    
    // Start with default vehicle types
    const allVehicleTypes = { ...VEHICLE_TYPES };
    console.log('Default vehicle types:', Object.values(allVehicleTypes));
    
    // Apply saved updates to default types
    Object.keys(savedVehicleTypes).forEach(vehicleId => {
      if (allVehicleTypes[vehicleId]) {
        // This is an update to a default vehicle type - merge the updates
        allVehicleTypes[vehicleId] = {
          ...allVehicleTypes[vehicleId],
          ...savedVehicleTypes[vehicleId]
        };
        console.log(`Updated default vehicle type ${vehicleId}:`, allVehicleTypes[vehicleId]);
      } else {
        // This is a custom vehicle type - add it
        allVehicleTypes[vehicleId] = savedVehicleTypes[vehicleId];
        console.log(`Added custom vehicle type ${vehicleId}:`, allVehicleTypes[vehicleId]);
      }
    });
    
    // Convert to array and return
    const result = Object.values(allVehicleTypes);
    console.log('Final vehicle types array:', result);
    return result;
  } catch (error) {
    console.error('Error loading vehicle types:', error);
    // Return default vehicle types as array
    const defaultTypes = Object.values(VEHICLE_TYPES);
    console.log('Returning default vehicle types due to error:', defaultTypes);
    return defaultTypes;
  }
};

// Function to update a vehicle type
export const updateVehicleType = (vehicleTypeId, updates) => {
  try {
    const savedVehicleTypes = JSON.parse(localStorage.getItem(VEHICLE_TYPES_STORAGE_KEY)) || {};
    
    console.log('Before update - savedVehicleTypes:', savedVehicleTypes);
    console.log('Updating vehicle:', vehicleTypeId, 'with:', updates);
    
    // Check if this is a default vehicle type or custom
    const isDefaultType = VEHICLE_TYPES[vehicleTypeId];
    
    if (isDefaultType) {
      // For default types, store only the updates (not the entire object)
      savedVehicleTypes[vehicleTypeId] = {
        ...savedVehicleTypes[vehicleTypeId],
        ...updates,
        id: vehicleTypeId, // Ensure ID is preserved
        isDefault: true // Mark that this is an update to a default type
      };
    } else {
      // For custom types, update the entire object
      savedVehicleTypes[vehicleTypeId] = {
        ...savedVehicleTypes[vehicleTypeId],
        ...updates
      };
    }
    
    localStorage.setItem(VEHICLE_TYPES_STORAGE_KEY, JSON.stringify(savedVehicleTypes));
    
    // Force immediate read back to verify
    const verifyUpdate = JSON.parse(localStorage.getItem(VEHICLE_TYPES_STORAGE_KEY));
    console.log('After update - verifyUpdate:', verifyUpdate);
    
    return true;
  } catch (error) {
    console.error('Error updating vehicle type:', error);
    return false;
  }
};

// Function to add a new vehicle type
export const addVehicleType = (name, icon) => {
  try {
    // Generate a unique ID for the new vehicle type
    const id = name.toLowerCase().replace(/\s+/g, '_');
    
    // Check if the ID already exists in default types
    if (VEHICLE_TYPES[id]) {
      alert('A vehicle type with this name already exists!');
      return null;
    }
    
    // Get saved vehicle types to check for duplicates
    const savedVehicleTypes = JSON.parse(localStorage.getItem(VEHICLE_TYPES_STORAGE_KEY)) || {};
    if (savedVehicleTypes[id]) {
      alert('A vehicle type with this name already exists!');
      return null;
    }
    
    // Create the new vehicle type
    const newVehicleType = {
      id: id,
      name: name,
      icon: icon,
      subtypes: [],
      isCustom: true // Mark as custom
    };
    
    // Save to localStorage
    savedVehicleTypes[id] = newVehicleType;
    localStorage.setItem(VEHICLE_TYPES_STORAGE_KEY, JSON.stringify(savedVehicleTypes));
    
    return newVehicleType;
  } catch (error) {
    console.error('Error adding vehicle type:', error);
    return null;
  }
};

// Function to get vehicle type by ID
export const getVehicleTypeById = (id) => {
  const allTypes = getAllVehicleTypes();
  return allTypes.find(type => type.id === id);
};

// Function to check if vehicle type exists
export const vehicleTypeExists = (name) => {
  const id = name.toLowerCase().replace(/\s+/g, '_');
  const allTypes = getAllVehicleTypes();
  return allTypes.some(type => type.id === id);
};

// Function to get default vehicle types (for reference)
export const getDefaultVehicleTypes = () => {
  return Object.values(VEHICLE_TYPES);
};

// Function to clear all custom vehicle types and updates
export const resetVehicleTypes = () => {
  localStorage.removeItem(VEHICLE_TYPES_STORAGE_KEY);
  return getDefaultVehicleTypes();
};

// Rest of your existing functions remain the same...
export const getVehicleSubtypes = () => {
  try {
    return JSON.parse(localStorage.getItem(VEHICLE_SUBTYPES_STORAGE_KEY)) || {};
  } catch {
    return {};
  }
};

export const saveVehicleSubtypes = (subtypes) => {
  localStorage.setItem(VEHICLE_SUBTYPES_STORAGE_KEY, JSON.stringify(subtypes));
};

export const getSubtypesByVehicleType = (vehicleTypeId) => {
  const subtypes = getVehicleSubtypes();
  return subtypes[vehicleTypeId] || [];
};

export const addVehicleSubtype = (vehicleTypeId, subtypeName, services = []) => {
  const subtypes = getVehicleSubtypes();
  if (!subtypes[vehicleTypeId]) {
    subtypes[vehicleTypeId] = [];
  }
  
  const newSubtype = {
    id: `subtype_${Date.now()}`,
    name: subtypeName,
    vehicleTypeId: vehicleTypeId,
    services: services,
    createdAt: new Date().toISOString()
  };
  
  subtypes[vehicleTypeId].push(newSubtype);
  saveVehicleSubtypes(subtypes);
  return newSubtype;
};

export const updateVehicleSubtype = (vehicleTypeId, subtypeId, updates) => {
  const subtypes = getVehicleSubtypes();
  if (subtypes[vehicleTypeId]) {
    const subtypeIndex = subtypes[vehicleTypeId].findIndex(st => st.id === subtypeId);
    if (subtypeIndex !== -1) {
      subtypes[vehicleTypeId][subtypeIndex] = {
        ...subtypes[vehicleTypeId][subtypeIndex],
        ...updates
      };
      saveVehicleSubtypes(subtypes);
      return subtypes[vehicleTypeId][subtypeIndex];
    }
  }
  return null;
};