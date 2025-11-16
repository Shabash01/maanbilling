import React, { createContext, useState, useEffect } from "react";

export const ServiceContext = createContext();

export const ServiceProvider = ({ children }) => {
  const [services, setServices] = useState(() => {
    const saved = localStorage.getItem("carwashServices");
    return saved ? JSON.parse(saved) : [];
  });

  // Save to localStorage whenever services change
  useEffect(() => {
    localStorage.setItem("carwashServices", JSON.stringify(services));
  }, [services]);

  const addService = (newService) => setServices([...services, newService]);

  const updateService = (id, updatedData) =>
    setServices(services.map((s) => (s.id === id ? { ...s, ...updatedData } : s)));

  const deleteService = (id) =>
    setServices(services.filter((s) => s.id !== id));

  return (
    <ServiceContext.Provider
      value={{ services, addService, updateService, deleteService }}
    >
      {children}
    </ServiceContext.Provider>
  );
};
