import React, { useContext } from "react";
import { ServiceContext } from "../context/ServiceContext";

const NewService = () => {
  const { services, addService, updateService, deleteService } = useContext(ServiceContext);

  return (
    <div>
      <h2>New Services</h2>
      {services.map(s => (
        <div key={s.id}>
          <p>{s.vehicle} - ₹{s.price}</p>
          <button onClick={() => deleteService(s.id)}>Delete</button>
        </div>
      ))}
      <button onClick={() => addService({ id: Date.now(), vehicle: "Sedan", price: 500 })}>
        Add New
      </button>
    </div>
  );
};

export default NewService;
