import React, { useRef, useState, useEffect } from "react";
import { getAllVehicleTypes, getSubtypesByVehicleType } from "../config/vehicleTypes";
import { SERVICES } from "../config/services";
import { PRICING } from "../config/pricing";
import "./Detailing.css";
import UpdateVehicleTypes from "./UpdateVehicleTypes";
import CompanyDetails from "./CompanyDetails";
import CustomDropdown from "./CustomDropdown";
import googleSheetsService from "../services/googleSheetsService";

// Local storage key for storing updated pricing and services
const LOCAL_STORAGE_KEY = "maanWaterServicePricing";

export default function Detailing({ onNavigate, canAccessCompanyDetails = true, currentUser }) {
  const allVehicleTypes = getAllVehicleTypes();
  const [vehicleTypeId, setVehicleTypeId] = useState("");
  const [selectedSubType, setSelectedSubType] = useState("");
  const [availableSubTypes, setAvailableSubTypes] = useState([]);
  const [serviceRows, setServiceRows] = useState([]);
  const [, setVehicleSettingsRevision] = useState(0);
  const initialServiceRowsRef = useRef([]);
  const [errors, setErrors] = useState({});
  const [activeTab, setActiveTab] = useState(() => {
    // Load active tab from localStorage or default to "manage"
    return localStorage.getItem('detailingActiveTab') || "manage";
  });
  const [focusedInput, setFocusedInput] = useState(null);

  useEffect(() => {
    const refreshVehicleTypes = () => setVehicleSettingsRevision(revision => revision + 1);
    window.addEventListener('maanVehicleSettingsUpdated', refreshVehicleTypes);
    return () => window.removeEventListener('maanVehicleSettingsUpdated', refreshVehicleTypes);
  }, []);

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

    const loadServiceRows = () => {
      const savedData = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY) || '{}');
      const storageKey = selectedSubType ? `${vehicleTypeId}_${selectedSubType}` : vehicleTypeId;
      const savedServices = savedData[storageKey] || [];
      const selectedSubtype = availableSubTypes.find(subtype => subtype.id === selectedSubType);
      const standardServices = selectedSubType
        ? (selectedSubtype?.services || []).map(service => {
          const savedService = savedServices.find(row => row.serviceId === service.id);
          return savedService ? {
            ...service,
            ...savedService,
            isDefault: true,
            serviceId: service.id,
            serviceName: savedService.serviceName || service.name
          } : {
            id: `base_${selectedSubType}_${service.id}`,
            serviceId: service.id,
            serviceName: service.name,
            description: service.description || '',
            price: service.price ?? '',
            effectiveFrom: '',
            isDefault: true
          };
        })
        : Object.values(SERVICES).map(service => {
        const savedService = savedServices.find(row => row.serviceId === service.id);
        return savedService ? { ...savedService, isDefault: true } : {
          id: `base_${vehicleTypeId}_${service.id}`,
          serviceId: service.id,
          serviceName: service.name,
          description: service.description,
          price: PRICING[vehicleTypeId]?.[service.id] ?? '',
          effectiveFrom: '',
          isDefault: true
        };
      });
      const standardIds = new Set(standardServices.map(service => service.serviceId));
      const customServices = savedServices.filter(service => !standardIds.has(service.serviceId));
      const rows = [...standardServices, ...customServices];
      setServiceRows(rows);
      initialServiceRowsRef.current = rows.map(row => ({ ...row }));
      setErrors({});
    };

    loadServiceRows();
    window.addEventListener('maanPricingUpdated', loadServiceRows);
    return () => window.removeEventListener('maanPricingUpdated', loadServiceRows);
  }, [vehicleTypeId, selectedSubType, availableSubTypes]);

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
        price: "",
        effectiveFrom: new Date().toISOString().slice(0, 10),
        isCustom: true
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
  const handleSave = async () => {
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

      const storageKey = selectedSubType ? `${vehicleTypeId}_${selectedSubType}` : vehicleTypeId;
      const allData = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY) || '{}');
      const updatedRows = serviceRows.map(row => ({
        ...row,
        price: Number(row.price)
      }));
      const previousRows = initialServiceRowsRef.current;
      const effectiveFrom = new Date().toISOString().slice(0, 10);
      let history;
      try {
        history = await googleSheetsService.getBillingEvaluation();
      } catch (error) {
        console.error('Unable to load billing evaluation history:', error);
        alert(error.message || 'Unable to load billing history. Update the Apps Script deployment and try again.');
        return;
      }
      const activeHistory = history.filter(record =>
        record.vehicleTypeId === vehicleTypeId &&
        (record.subtypeId || '') === (selectedSubType || '') &&
        !record.effectiveTo
      );
      const invalidPeriod = updatedRows.find(row => {
        const previousRow = previousRows.find(item => item.serviceId === row.serviceId);
        const activeRecord = activeHistory.find(item => item.serviceId === row.serviceId);
        return previousRow &&
          Number(previousRow.price) !== Number(row.price) &&
          activeRecord?.effectiveFrom &&
          (row.effectiveFrom || effectiveFrom) < activeRecord.effectiveFrom;
      });
      if (invalidPeriod) {
        alert(`The effective date for "${invalidPeriod.serviceName}" cannot be earlier than its current billing period.`);
        return;
      }
      const changes = [];
      const actor = currentUser?.name || currentUser?.role || 'Manager';
      const vehicleTypeName = allVehicleTypes.find(type => type.id === vehicleTypeId)?.name || vehicleTypeId;
      const subtypeName = availableSubTypes.find(type => type.id === selectedSubType)?.name || '';
      const recordFor = (row, record) => ({
        id: `billing_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        vehicleTypeId,
        vehicleTypeName,
        subtypeId: selectedSubType || '',
        subtypeName,
        serviceId: row.serviceId,
        serviceName: row.serviceName,
        description: row.description || '',
        changedBy: actor,
        changedAt: new Date().toISOString(),
        ...record
      });

      updatedRows.forEach(row => {
        const previousRow = previousRows.find(item => item.serviceId === row.serviceId);
        const activeRecord = activeHistory.find(item => item.serviceId === row.serviceId);
        const rowEffectiveFrom = row.effectiveFrom || effectiveFrom;
        if (!previousRow) {
          changes.push(recordFor(row, {
            action: 'service_added',
            previousPrice: null,
            newPrice: Number(row.price),
            effectiveFrom: rowEffectiveFrom,
            effectiveTo: null,
          }));
          return;
        }

        const priceChanged = Number(previousRow.price) !== Number(row.price);
        if (priceChanged) {
          const previousPrice = activeRecord ? Number(activeRecord.newPrice) : Number(previousRow.price);
          if (activeRecord) {
            activeRecord.effectiveTo = rowEffectiveFrom;
          } else if (!history.some(record =>
            record.vehicleTypeId === vehicleTypeId &&
            (record.subtypeId || '') === (selectedSubType || '') &&
            record.serviceId === row.serviceId
          )) {
            changes.push(recordFor(previousRow, {
              action: 'price_baseline',
              previousPrice: null,
              newPrice: Number(previousRow.price),
              effectiveFrom: previousRow.effectiveFrom || '',
              effectiveTo: rowEffectiveFrom,
              changedBy: 'Historical baseline'
            }));
          }
          changes.push(recordFor(row, {
            action: 'price_updated',
            previousPrice,
            newPrice: Number(row.price),
            effectiveFrom: rowEffectiveFrom,
            effectiveTo: null,
          }));
          return;
        }

        const hasServiceHistory = history.some(record =>
          record.vehicleTypeId === vehicleTypeId &&
          (record.subtypeId || '') === (selectedSubType || '') &&
          record.serviceId === row.serviceId
        );
        if (!activeRecord && row.effectiveFrom && !hasServiceHistory) {
          changes.push(recordFor(row, {
            action: 'price_baseline',
            previousPrice: null,
            newPrice: Number(row.price),
            effectiveFrom: row.effectiveFrom,
            effectiveTo: null,
            changedBy: actor
          }));
        }

        if (activeRecord && row.effectiveFrom && activeRecord.effectiveFrom !== row.effectiveFrom) {
          activeRecord.effectiveFrom = row.effectiveFrom;
        }

        if (previousRow.serviceName !== row.serviceName || previousRow.description !== row.description) {
          changes.push(recordFor(row, {
            action: 'service_details_updated',
            previousServiceName: previousRow.serviceName,
            previousDescription: previousRow.description || '',
            previousPrice: Number(previousRow.price),
            newPrice: Number(row.price),
            effectiveFrom: rowEffectiveFrom,
            effectiveTo: rowEffectiveFrom
          }));
        }
      });

      previousRows.forEach(row => {
        if (!updatedRows.some(item => item.serviceId === row.serviceId)) {
          const activeRecord = activeHistory.find(item => item.serviceId === row.serviceId);
          if (activeRecord) activeRecord.effectiveTo = effectiveFrom;
          changes.push(recordFor(row, {
            action: 'service_removed',
            previousPrice: activeRecord ? Number(activeRecord.newPrice) : Number(row.price),
            newPrice: null,
            effectiveFrom: row.effectiveFrom || effectiveFrom,
            effectiveTo: effectiveFrom,
          }));
        }
      });

      try {
        if (changes.length) {
          await googleSheetsService.saveBillingEvaluation([...history, ...changes]);
        }
        allData[storageKey] = updatedRows;
        const saveResult = await googleSheetsService.savePricing(allData);
        if (!saveResult.success) {
          throw new Error(saveResult.error || 'Unable to save service charges.');
        }
        initialServiceRowsRef.current = updatedRows.map(row => ({ ...row }));
        alert("Services saved and billing changes recorded.");
      } catch (error) {
        console.error('Unable to save service pricing and history:', error);
        alert(error.message || 'Unable to save service charges. Please try again.');
        return;
      }

      const hasDraft = localStorage.getItem('maanWaterBillingDraft');
      if (hasDraft && onNavigate && window.confirm('Would you like to return to your draft invoice now?')) {
        onNavigate('service');
      }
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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>🚗 Detailing Management</h2>
        {localStorage.getItem('maanWaterBillingDraft') && (
          <button
            onClick={() => onNavigate('billing')}
            className="return-to-billing-btn"
            style={{
              padding: '8px 16px',
              background: 'rgba(40, 167, 69, 0.2)',
              border: '1px solid #28a745',
              color: '#28a745',
              borderRadius: '6px',
              cursor: 'pointer',
              fontWeight: 'bold',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            ⬅️ Return to Draft Invoice
          </button>
        )}
      </div>

      {/* Save indicator */}
      <div className="auto-save-indicator" style={{
        marginBottom: '15px',
        padding: '8px 12px',
        background: 'rgba(102, 126, 234, 0.2)',
        borderRadius: '4px',
        fontSize: '12px',
        color: 'rgba(255, 255, 255, 0.9)',
        border: '1px solid rgba(102, 126, 234, 0.4)'
      }}>
        <span className="auto-save-badge">💾 Save to apply</span>
        <small> Service prices and their billing history are saved together when you click Save Services.</small>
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
                      <th style={{ width: "28%" }}>Service Name *</th>
                      <th style={{ width: "28%" }}>Description</th>
                      <th style={{ width: "16%" }}>Price (₹) *</th>
                      <th style={{ width: "18%" }}>Rate Effective From</th>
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
                          <input
                            type="date"
                            value={row.effectiveFrom || ''}
                            onChange={(e) => updateRow(row.id, "effectiveFrom", e.target.value)}
                            aria-label={`Effective date for ${row.serviceName || 'service'}`}
                          />
                        </td>
                        <td>
                          <button
                            onClick={() => deleteRow(row.id)}
                            className="delete-btn"
                            disabled={row.isDefault}
                            title={row.isDefault ? "Standard services cannot be removed" : "Delete Service Row"}
                          >
                            {row.isDefault ? "Standard" : "Delete"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan="3" style={{ textAlign: 'right', fontWeight: '600', padding: '12px' }}>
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
          <CompanyDetails onNavigate={onNavigate} />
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