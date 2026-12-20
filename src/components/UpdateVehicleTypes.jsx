import React, { useMemo, useState, useEffect } from "react";
import {
  VEHICLE_TYPES,
  getVehicleSubtypes,
  addVehicleSubtype,
  updateVehicleSubtype,
  getSubtypesByVehicleType,
  addVehicleType,
  getAllVehicleTypes,
  getVehicleTypeById,
  updateVehicleType
} from "../config/vehicleTypes";
import googleSheetsService from "../services/googleSheetsService";
import CustomDropdown from "./CustomDropdown";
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
  const [vehicleRevision, setVehicleRevision] = useState(0);
  const allVehicleTypes = useMemo(() => getAllVehicleTypes(), [vehicleRevision]);
  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [showEditVehicle, setShowEditVehicle] = useState(false);
  const [showAddSubType, setShowAddSubType] = useState(false);
  const [newVehicleName, setNewVehicleName] = useState("");
  const [selectedVehicleIcon, setSelectedVehicleIcon] = useState("🚗");
  const [showIconPicker, setShowIconPicker] = useState(false);
  const [selectedVehicleType, setSelectedVehicleType] = useState("");

  // NEW: Search state for vehicle types and subtypes
  const [searchTerm, setSearchTerm] = useState("");

  // State variables for editing
  const [editingVehicleType, setEditingVehicleType] = useState("");
  const [editingSubType, setEditingSubType] = useState("");
  const [editedVehicleName, setEditedVehicleName] = useState("");
  const [editedSubTypeName, setEditedSubTypeName] = useState("");
  const [editedVehicleIcon, setEditedVehicleIcon] = useState("");
  const [showEditIconPicker, setShowEditIconPicker] = useState(false);

  const [newSubType, setNewSubType] = useState({
    vehicleTypeId: "",
    name: "",
    services: [{ name: "", description: "", price: "" }]
  });
  const [subtypes, setSubtypes] = useState({});
  const [errors, setErrors] = useState({});

  // Load subtypes on component mount
  useEffect(() => {
    const refreshSettings = () => {
      setSubtypes(getVehicleSubtypes());
      setVehicleRevision(revision => revision + 1);
    };
    refreshSettings();
    window.addEventListener('maanVehicleSettingsUpdated', refreshSettings);
    return () => window.removeEventListener('maanVehicleSettingsUpdated', refreshSettings);
  }, []);

  const persistVehicleSettings = async () => {
    const vehicleTypes = JSON.parse(localStorage.getItem('maanWaterVehicleTypes') || '{}');
    const vehicleSubtypes = getVehicleSubtypes();
    await googleSheetsService.saveBusinessSettings({ vehicleTypes, vehicleSubtypes });
  };

  // Reset edit form when vehicle type changes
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

  // Get subtypes for a specific vehicle type - MOVED BEFORE FILTER FUNCTION
  const getSubtypesForVehicleType = (vehicleTypeId) => {
    return subtypes[vehicleTypeId] || [];
  };

  // NEW: Filter vehicle types and subtypes based on search term
  const filteredVehicleTypes = allVehicleTypes.filter(vehicleType => {
    const vehicleMatches = vehicleType.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      vehicleType.icon.includes(searchTerm);

    const vehicleSubtypes = getSubtypesForVehicleType(vehicleType.id);
    const subtypeMatches = vehicleSubtypes.some(subtype =>
      subtype.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return vehicleMatches || subtypeMatches;
  });

  // NEW: Filter subtypes for a specific vehicle type based on search
  const getFilteredSubtypesForVehicleType = (vehicleTypeId) => {
    const vehicleSubtypes = getSubtypesForVehicleType(vehicleTypeId);
    if (!searchTerm) return vehicleSubtypes;

    return vehicleSubtypes.filter(subtype =>
      subtype.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  };

  // Handle adding a new vehicle type
  const handleAddVehicle = async () => {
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
      try {
        await persistVehicleSettings();
      } catch (error) {
        alert(error.message || 'Vehicle type saved locally but could not be synced.');
        return;
      }
      alert(`Vehicle type "${newVehicleName}" added successfully with icon ${selectedVehicleIcon}`);
      setNewVehicleName("");
      setSelectedVehicleIcon("🚗");
      setShowAddVehicle(false);
      setVehicleRevision(revision => revision + 1);
    } else {
      alert("Failed to add vehicle type. Please try again.");
    }
  };

  // Handle saving both vehicle and sub-type edits
  const handleSaveEdits = async () => {
    if (!editingVehicleType || !editedVehicleName.trim()) {
      alert("Please select a vehicle type and enter a vehicle name");
      return;
    }

    let successCount = 0;
    let messages = [];

    // Check if vehicle name or icon is actually being changed
    const currentVehicle = getVehicleTypeById(editingVehicleType);
    const isVehicleNameChanged = currentVehicle && currentVehicle.name !== editedVehicleName;
    const isVehicleIconChanged = currentVehicle && currentVehicle.icon !== editedVehicleIcon;

    // Update vehicle type if name or icon changed
    if (isVehicleNameChanged || isVehicleIconChanged) {
      const updates = {};
      if (isVehicleNameChanged) updates.name = editedVehicleName;
      if (isVehicleIconChanged) updates.icon = editedVehicleIcon;

      const vehicleSuccess = updateVehicleType(editingVehicleType, updates);

      if (vehicleSuccess) {
        successCount++;
        if (isVehicleNameChanged) messages.push(`Vehicle name updated to "${editedVehicleName}"`);
        if (isVehicleIconChanged) messages.push(`Vehicle icon updated to ${editedVehicleIcon}`);
      }
    }

    // Update sub-type if selected and name changed
    if (editingSubType && editedSubTypeName.trim()) {
      const vehicleSubtypes = getSubtypesForVehicleType(editingVehicleType);
      const currentSubType = vehicleSubtypes.find(st => st.id === editingSubType);
      const isSubTypeNameChanged = currentSubType && currentSubType.name !== editedSubTypeName;

      if (isSubTypeNameChanged) {
        const updatedSubType = updateVehicleSubtype(editingVehicleType, editingSubType, {
          name: editedSubTypeName
        });

        if (updatedSubType) {
          successCount++;
          messages.push(`Sub-type name updated to "${editedSubTypeName}"`);

          // Update local state
          const updatedSubtypes = getVehicleSubtypes();
          setSubtypes(updatedSubtypes);
        }
      }
    }

    if (successCount > 0) {
      const message = messages.length > 0 ? messages.join('\n') : `Successfully updated ${successCount} item(s)!`;
      try {
        await persistVehicleSettings();
      } catch (error) {
        alert(error.message || 'Vehicle settings were changed locally but could not be synced.');
        return;
      }
      alert(message);
      setVehicleRevision(revision => revision + 1);
      setSubtypes(getVehicleSubtypes());
    } else {
      alert("No changes were made. Please make sure you've entered new names or selected a different icon.");
    }
  };

  // Handle adding a new subtype
  const handleAddSubType = async () => {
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

    try {
      await persistVehicleSettings();
    } catch (error) {
      alert(error.message || 'Subtype saved locally but could not be synced.');
      return;
    }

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

  // Select an icon for the new vehicle
  const handleIconSelect = (icon) => {
    setSelectedVehicleIcon(icon);
    setShowIconPicker(false);
  };

  // Select an icon for editing existing vehicle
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
                        key={`icon-${index}`}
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

      {/* Edit Vehicle Form */}
      {showEditVehicle && (
        <div className="form-section">
          <h3>Edit Vehicle Type</h3>

          {/* Vehicle Type Dropdown */}
          <div className="form-group">
            <label>Vehicle Type</label>
            <CustomDropdown
              options={allVehicleTypes.map(type => ({
                label: `${type.icon} ${type.name}`,
                value: type.id
              }))}
              value={editingVehicleType}
              onChange={(value) => setEditingVehicleType(value)}
              placeholder="Select Vehicle Type to Edit"
              className="form-select-dropdown"
            />
          </div>

          {/* Sub-Type Dropdown - Only show if vehicle has sub-types */}
          {editingVehicleType && getSubtypesForVehicleType(editingVehicleType).length > 0 && (
            <div className="form-group">
              <label>Sub-Type</label>
              <CustomDropdown
                options={getSubtypesForVehicleType(editingVehicleType).map(subtype => ({
                  label: subtype.name,
                  value: subtype.id
                }))}
                value={editingSubType}
                onChange={(value) => setEditingSubType(value)}
                placeholder="Select Sub-Type"
                className="form-select-dropdown"
              />
            </div>
          )}

          {/* Edit Fields - Show when vehicle type is selected */}
          {editingVehicleType && (
            <div className="edit-fields">
              <h4>Edit Vehicle Details</h4>

              {/* Edit Vehicle Name Field */}
              <div className="form-group">
                <label>Edit Vehicle Name</label>
                <input
                  type="text"
                  value={editedVehicleName}
                  onChange={(e) => setEditedVehicleName(e.target.value)}
                  className="form-input"
                  placeholder="Enter new vehicle name"
                />
              </div>

              {/* Edit Vehicle Icon Field */}
              <div className="form-group">
                <label>Edit Vehicle Icon</label>
                <div className="icon-selection-container">
                  <div
                    className="icon-preview"
                    onClick={() => setShowEditIconPicker(!showEditIconPicker)}
                  >
                    <span className="selected-icon">{editedVehicleIcon}</span>
                    <span className="icon-dropdown-arrow">▼</span>
                    <span className="current-icon-label">Current Icon</span>
                  </div>

                  {showEditIconPicker && (
                    <div className="icon-picker-modal">
                      <div className="icon-picker-header">
                        <h4>Select a New Icon</h4>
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
                            key={`edit-icon-${index}`}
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
                <small style={{ color: '#666', marginTop: '5px', display: 'block' }}>
                  Current icon will be replaced with the selected one
                </small>
              </div>

              {/* Edit Sub-Type Name Field - Only show if sub-type is selected */}
              {editingSubType && (
                <div className="form-group">
                  <label>Edit Sub-Type Name</label>
                  <input
                    type="text"
                    value={editedSubTypeName}
                    onChange={(e) => setEditedSubTypeName(e.target.value)}
                    className="form-input"
                    placeholder="Enter new sub-type name"
                  />
                </div>
              )}

              {/* Save Button */}
              <div className="form-actions">
                <button onClick={handleSaveEdits} className="btn btn-success">
                  Save Changes
                </button>
              </div>
            </div>
          )}

          <button
            onClick={() => setShowEditVehicle(false)}
            className="btn btn-cancel"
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
            <CustomDropdown
              options={allVehicleTypes.map(type => ({
                label: `${type.icon} ${type.name}`,
                value: type.id
              }))}
              value={newSubType.vehicleTypeId}
              onChange={(value) => setNewSubType(prev => ({
                ...prev,
                vehicleTypeId: value
              }))}
              placeholder="Select Vehicle Type"
              className="form-select-dropdown"
            />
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
              <div key={`service-${index}`} className="service-field">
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
        <div className="subtypes-header">
          <h3>Existing Vehicle Types & Subtypes</h3>

          {/* Search Bar */}
          <div className="search-container">
            <input
              type="text"
              placeholder="Search vehicle types or subtypes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="clear-search-btn"
                title="Clear search"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {filteredVehicleTypes.length > 0 ? (
          <div className="vehicle-types-grid">
            {filteredVehicleTypes.map(vehicleType => {
              const filteredSubtypes = getFilteredSubtypesForVehicleType(vehicleType.id);
              const totalSubtypes = getSubtypesForVehicleType(vehicleType.id).length;

              return (
                <div key={vehicleType.id} className="vehicle-type-card">
                  <div className="vehicle-type-header">
                    <h4>{vehicleType.icon} {vehicleType.name}</h4>
                    <span className="subtype-count">
                      {filteredSubtypes.length}/{totalSubtypes} subtypes
                      {searchTerm && filteredSubtypes.length === 0 && (
                        <span className="no-match"> (No matches)</span>
                      )}
                    </span>
                  </div>

                  {filteredSubtypes.length > 0 ? (
                    <ul>
                      {filteredSubtypes.map(subtype => (
                        <li key={subtype.id} className="subtype-summary">
                          <strong>{subtype.name}</strong>
                          <span className="services-info">
                            {subtype.services.length} service{subtype.services.length !== 1 ? 's' : ''}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : totalSubtypes > 0 ? (
                    <p className="no-matching-subtypes">
                      No subtypes match your search
                    </p>
                  ) : (
                    <p className="no-subtypes">No subtypes defined</p>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="no-results-message">
            {searchTerm ? (
              <p>No vehicle types or subtypes found matching</p>
            ) : (
              <p>No vehicle types defined yet. Use "Add Vehicle" to create some.</p>
            )}
          </div>
        )}

        {/* Search Summary */}
        {searchTerm && filteredVehicleTypes.length > 0 && (
          <div className="search-summary">
            <p>
              Showing {filteredVehicleTypes.length} vehicle type{filteredVehicleTypes.length !== 1 ? 's' : ''}
              matching "{searchTerm}"
            </p>
          </div>
        )}
      </div>
    </div>
  );
}