import React, { useState, useEffect } from "react";
import { getAllVehicleTypes, getSubtypesByVehicleType } from "../config/vehicleTypes";
import { SERVICES } from "../config/services";
import { PRICING } from "../config/pricing";
import "./Detailing.css";
import UpdateVehicleTypes from "./UpdateVehicleTypes";
import CompanyDetails from "./CompanyDetails";
import CustomDropdown from "./CustomDropdown";

// Local storage key for storing updated pricing and services
const LOCAL_STORAGE_KEY = "maanWaterServicePricing";

export default function Detailing({ canAccessCompanyDetails = true }) {
  const allVehicleTypes = getAllVehicleTypes();
  const [vehicleTypeId, setVehicleTypeId] = useState("");
  const [selectedSubType, setSelectedSubType] = useState("");
  const [availableSubTypes, setAvailableSubTypes] = useState([]);
  const [serviceRows, setServiceRows] = useState([]);
  const [errors, setErrors] = useState({});
  const [activeTab, setActiveTab] = useState(() => {
    // Load active tab from localStorage or default to "manage"
    return localStorage.getItem('detailingActiveTab') || "manage";
  });
  const [focusedInput, setFocusedInput] = useState(null);

  // Save active tab to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('detailingActiveTab', activeTab);
    
    // Also save to detailed state for better persistence
    const detailingState = {
      activeTab,
      vehicleTypeId,
      selectedSubType,
      lastSaved: new Date().toISOString()
    };
    localStorage.setItem('detailingPageState', JSON.stringify(detailingState));
  }, [activeTab, vehicleTypeId, selectedSubType]);

  // Load detailed state from localStorage on component mount
  useEffect(() => {
    const savedDetailingState = localStorage.getItem('detailingPageState');
    if (savedDetailingState) {
      try {
        const detailingState = JSON.parse(savedDetailingState);
        if (detailingState.activeTab) {
          setActiveTab(detailingState.activeTab);
        }
        if (detailingState.vehicleTypeId) {
          setVehicleTypeId(detailingState.vehicleTypeId);
        }
        if (detailingState.selectedSubType) {
          setSelectedSubType(detailingState.selectedSubType);
        }
      } catch (error) {
        console.error('Error loading detailing state:', error);
      }
    }
  }, []);

  // Convert vehicle types to dropdown options
  const vehicleOptions = allVehicleTypes.map(vt => ({
    value: vt.id,
    label: `${vt.icon} ${vt.name}`
  }));

  // Convert subtypes to dropdown options
  const subTypeOptions = availableSubTypes.map(subtype => ({
    value: subtype.id,
    label: subtype.name
  }));

  // Enhanced number input handler with better validation
  const handleNumberInput = (id, field) => (e) => {
    const value = e.target.value;
    
    // Allow empty input, numbers, and decimal points
    if (value === '' || /^-?\d*\.?\d*$/.test(value)) {
      updateRow(id, field, value);
    }
  };

  // Handle focus to clear the initial zero
  const handleInputFocus = (id, field) => (e) => {
    setFocusedInput(`${id}_${field}`);
    const currentRow = serviceRows.find(row => row.id === id);
    const currentValue = currentRow ? currentRow[field] : '';
    
    // If the current value is 0, clear the input for fresh typing
    if (currentValue === 0 || currentValue === '0') {
      updateRow(id, field, '');
    }
  };

  // Handle blur to format the value properly
  const handleInputBlur = (id, field) => (e) => {
    setFocusedInput(null);
    const value = e.target.value;
    
    // If empty, set to 0, otherwise parse the value
    if (value === '' || value === '-') {
      updateRow(id, field, 0);
    } else {
      const numValue = parseFloat(value) || 0;
      updateRow(id, field, numValue);
    }
  };

  // Load subtypes when vehicle type changes
  useEffect(() => {
    if (vehicleTypeId) {
      const subtypes = getSubtypesByVehicleType(vehicleTypeId);
      setAvailableSubTypes(subtypes || []);
    } else {
      setAvailableSubTypes([]);
      setSelectedSubType("");
    }
  }, [vehicleTypeId]);

  // Fetch saved services from localStorage based on vehicle type and subtype
  useEffect(() => {
    if (!vehicleTypeId) {
      setServiceRows([]);
      setErrors({});
      return;
    }

    const savedData = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY)) || {};
    
    // Create a unique key for vehicle type + subtype combination
    const storageKey = selectedSubType ? `${vehicleTypeId}_${selectedSubType}` : vehicleTypeId;
    const savedServices = savedData[storageKey] || [];

    if (savedServices.length > 0) {
      setServiceRows(savedServices);
    } else {
      setServiceRows([]);
    }
    
    setErrors({});
  }, [vehicleTypeId, selectedSubType]);

  // Update localStorage with the modified service list
  useEffect(() => {
    if (!vehicleTypeId) return;
    
    const storageKey = selectedSubType ? `${vehicleTypeId}_${selectedSubType}` : vehicleTypeId;
    const allData = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY)) || {};
    allData[storageKey] = serviceRows;
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(allData));
  }, [serviceRows, vehicleTypeId, selectedSubType]);

  // Redirect service providers away from company details tab
  useEffect(() => {
    if (activeTab === "companies" && !canAccessCompanyDetails) {
      setActiveTab("manage");
    }
  }, [activeTab, canAccessCompanyDetails]);

  // Enhanced tab change handler with persistence
  const handleTabChange = (tabName) => {
    setActiveTab(tabName);
    
    // Save tab-specific state
    const tabState = {
      tab: tabName,
      timestamp: new Date().toISOString(),
      vehicleTypeId,
      selectedSubType
    };
    localStorage.setItem(`detailingTab_${tabName}`, JSON.stringify(tabState));
  };

  // Add a new service row
  const addRow = () => {
    setServiceRows((rows) => [
      ...rows,
      { 
        id: `new_${Date.now()}`, 
        serviceId: `custom_${Date.now()}`,
        serviceName: "", 
        description: "", 
        price: "" 
      },
    ]);
  };

  // Update service row field
  const updateRow = (id, field, value) => {
    setServiceRows((rows) =>
      rows.map((row) =>
        row.id === id ? { ...row, [field]: field === "price" ? value : value } : row
      )
    );
    setErrors((errs) => ({ ...errs, [id]: { ...errs[id], [field]: false } }));
  };

  // Delete a service row
  const deleteRow = (id) => {
    setServiceRows((rows) => rows.filter((row) => row.id !== id));
    setErrors((errs) => {
      const copy = { ...errs };
      delete copy[id];
      return copy;
    });
  };

  const validateRows = () => {
    let isValid = true;
    const newErrors = {};
    
    if (serviceRows.length === 0) {
      alert("Please add at least one service with name and price before saving.");
      return false;
    }
    
    serviceRows.forEach((row) => {
      const rowErrors = {};
      if (!row.serviceName || row.serviceName.trim() === "") {
        rowErrors.serviceName = true;
        isValid = false;
      }
      const priceValue = typeof row.price === 'string' ? parseFloat(row.price) || 0 : row.price;
      if (priceValue === "" || isNaN(priceValue) || priceValue < 0) {
        rowErrors.price = true;
        isValid = false;
      }
      if (Object.keys(rowErrors).length > 0) {
        newErrors[row.id] = rowErrors;
      }
    });
    setErrors(newErrors);
    return isValid;
  };

  // Handle vehicle type change with validation using custom dropdown
  const handleVehicleTypeChange = (selectedTypeId) => {
    if (vehicleTypeId && serviceRows.length > 0) {
      const hasUnsavedChanges = serviceRows.some(row => 
        !row.serviceName || !row.price || row.serviceName.trim() === "" || row.price === ""
      );
      
      if (hasUnsavedChanges) {
        const confirmChange = window.confirm(
          "You have unsaved service changes. Are you sure you want to change vehicle type? All unsaved changes will be lost."
        );
        if (!confirmChange) {
          return;
        }
      }
    }
    
    setVehicleTypeId(selectedTypeId);
  };

  // Handle subtype change
  const handleSubTypeChange = (subTypeId) => {
    if (selectedSubType && serviceRows.length > 0) {
      const hasUnsavedChanges = serviceRows.some(row => 
        !row.serviceName || !row.price || row.serviceName.trim() === "" || row.price === ""
      );
      
      if (hasUnsavedChanges) {
        const confirmChange = window.confirm(
          "You have unsaved service changes. Are you sure you want to change sub-type? All unsaved changes will be lost."
        );
        if (!confirmChange) {
          return;
        }
      }
    }
    
    setSelectedSubType(subTypeId);
  };

  // Handle save with enhanced validation
  const handleSave = () => {
    if (!vehicleTypeId) {
      alert("Please select a vehicle type first.");
      return;
    }

    if (serviceRows.length === 0) {
      alert("Please add at least one service before saving.");
      return;
    }

    if (validateRows()) {
      const incompleteServices = serviceRows.filter(row => 
        !row.serviceName.trim() || !row.price || row.price === ""
      );

      if (incompleteServices.length > 0) {
        alert("Please complete all service names and prices before saving.");
        return;
      }

      alert("Services saved successfully!");
    } else {
      alert("Please complete all required fields properly before saving.");
    }
  };

  // Get current vehicle/subtype name for display
  const getCurrentSelectionName = () => {
    const vehicleType = allVehicleTypes.find(vt => vt.id === vehicleTypeId);
    if (!vehicleType) return "";
    
    if (selectedSubType) {
      const subType = availableSubTypes.find(st => st.id === selectedSubType);
      return `${vehicleType.name} - ${subType?.name || selectedSubType}`;
    }
    
    return vehicleType.name;
  };

  // Helper function to get display value for price input
  const getPriceDisplayValue = (row) => {
    if (focusedInput === `${row.id}_price`) {
      return row.price;
    }
    return row.price || 0;
  };

  return (
    <div className="detailing-container">
      <h2>🚗 Detailing Management</h2>

      {/* Auto-save indicator */}
      <div className="auto-save-indicator" style={{ 
        marginBottom: '15px', 
        padding: '8px 12px', 
        background: 'rgba(102, 126, 234, 0.2)', 
        borderRadius: '4px', 
        fontSize: '12px',
        color: 'rgba(255, 255, 255, 0.9)',
        border: '1px solid rgba(102, 126, 234, 0.4)'
      }}>
        <span className="auto-save-badge">💾 Auto-saving</span>
        <small> Tab selection and form state preserved on refresh</small>
      </div>

      {/* Tab Navigation */}
      <div className="detailing-nav">
        <button
          className={activeTab === "manage" ? "active" : ""}
          onClick={() => handleTabChange("manage")}
        >
          Manage Vehicle Services
        </button>
        <button
          className={activeTab === "types" ? "active" : ""}
          onClick={() => handleTabChange("types")}
        >
          Update Vehicle Types & Services
        </button>
        {canAccessCompanyDetails && (
          <button
            className={activeTab === "companies" ? "active" : ""}
            onClick={() => handleTabChange("companies")}
          >
            Company Details
          </button>
        )}
      </div>

      {/* Manage Vehicle Services Tab */}
      {activeTab === "manage" && (
        <div className="manage-services-tab">
          <h3>Manage Vehicle Services</h3>
          
          {/* Service Management Section */}
          <div className="service-management-section">
            <div className="detailing-form-grid">
              <div className="form-group">
                <label>Vehicle Type *</label>
                <CustomDropdown
                  options={vehicleOptions}
                  value={vehicleTypeId}
                  onChange={handleVehicleTypeChange}
                  placeholder="Select Vehicle Type"
                  searchable={true}
                />
              </div>

              {/* Sub Type Selection - Only show if vehicle has subtypes */}
              {availableSubTypes.length > 0 && (
                <div className="form-group">
                  <label>Vehicle Sub Type {selectedSubType ? "(Optional)" : ""}</label>
                  <CustomDropdown
                    options={subTypeOptions}
                    value={selectedSubType}
                    onChange={handleSubTypeChange}
                    placeholder="Select Sub Type (Optional)"
                    searchable={true}
                  />
                  {selectedSubType && (
                    <small style={{ color: 'rgba(102, 126, 234, 0.9)', marginTop: '5px', display: 'block' }}>
                      Managing services for {availableSubTypes.find(st => st.id === selectedSubType)?.name}
                    </small>
                  )}
                </div>
              )}

              <div className="form-group">
                <label>Actions</label>
                <button 
                  onClick={addRow} 
                  disabled={!vehicleTypeId}
                  className="add-service-btn"
                >
                  Add Service Row
                </button>
              </div>
            </div>

            {vehicleTypeId && (
              <div className="services-info">
                <p>
                  💡 <strong>Important:</strong> Each service must have a name and price. Description is optional.
                  You must add at least one service before saving.
                </p>
                <p>
                  <strong>Usage:</strong> These custom services will be available in the Billing section when you select{" "}
                  {selectedSubType ? "this vehicle sub-type" : "this vehicle type"}.
                </p>
                {availableSubTypes.length > 0 && !selectedSubType && (
                  <p className="info-note">
                    ℹ️ <strong>Note:</strong> This vehicle type has sub-types available. You can manage services for the main type or select a specific sub-type above.
                  </p>
                )}
              </div>
            )}

            {vehicleTypeId && serviceRows.length > 0 ? (
              <div className="table-container">
                <table className="detailing-table">
                  <thead>
                    <tr>
                      <th style={{ width: "35%" }}>Service Name *</th>
                      <th style={{ width: "35%" }}>Description</th>
                      <th style={{ width: "20%" }}>Price (₹) *</th>
                      <th style={{ width: "10%" }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {serviceRows.map((row) => (
                      <tr key={row.id}>
                        <td>
                          <input
                            type="text"
                            value={row.serviceName}
                            onChange={(e) => updateRow(row.id, "serviceName", e.target.value)}
                            className={errors[row.id]?.serviceName ? "error" : ""}
                            placeholder="Service Name (Required)"
                            onWheel={(e) => e.target.blur()}
                          />
                          {errors[row.id]?.serviceName && <span className="error-message">Service name is required</span>}
                        </td>
                        <td>
                          <input
                            type="text"
                            value={row.description}
                            onChange={(e) => updateRow(row.id, "description", e.target.value)}
                            placeholder="Description (Optional)"
                            onWheel={(e) => e.target.blur()}
                          />
                        </td>
                        <td>
                          {/* Enhanced price input with proper handling */}
                          <input
                            type="text"
                            inputMode="decimal"
                            pattern="[0-9]*\.?[0-9]*"
                            value={getPriceDisplayValue(row)}
                            onChange={handleNumberInput(row.id, "price")}
                            onFocus={handleInputFocus(row.id, "price")}
                            onBlur={handleInputBlur(row.id, "price")}
                            onWheel={(e) => e.target.blur()}
                            onKeyDown={(e) => {
                              if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                                e.preventDefault();
                              }
                            }}
                            className={`no-spinner salary-input-fixed ${errors[row.id]?.price ? "error" : ""}`}
                            placeholder="Price (Required)"
                          />
                          {errors[row.id]?.price && (
                            <span className="error-message">Valid price is required</span>
                          )}
                        </td>
                        <td>
                          <button
                            onClick={() => deleteRow(row.id)}
                            className="delete-btn"
                            title="Delete Service Row"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan="2" style={{ textAlign: 'right', fontWeight: '600', padding: '12px' }}>
                        Total Services:
                      </td>
                      <td style={{ fontWeight: '600', padding: '12px' }}>
                        {serviceRows.length}
                      </td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            ) : vehicleTypeId ? (
              <div className="info-message">
                <p>No services added yet. Click "Add Service Row" to create your first service.</p>
                <p className="warning-message">
                  ⚠️ You must add at least one service before saving.
                </p>
              </div>
            ) : (
              <div className="info-message">
                <p>Please select a vehicle type to manage services.</p>
              </div>
            )}

            {/* Action Buttons */}
            <div className="detailing-actions">
              {vehicleTypeId && (
                <button
                  onClick={handleSave}
                  disabled={!vehicleTypeId || serviceRows.length === 0}
                  className="save-services-btn"
                >
                  Save Services
                </button>
              )}
            </div>

            {/* Current Services Summary */}
            {vehicleTypeId && serviceRows.length > 0 && (
              <div className="services-summary">
                <h4>Current Services Summary</h4>
                <div className="summary-card">
                  <p><strong>Managing:</strong> {getCurrentSelectionName()}</p>
                  <p><strong>Total Services:</strong> {serviceRows.length}</p>
                  <p><strong>Total Amount (if all selected):</strong> ₹{serviceRows.reduce((sum, row) => {
                    const priceValue = typeof row.price === 'string' ? parseFloat(row.price) || 0 : row.price;
                    return sum + (priceValue || 0);
                  }, 0).toFixed(2)}</p>
                  <p className="summary-ready">
                    ✅ Services ready to be used in billing for{" "}
                    {selectedSubType ? "this sub-type" : "this vehicle type"}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Update Vehicle Types Tab */}
      {activeTab === "types" && (
        <div className="update-types-tab">
          <UpdateVehicleTypes />
        </div>
      )}

      {/* Company Details Tab - Only show if user has access */}
      {activeTab === "companies" && canAccessCompanyDetails && (
        <div className="company-details-tab">
          <CompanyDetails />
        </div>
      )}

      {/* Access Denied Message for Company Details */}
      {activeTab === "companies" && !canAccessCompanyDetails && (
        <div className="access-denied">
          <div className="access-denied-content">
            <span className="access-denied-icon">🚫</span>
            <h2>Access Denied</h2>
            <p>You don't have permission to access the Company Details section.</p>
            <button 
              className="access-denied-btn"
              onClick={() => handleTabChange("manage")}
            >
              Go to Manage Services
            </button>
          </div>
        </div>
      )}
    </div>
  );
}