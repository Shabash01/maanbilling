import { VEHICLE_TYPES } from './vehicleTypes';
import { SERVICES } from './services';

// Base pricing structure: vehicleType -> service -> price
export const PRICING = {
  [VEHICLE_TYPES.motorcycle.id]: {
    [SERVICES.BASIC_WASH.id]: 100,
    [SERVICES.PREMIUM_WASH.id]: 120,
    [SERVICES.FULL_SERVICE.id]: 40,
    [SERVICES.DETAILING.id]: 75,
    [SERVICES.UNDERBODY_WASH.id]: 20,
    [SERVICES.ENGINE_CLEAN.id]: 30,
    [SERVICES.HAND_WAX.id]: 35,
    [SERVICES.FC.id]: 100
  },
  [VEHICLE_TYPES.car.id]: {
    [SERVICES.BASIC_WASH.id]: 20,
    [SERVICES.PREMIUM_WASH.id]: 35,
    [SERVICES.FULL_SERVICE.id]: 55,
    [SERVICES.DETAILING.id]: 120,
    [SERVICES.UNDERBODY_WASH.id]: 25,
    [SERVICES.ENGINE_CLEAN.id]: 40,
    [SERVICES.HAND_WAX.id]: 50,
    [SERVICES.FC.id]: 500
  },
  [VEHICLE_TYPES.suv.id]: {
    [SERVICES.BASIC_WASH.id]: 25,
    [SERVICES.PREMIUM_WASH.id]: 40,
    [SERVICES.FULL_SERVICE.id]: 65,
    [SERVICES.DETAILING.id]: 140,
    [SERVICES.UNDERBODY_WASH.id]: 30,
    [SERVICES.ENGINE_CLEAN.id]: 45,
    [SERVICES.HAND_WAX.id]: 60,
    [SERVICES.FC.id]: 500
  },
  [VEHICLE_TYPES.pickup_truck.id]: {
    [SERVICES.BASIC_WASH.id]: 30,
    [SERVICES.PREMIUM_WASH.id]: 45,
    [SERVICES.FULL_SERVICE.id]: 70,
    [SERVICES.DETAILING.id]: 150,
    [SERVICES.UNDERBODY_WASH.id]: 35,
    [SERVICES.ENGINE_CLEAN.id]: 50,
    [SERVICES.HAND_WAX.id]: 65,
    [SERVICES.FC.id]: 600
  },
  [VEHICLE_TYPES.van.id]: {
    [SERVICES.BASIC_WASH.id]: 30,
    [SERVICES.PREMIUM_WASH.id]: 45,
    [SERVICES.FULL_SERVICE.id]: 70,
    [SERVICES.DETAILING.id]: 150,
    [SERVICES.UNDERBODY_WASH.id]: 35,
    [SERVICES.ENGINE_CLEAN.id]: 50,
    [SERVICES.HAND_WAX.id]: 65,
    [SERVICES.FC.id]: 700
  },
  [VEHICLE_TYPES.small_truck.id]: {
    [SERVICES.BASIC_WASH.id]: 40,
    [SERVICES.PREMIUM_WASH.id]: 60,
    [SERVICES.FULL_SERVICE.id]: 90,
    [SERVICES.DETAILING.id]: 180,
    [SERVICES.UNDERBODY_WASH.id]: 50,
    [SERVICES.ENGINE_CLEAN.id]: 65,
    [SERVICES.HAND_WAX.id]: 80,
    [SERVICES.FC.id]: 800
  },
  [VEHICLE_TYPES.medium_truck.id]: {
    [SERVICES.BASIC_WASH.id]: 55,
    [SERVICES.PREMIUM_WASH.id]: 80,
    [SERVICES.FULL_SERVICE.id]: 120,
    [SERVICES.DETAILING.id]: 220,
    [SERVICES.UNDERBODY_WASH.id]: 65,
    [SERVICES.ENGINE_CLEAN.id]: 80,
    [SERVICES.HAND_WAX.id]: 100,
    [SERVICES.FC.id]: 900
  },
  [VEHICLE_TYPES.large_truck.id]: {
    [SERVICES.BASIC_WASH.id]: 70,
    [SERVICES.PREMIUM_WASH.id]: 100,
    [SERVICES.FULL_SERVICE.id]: 150,
    [SERVICES.DETAILING.id]: 280,
    [SERVICES.UNDERBODY_WASH.id]: 80,
    [SERVICES.ENGINE_CLEAN.id]: 100,
    [SERVICES.HAND_WAX.id]: 120,
    [SERVICES.FC.id]: 1000
  },
  [VEHICLE_TYPES.semi_truck.id]: {
    [SERVICES.BASIC_WASH.id]: 90,
    [SERVICES.PREMIUM_WASH.id]: 130,
    [SERVICES.FULL_SERVICE.id]: 200,
    [SERVICES.DETAILING.id]: 350,
    [SERVICES.UNDERBODY_WASH.id]: 100,
    [SERVICES.ENGINE_CLEAN.id]: 120,
    [SERVICES.HAND_WAX.id]: 150,
    [SERVICES.FC.id]: 1100
  },
  [VEHICLE_TYPES.bus.id]: {
    [SERVICES.BASIC_WASH.id]: 100,
    [SERVICES.PREMIUM_WASH.id]: 150,
    [SERVICES.FULL_SERVICE.id]: 220,
    [SERVICES.DETAILING.id]: 400,
    [SERVICES.UNDERBODY_WASH.id]: 120,
    [SERVICES.ENGINE_CLEAN.id]: 140,
    [SERVICES.HAND_WAX.id]: 170,
    [SERVICES.FC.id]: 1200
  },
  [VEHICLE_TYPES.rv.id]: {
    [SERVICES.BASIC_WASH.id]: 80,
    [SERVICES.PREMIUM_WASH.id]: 120,
    [SERVICES.FULL_SERVICE.id]: 180,
    [SERVICES.DETAILING.id]: 320,
    [SERVICES.UNDERBODY_WASH.id]: 90,
    [SERVICES.ENGINE_CLEAN.id]: 110,
    [SERVICES.HAND_WAX.id]: 140,
    [SERVICES.FC.id]: 1300
  }
};

