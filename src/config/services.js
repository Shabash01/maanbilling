export const SERVICES = {
  BASIC_WASH: {
    id: 'basic_wash',
    name: 'Basic Wash',
    description: 'Exterior wash with soap and rinse'
  },
  PREMIUM_WASH: {
    id: 'premium_wash',
    name: 'Premium Wash',
    description: 'Exterior wash with wax and tire shine'
  },
  FULL_SERVICE: {
    id: 'full_service',
    name: 'Full Service',
    description: 'Exterior wash, interior vacuum, and dashboard cleaning'
  },
  DETAILING: {
    id: 'detailing',
    name: 'Detailing',
    description: 'Complete interior and exterior detailing'
  },
  UNDERBODY_WASH: {
    id: 'underbody_wash',
    name: 'Underbody Wash',
    description: 'Specialized underbody cleaning for trucks'
  },
  ENGINE_CLEAN: {
    id: 'engine_clean',
    name: 'Engine Clean',
    description: 'Engine bay cleaning and degreasing'
  },
  HAND_WAX: {
    id: 'hand_wax',
    name: 'Hand Wax',
    description: 'Manual wax application for premium finish'
  },
  FC: {
    id: 'fc',
    name: 'FC Wash',
    description: 'Remove rust and paint from the body'
  }
};

export const getServiceById = (id) => {
  return Object.values(SERVICES).find(service => service.id === id);
};
