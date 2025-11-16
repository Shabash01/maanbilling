import React, { useState, useEffect } from "react";
import {
  VEHICLE_TYPES,
  getVehicleSubtypes,
  addVehicleSubtype,
  updateVehicleSubtype,
  getSubtypesByVehicleType,
  addVehicleType,
  getAllVehicleTypes,
  updateVehicleType,
  getVehicleTypeById
} from "../config/vehicleTypes";
import "./UpdateVehicleTypes.css";

// Available vehicle icons for selection
const VEHICLE_ICONS = [
  "🚗", "🚕", "🚙", "🚌", "🚎", "🏎️", "🚓", "🚑", "🚒", "🚐",
  "🛻", "🚚", "🚛", "🚜", "🏍️", "🛵", "🚲", "🛴", "🚁", "✈️",
  "🚀", "🛸", "🚂", "🚃", "🚄", "🚅", "🚆", "🚇", "🚈", "🚉",
  "🚊", "🚝", "🚞", "🚋", "🚠", "🚡", "🚢", "🛳️", "⛴️", "🚤",
  "🛥️", "🛶", "🚁", "🛩️", "🚟", "🚠", "🚡", "🛰️", "🚂", "🚆"
];

export default function UpdateVehicleTypes() {
  const allVehicleTypes = getAllVehicleTypes();
  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [showEditVehicle, setShowEditVehicle] = useState(false);
  const [showAddSubType, setShowAddSubType] = useState(false);
  const [newVehicleName, setNewVehicleName] = useState("");
  const [selectedVehicleIcon, setSelectedVehicleIcon] = useState("🚗");
  const [showIconPicker, setShowIconPicker] = useState(false);
  const [selectedVehicleType, setSelectedVehicleType] = useState("");
  const [editingVehicleType, setEditingVehicleType] = useState("");
  const [editingSubType, setEditingSubType] = useState("");
  
  // NEW: States for editing
  const [editedVehicleName, setEditedVehicleName] = useState("");
  const [editedVehicleIcon, setEditedVehicleIcon] = useState("");
  const [showEditIconPicker, setShowEditIconPicker] = useState(false);
  const [editedSubTypeName, setEditedSubTypeName] = useState("");
  
  const [newSubType, setNewSubType] = useState({
    vehicleTypeId: "",
    name: "",
    services: [{ name: "", description: "", price: "" }]
  });
  const [subtypes, setSubtypes] = useState({});
  const [errors, setErrors] = useState({});

  // Load subtypes on component mount
  useEffect(() => {
    const loadedSubtypes = getVehicleSubtypes();
    setSubtypes(loadedSubtypes);
  }, []);

  // NEW: Reset edit form when vehicle type changes
  useEffect(() => {
    if (editingVehicleType) {
      const vehicle = getVehicleTypeById(editingVehicleType);
      if (vehicle) {
        setEditedVehicleName(vehicle.name);
        setEditedVehicleIcon(vehicle.icon);
      }
      setEditingSubType("");
      setEditedSubTypeName("");
    }
  }, [editingVehicleType]);

  // NEW: Reset sub-type edit form when sub-type changes
  useEffect(() => {
    if (editingSubType && editingVehicleType) {
      const vehicleSubtypes = getSubtypesForVehicleType(editingVehicleType);
      const subtype = vehicleSubtypes.find(st => st.id === editingSubType);
      if (subtype) {
        setEditedSubTypeName(subtype.name);
      }
    }
  }, [editingSubType]);

  // Handle adding a new vehicle type
  const handleAddVehicle = () => {
    if (!newVehicleName.trim()) {
      alert("Please enter a vehicle type name");
      return;
    }
    
    // Check if vehicle type already exists
    const existingType = allVehicleTypes.find(
      type => type.name.toLowerCase() === newVehicleName.toLowerCase()
    );
    
    if (existingType) {
      alert(`Vehicle type "${newVehicleName}" already exists!`);
      return;
    }

    // Add the new vehicle type
    const newType = addVehicleType(newVehicleName, selectedVehicleIcon);
    
    if (newType) {
      alert(`Vehicle type "${newVehicleName}" added successfully with icon ${selectedVehicleIcon}`);
      setNewVehicleName("");
      setSelectedVehicleIcon("🚗");
      setShowAddVehicle(false);
      
      // Refresh the page to show the new vehicle type
      window.location.reload();
    } else {
      alert("Failed to add vehicle type. Please try again.");
    }
  };

  // NEW: Handle editing vehicle type
  const handleEditVehicle = () => {
    if (!editingVehicleType || !editedVehicleName.trim()) {
      alert("Please select a vehicle type and enter a new name");
      return;
    }

    // Check if new name conflicts with existing vehicle types (excluding current one)
    const existingType = allVehicleTypes.find(
      type => type.name.toLowerCase() === editedVehicleName.toLowerCase() && type.id !== editingVehicleType
    );
    
    if (existingType) {
      alert(`Vehicle type "${editedVehicleName}" already exists!`);
      return;
    }

    // Update the vehicle type
    const success = updateVehicleType(editingVehicleType, {
      name: editedVehicleName,
      icon: editedVehicleIcon
    });

    if (success) {
      alert(`Vehicle type updated successfully to "${editedVehicleName}"`);
      // Refresh to show changes
      window.location.reload();
    } else {
      alert("Failed to update vehicle type. Please try again.");
    }
  };

  // NEW: Handle editing sub-type
  const handleEditSubType = () => {
    if (!editingSubType || !editedSubTypeName.trim()) {
      alert("Please select a sub-type and enter a new name");
      return;
    }

    // Check if new name conflicts with existing sub-types (excluding current one)
    const vehicleSubtypes = getSubtypesForVehicleType(editingVehicleType);
    const existingSubType = vehicleSubtypes.find(
      st => st.name.toLowerCase() === editedSubTypeName.toLowerCase() && st.id !== editingSubType
    );
    
    if (existingSubType) {
      alert(`Sub-type "${editedSubTypeName}" already exists for this vehicle type!`);
      return;
    }

    // Update the sub-type
    const updatedSubType = updateVehicleSubtype(editingVehicleType, editingSubType, {
      name: editedSubTypeName
    });

    if (updatedSubType) {
      alert(`Sub-type updated successfully to "${editedSubTypeName}"`);
      // Update local state
      const updatedSubtypes = getVehicleSubtypes();
      setSubtypes(updatedSubtypes);
      setEditingSubType("");
      setEditedSubTypeName("");
    } else {
      alert("Failed to update sub-type. Please try again.");
    }
  };

  // Handle adding a new subtype
  const handleAddSubType = () => {
    // Validate required fields
    if (!newSubType.vehicleTypeId || !newSubType.name.trim()) {
      alert("Please select a vehicle type and enter a subtype name");
      return;
    }

    // Validate that at least one service has name and price
    const validServices = newSubType.services.filter(service => 
      service.name.trim() && service.price && !isNaN(service.price) && service.price > 0
    );

    if (validServices.length === 0) {
      alert("Please add at least one service with name and price");
      return;
    }

    // Add the subtype
    const subtype = addVehicleSubtype(
      newSubType.vehicleTypeId,
      newSubType.name,
      validServices.map(service => ({
        ...service,
        price: Number(service.price),
        id: `service_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      }))
    );

    // Update local state
    const updatedSubtypes = getVehicleSubtypes();
    setSubtypes(updatedSubtypes);

    // Reset form
    setNewSubType({
      vehicleTypeId: "",
      name: "",
      services: [{ name: "", description: "", price: "" }]
    });
    setShowAddSubType(false);
    
    alert(`Subtype "${subtype.name}" added successfully!`);
  };

  // Add a new service field to the subtype form
  const addServiceField = () => {
    setNewSubType(prev => ({
      ...prev,
      services: [...prev.services, { name: "", description: "", price: "" }]
    }));
  };

  // Update a service field in the subtype form
  const updateServiceField = (index, field, value) => {
    const updatedServices = [...newSubType.services];
    updatedServices[index][field] = value;
    setNewSubType(prev => ({ ...prev, services: updatedServices }));
  };

  // Remove a service field from the subtype form
  const removeServiceField = (index) => {
    if (newSubType.services.length > 1) {
      const updatedServices = newSubType.services.filter((_, i) => i !== index);
      setNewSubType(prev => ({ ...prev, services: updatedServices }));
    }
  };

  // Get subtypes for a specific vehicle type
  const getSubtypesForVehicleType = (vehicleTypeId) => {
    return subtypes[vehicleTypeId] || [];
  };

  // Select an icon for the new vehicle
  const handleIconSelect = (icon) => {
    setSelectedVehicleIcon(icon);
    setShowIconPicker(false);
  };

  // NEW: Select an icon for editing vehicle
  const handleEditIconSelect = (icon) => {
    setEditedVehicleIcon(icon);
    setShowEditIconPicker(false);
  };

  return (
    <div className="update-vehicle-types-container">
      <h2>Update Vehicle Types and Service</h2>

      <div className="action-buttons">
        {/* Add Vehicle Button */}
        <button 
          className="btn btn-primary"
          onClick={() => setShowAddVehicle(!showAddVehicle)}
        >
          Add Vehicle
        </button>

        {/* Edit Vehicle Button */}
        <button 
          className="btn btn-secondary"
          onClick={() => setShowEditVehicle(!showEditVehicle)}
        >
          Edit Vehicle
        </button>

        {/* Add Sub Type Button */}
        <button 
          className="btn btn-info"
          onClick={() => setShowAddSubType(!showAddSubType)}
        >
          Add Sub Type
        </button>
      </div>

      {/* Add Vehicle Form */}
      {showAddVehicle && (
        <div className="form-section">
          <h3>Add New Vehicle Type</h3>
          
          {/* Vehicle Name Input */}
          <div className="form-group">
            <label>Vehicle Type Name *</label>
            <input
              type="text"
              placeholder="Enter new vehicle type name"
              value={newVehicleName}
              onChange={(e) => setNewVehicleName(e.target.value)}
              className="form-input"
            />
          </div>

          {/* Icon Selection */}
          <div className="form-group">
            <label>Select Icon *</label>
            <div className="icon-selection-container">
              <div 
                className="icon-preview"
                onClick={() => setShowIconPicker(!showIconPicker)}
              >
                <span className="selected-icon">{selectedVehicleIcon}</span>
                <span className="icon-dropdown-arrow">▼</span>
              </div>
              
              {showIconPicker && (
                <div className="icon-picker-modal">
                  <div className="icon-picker-header">
                    <h4>Select an Icon</h4>
                    <button 
                      className="close-icon-picker"
                      onClick={() => setShowIconPicker(false)}
                    >
                      ×
                    </button>
                  </div>
                  <div className="icons-grid">
                    {VEHICLE_ICONS.map((icon, index) => (
                      <button
                        key={index}
                        className={`icon-option ${icon === selectedVehicleIcon ? 'selected' : ''}`}
                        onClick={() => handleIconSelect(icon)}
                        title={`Select ${icon}`}
                      >
                        {icon}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="form-actions">
            <button onClick={handleAddVehicle} className="btn btn-success">
              Save Vehicle Type
            </button>
            <button 
              onClick={() => {
                setShowAddVehicle(false);
                setNewVehicleName("");
                setSelectedVehicleIcon("🚗");
              }} 
              className="btn btn-cancel"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Edit Vehicle Form - COMPLETELY REWRITTEN */}
      {/* Edit Vehicle Form - UPDATED LAYOUT */}
      {showEditVehicle && (
      <div className="form-section">
        <h3>Edit Vehicle Type & Sub-Types</h3>
        
        <div className="form-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '20px' }}>
        {/* Vehicle Type Selection */}
        <div className="form-group">
            <label>Select Vehicle Type *</label>
            <select 
            value={editingVehicleType}
            onChange={(e) => setEditingVehicleType(e.target.value)}
            className="form-select"
            >
            <option value="">Select Vehicle Type</option>
            {allVehicleTypes.map(type => (
                <option key={type.id} value={type.id}>
                {type.icon} {type.name}
                </option>
            ))}
            </select>
        </div>

        {/* Sub-Type Selection - Only show if vehicle has sub-types */}
        {editingVehicleType && getSubtypesForVehicleType(editingVehicleType).length > 0 && (
            <div className="form-group">
            <label>Select Sub-Type</label>
            <select 
                value={editingSubType}
                onChange={(e) => setEditingSubType(e.target.value)}
                className="form-select"
            >
                <option value="">Select Sub-Type (Optional)</option>
                {getSubtypesForVehicleType(editingVehicleType).map(subtype => (
                <option key={subtype.id} value={subtype.id}>
                    {subtype.name}
                </option>
                ))}
            </select>
            </div>
        )}
        </div>

        {/* Edit Fields Section */}
        {editingVehicleType && (
        <div className="edit-fields-section">
            <h4>Edit Names</h4>
            <div className="form-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
            {/* Edit Vehicle Name */}
            <div className="form-group">
                <label>Edit Vehicle Name *</label>
                <input
                type="text"
                value={editedVehicleName}
                onChange={(e) => setEditedVehicleName(e.target.value)}
                className="form-input"
                placeholder="Enter new vehicle name"
                />
            </div>

            {/* Edit Sub-Type Name - Only show if sub-type is selected */}
            {editingSubType && (
                <div className="form-group">
                <label>Edit Sub-Type Name *</label>
                <input
                    type="text"
                    value={editedSubTypeName}
                    onChange={(e) => setEditedSubTypeName(e.target.value)}
                    className="form-input"
                    placeholder="Enter new sub-type name"
                />
                </div>
            )}
            </div>

            {/* Icon Selection */}
            <div className="form-group">
            <label>Select Vehicle Icon *</label>
            <div className="icon-selection-container">
                <div 
                className="icon-preview"
                onClick={() => setShowEditIconPicker(!showEditIconPicker)}
                >
                <span className="selected-icon">{editedVehicleIcon}</span>
                <span className="icon-dropdown-arrow">▼</span>
                </div>
                
                {showEditIconPicker && (
                <div className="icon-picker-modal">
                    <div className="icon-picker-header">
                    <h4>Select an Icon</h4>
                    <button 
                        className="close-icon-picker"
                        onClick={() => setShowEditIconPicker(false)}
                    >
                        ×
                    </button>
                    </div>
                    <div className="icons-grid">
                    {VEHICLE_ICONS.map((icon, index) => (
                        <button
                        key={index}
                        className={`icon-option ${icon === editedVehicleIcon ? 'selected' : ''}`}
                        onClick={() => handleEditIconSelect(icon)}
                        title={`Select ${icon}`}
                        >
                        {icon}
                        </button>
                    ))}
                    </div>
                </div>
                )}
            </div>
            </div>

            {/* Action Buttons */}
            <div className="form-actions" style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
            <button onClick={handleEditVehicle} className="btn btn-success">
                Update Vehicle Type
            </button>
            
            {editingSubType && (
                <button onClick={handleEditSubType} className="btn btn-info">
                Update Sub-Type
                </button>
            )}
            </div>
        </div>
        )}

        {/* Existing Subtypes Display */}
        {editingVehicleType && (
        <div className="subtypes-list" style={{ marginTop: '20px', padding: '15px', backgroundColor: '#f8f9fa', borderRadius: '5px' }}>
            <h4>Existing Subtypes for {getVehicleTypeById(editingVehicleType)?.name}:</h4>
            {getSubtypesForVehicleType(editingVehicleType).length > 0 ? (
            <ul>
                {getSubtypesForVehicleType(editingVehicleType).map(subtype => (
                <li key={subtype.id} className="subtype-item">
                    <strong>{subtype.name}</strong>
                    <span className="services-count">
                    {subtype.services.length} service{subtype.services.length !== 1 ? 's' : ''}
                    </span>
                </li>
                ))}
            </ul>
            ) : (
            <p>No subtypes defined for this vehicle type.</p>
            )}
        </div>
        )}

        <button 
        onClick={() => setShowEditVehicle(false)} 
        className="btn btn-cancel"
        style={{ marginTop: '20px' }}
        >
        Close
        </button>
    </div>
    )}

      {/* Add Sub Type Form */}
      {showAddSubType && (
        <div className="form-section">
          <h3>Add New Vehicle Sub Type</h3>
          
          {/* Vehicle Type Selection */}
          <div className="form-group">
            <label>Select Vehicle Type *</label>
            <select
              value={newSubType.vehicleTypeId}
              onChange={(e) => setNewSubType(prev => ({
                ...prev,
                vehicleTypeId: e.target.value
              }))}
              className="form-select"
            >
              <option value="">Select Vehicle Type</option>
              {allVehicleTypes.map(type => (
                <option key={type.id} value={type.id}>
                  {type.icon} {type.name}
                </option>
              ))}
            </select>
          </div>

          {/* Sub Type Name */}
          <div className="form-group">
            <label>Sub Type Name *</label>
            <input
              type="text"
              placeholder="e.g., Tata 407, Mini Cooper, Harley Davidson"
              value={newSubType.name}
              onChange={(e) => setNewSubType(prev => ({
                ...prev,
                name: e.target.value
              }))}
              className="form-input"
            />
          </div>

          {/* Services Section */}
          <div className="services-section">
            <h4>Services (At least one required) *</h4>
            {newSubType.services.map((service, index) => (
              <div key={index} className="service-field">
                <div className="service-inputs">
                  <input
                    type="text"
                    placeholder="Service Name *"
                    value={service.name}
                    onChange={(e) => updateServiceField(index, 'name', e.target.value)}
                    className="service-name-input"
                  />
                  <input
                    type="text"
                    placeholder="Description (Optional)"
                    value={service.description}
                    onChange={(e) => updateServiceField(index, 'description', e.target.value)}
                    className="service-desc-input"
                  />
                  <input
                    type="number"
                    placeholder="Price *"
                    value={service.price}
                    onChange={(e) => updateServiceField(index, 'price', e.target.value)}
                    min="0"
                    step="0.01"
                    className="service-price-input"
                  />
                  {newSubType.services.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeServiceField(index)}
                      className="btn btn-danger btn-small"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            ))}
            
            <button 
              type="button" 
              onClick={addServiceField}
              className="btn btn-outline"
            >
              + Add Another Service
            </button>
          </div>

          <div className="form-actions">
            <button onClick={handleAddSubType} className="btn btn-success">
              Save Sub Type & Services
            </button>
            <button 
              onClick={() => setShowAddSubType(false)} 
              className="btn btn-cancel"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Existing Subtypes Summary */}
      <div className="subtypes-summary">
        <h3>Existing Vehicle Types & Subtypes</h3>
        {Object.keys(subtypes).length > 0 ? (
          <div className="vehicle-types-grid">
            {allVehicleTypes.map(vehicleType => {
              const vehicleSubtypes = getSubtypesForVehicleType(vehicleType.id);
              return (
                <div key={vehicleType.id} className="vehicle-type-card">
                  <h4>{vehicleType.icon} {vehicleType.name}</h4>
                  {vehicleSubtypes.length > 0 ? (
                    <ul>
                      {vehicleSubtypes.map(subtype => (
                        <li key={subtype.id} className="subtype-summary">
                          <strong>{subtype.name}</strong>
                          <span className="services-info">
                            {subtype.services.length} service{subtype.services.length !== 1 ? 's' : ''}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="no-subtypes">No subtypes defined</p>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <p>No vehicle subtypes defined yet. Use "Add Sub Type" to create some.</p>
        )}
      </div>
    </div>
  );
}