// Safe price getter with fallback
export const getPrice = (vehicleTypeId, serviceId) => {
  // First try to get from PRICING
  const price = PRICING[vehicleTypeId]?.[serviceId];
  
  // If not found, provide a default price based on vehicle type
  if (price === undefined) {
    console.warn(`Price not found for vehicle: ${vehicleTypeId}, service: ${serviceId}. Using default.`);
    
    // Default pricing fallback
    const defaultPrices = {
      'motorcycle': 50,
      'car': 75,
      'suv': 100,
      'pickup_truck': 120,
      'van': 120,
      'small_truck': 150,
      'medium_truck': 200,
      'large_truck': 250,
      'semi_truck': 300,
      'bus': 350,
      'rv': 280
    };
    
    return defaultPrices[vehicleTypeId] || 100; // Fallback to 100 if vehicle type not found
  }
  
  return price;
};

export const calculateTotal = (items) => {
  return items.reduce((total, item) => {
    const price = getPrice(item.vehicleTypeId, item.serviceId);
    return total + price * (item.quantity || 1);
  }, 0);
};

export const TAX_RATE = 0.08; // 8% tax rate

export const calculateTax = (subtotal) => {
  return subtotal * TAX_RATE;
};

export const calculateGrandTotal = (subtotal) => {
  return subtotal + calculateTax(subtotal);
};

// Export everything as default as well to avoid import issues
export default {
  PRICING,
  getPrice,
  calculateTotal,
  TAX_RATE,
  calculateTax,
  calculateGrandTotal
};