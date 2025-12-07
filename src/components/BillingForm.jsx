import React, { useState, useEffect } from "react";
import { getAllVehicleTypes, getSubtypesByVehicleType } from "../config/vehicleTypes";
import { SERVICES } from "../config/services";
import { EMPLOYEES, getAllEmployees } from "../config/employees";
import { getPrice } from "../config/pricing";
import EmployeeImage from "./EmployeeImage";
import CustomDropdown from "./CustomDropdown";
import "./BillingForm.css";
import { getAllImagePaths } from '../utils/imageLoader';
import googleSheetsService from "../services/googleSheetsService"; // ✅ IMPORT ADDED

const LOCAL_STORAGE_KEY = "maanWaterServicePricing";
const COMPANY_STORAGE_KEY = "maanWaterCompanyDetails";
const INVOICES_KEY = "maanWaterServiceInvoices"; // Add this constant

function BillingForm({ employees, onInvoiceGenerated }) {
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [vehicleType, setVehicleType] = useState("");
  const [selectedSubType, setSelectedSubType] = useState("");
  const [availableSubTypes, setAvailableSubTypes] = useState([]);
  const [vehicleLicense, setVehicleLicense] = useState("");
  const [selectedServices, setSelectedServices] = useState([]);
  const [selectedEmployees, setSelectedEmployees] = useState([]);
  const [tips, setTips] = useState("");
  const [notes, setNotes] = useState("");
  const [additionalCharge, setAdditionalCharge] = useState("");
  const [discount, setDiscount] = useState("");

  const [selectedCompany, setSelectedCompany] = useState("");
  const [companyList, setCompanyList] = useState([]);
  const [vehicleTypes, setVehicleTypes] = useState(getAllVehicleTypes());
  const [phoneError, setPhoneError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [customServices, setCustomServices] = useState([]); // NEW: Track custom services

  // Convert vehicle types to dropdown options
  const vehicleOptions = vehicleTypes.map(vt => ({
    value: vt.id,
    label: `${vt.icon} ${vt.name}`
  }));

  // Convert company list to dropdown options
  const companyOptions = companyList.map(company => ({
    value: company.id,
    label: company.name
  }));

  // Convert subtypes to dropdown options
  const subTypeOptions = availableSubTypes.map(subtype => ({
    value: subtype.id,
    label: subtype.name
  }));

  // Load company list from localStorage
  useEffect(() => {
    const loadCompanies = () => {
      try {
        const savedCompanies = localStorage.getItem(COMPANY_STORAGE_KEY);
        if (savedCompanies) {
          const companies = JSON.parse(savedCompanies);
          setCompanyList(companies);
        }
      } catch (error) {
        console.error('Error loading company list:', error);
      }
    };

    loadCompanies();

    const handleFocus = () => {
      loadCompanies();
    };

    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  // Refresh vehicle types when component mounts and on focus
  useEffect(() => {
    const refreshVehicleTypes = () => {
      const newTypes = getAllVehicleTypes();
      setVehicleTypes(newTypes);
    };

    refreshVehicleTypes();

    const handleFocus = () => {
      refreshVehicleTypes();
    };

    window.addEventListener('focus', handleFocus);

    return () => {
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  // Load subtypes when vehicle type changes
  useEffect(() => {
    if (vehicleType) {
      const subtypes = getSubtypesByVehicleType(vehicleType);
      setAvailableSubTypes(subtypes || []);
      setSelectedSubType("");
    } else {
      setAvailableSubTypes([]);
      setSelectedSubType("");
    }
  }, [vehicleType]);

  // FIXED: Load custom services when vehicle type or subtype changes
  useEffect(() => {
    if (!vehicleType) {
      setCustomServices([]);
      return;
    }

    const loadCustomServices = () => {
      try {
        const savedData = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY)) || {};

        // Create storage key same as in Detailing component
        const storageKey = selectedSubType ? `${vehicleType}_${selectedSubType}` : vehicleType;
        const savedServices = savedData[storageKey] || [];

        // Transform saved services to match the service format
        const transformedServices = savedServices.map(service => ({
          id: service.serviceId,
          name: service.serviceName,
          description: service.description || "",
          price: service.price || 0,
          isCustom: true, // Mark as custom service
          vehicleTypes: [vehicleType] // Add vehicle type for filtering
        }));

        setCustomServices(transformedServices);
      } catch (error) {
        console.error('Error loading custom services:', error);
        setCustomServices([]);
      }
    };

    loadCustomServices();

    // Also reload when window gets focus (in case Detailing page was updated)
    const handleFocus = () => {
      loadCustomServices();
    };

    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('focus', handleFocus);
    };
  }, [vehicleType, selectedSubType]);

  // FIXED: Improved number input handler that prevents all unwanted increment/decrement
  const handleNumberInput = (setter) => (e) => {
    const value = e.target.value;

    // Allow empty string, numbers, and decimal point
    if (value === '' || /^\d*\.?\d*$/.test(value)) {
      setter(value);
    }
  };

  // FIXED: Handle blur event to format the number properly
  const handleNumberBlur = (setter, currentValue) => (e) => {
    if (currentValue === '' || currentValue === '.') {
      setter('');
      return;
    }

    // Format to 2 decimal places if it's a valid number
    const numValue = parseFloat(currentValue);
    if (!isNaN(numValue) && numValue >= 0) {
      setter(numValue.toFixed(2));
    } else {
      setter('');
    }
  };

  // FIXED: Function to handle phone number input - enforce 10-digit Indian format
  const handlePhoneChange = (e) => {
    const value = e.target.value.replace(/[^0-9]/g, '');

    // Limit to 10 digits
    if (value.length <= 10) {
      setCustomerPhone(value);

      // Validate phone number in real-time
      if (value.length > 0 && value.length !== 10) {
        setPhoneError("Phone number must be exactly 10 digits");
      } else {
        setPhoneError("");
      }
    }
  };

  // NEW: Function to handle email input with validation
  const handleEmailChange = (e) => {
    const value = e.target.value;
    setCustomerEmail(value);

    // Validate email in real-time if not empty
    if (value && !validateEmail(value)) {
      setEmailError("Please enter a valid email address");
    } else {
      setEmailError("");
    }
  };

  // NEW: Email validation function
  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  // Function to validate phone number before form submission
  const validatePhoneNumber = () => {
    if (customerPhone && customerPhone.length !== 10) {
      setPhoneError("Phone number must be exactly 10 digits");
      return false;
    }
    setPhoneError("");
    return true;
  };

  // NEW: Function to validate email before form submission
  const validateEmailField = () => {
    if (customerEmail && !validateEmail(customerEmail)) {
      setEmailError("Please enter a valid email address");
      return false;
    }
    setEmailError("");
    return true;
  };

  // Function to retrieve the latest price from localStorage, or fallback to default pricing
  const getLatestPrice = (vTypeId, sId) => {
    try {
      const saved = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY)) || {};
      const vehiclePricing = saved[vTypeId];
      if (vehiclePricing) {
        const service = vehiclePricing.find((s) => s.serviceId === sId);
        if (service && service.price !== undefined) {
          return service.price;
        }
      }
      return getPrice(vTypeId, sId);
    } catch {
      return getPrice(vTypeId, sId);
    }
  };

  // Function to update service list selection (checkbox toggle)
  const handleServiceToggle = (serviceId) => {
    setSelectedServices((prev) =>
      prev.includes(serviceId)
        ? prev.filter((id) => id !== serviceId)
        : [...prev, serviceId]
    );
  };

  // Function to update employee list selection (checkbox toggle)
  const handleEmployeeToggle = (empId) => {
    setSelectedEmployees((prev) =>
      prev.includes(empId)
        ? prev.filter((id) => id !== empId)
        : [...prev, empId]
    );
  };

  // Get services for selected subtype
  const getSubtypeServices = () => {
    if (!selectedSubType) return [];
    const subtype = availableSubTypes.find(st => st.id === selectedSubType);
    return subtype?.services || [];
  };

  // FIXED: Get available services - COMBINE default services with custom services
  const getAvailableServices = () => {
    if (selectedSubType) {
      // For subtypes, use subtype services + custom services for this subtype
      const subtypeDefaultServices = getSubtypeServices();
      return [...subtypeDefaultServices, ...customServices];
    }

    if (!vehicleType) return [];

    // Get default services for vehicle type
    const defaultServices = [];

    Object.keys(SERVICES || {}).forEach(key => {
      const service = SERVICES[key];

      if (service && service.vehicleTypes && Array.isArray(service.vehicleTypes)) {
        if (service.vehicleTypes.includes(vehicleType)) {
          defaultServices.push({
            ...service,
            price: getLatestPrice(vehicleType, service.id)
          });
        }
      }
    });

    // COMBINE default services with custom services
    return [...defaultServices, ...customServices];
  };

  // Calculate subtotal
  const calculateSubtotal = () => {
    const availableServices = getAvailableServices();
    return selectedServices.reduce((sum, serviceId) => {
      const service = availableServices.find(s => s.id === serviceId);
      return sum + (service?.price || 0);
    }, 0);
  };

  // Calculate grand total including tips, additional charge, and discount
  const calculateGrandTotal = () => {
    const subtotal = calculateSubtotal();
    const tipsAmount = parseFloat(tips) || 0;
    const additionalChargeAmount = parseFloat(additionalCharge) || 0;
    const discountAmount = parseFloat(discount) || 0;

    return subtotal + tipsAmount + additionalChargeAmount - discountAmount;
  };

  // Function to generate invoice based on selected services, employees, etc.
  const handleGenerateInvoice = () => {
    // Validate phone number before proceeding
    if (customerPhone && !validatePhoneNumber()) {
      return;
    }

    // Validate email before proceeding
    if (customerEmail && !validateEmailField()) {
      return;
    }

    if (!customerName || !vehicleType || !selectedServices.length || !selectedEmployees.length) {
      alert("Please fill customer name, select vehicle type, at least one service, and at least one employee.");
      return;
    }

    // Fetch updated service details from localStorage
    const items = selectedServices.map((serviceId) => {
      const availableServices = getAvailableServices();
      const selectedService = availableServices.find(s => s.id === serviceId);

      return {
        vehicleTypeId: vehicleType,
        serviceId,
        quantity: 1,
        serviceName: selectedService?.name || "Unknown Service",
        description: selectedService?.description || "",
        price: selectedService?.price || 0,
        isCustom: selectedService?.isCustom || false
      };
    });

    const subtotal = calculateSubtotal();
    const tipsAmount = parseFloat(tips) || 0;
    const additionalChargeAmount = parseFloat(additionalCharge) || 0;
    const discountAmount = parseFloat(discount) || 0;

    const tipsPerEmployee = selectedEmployees.length > 0 ? tipsAmount / selectedEmployees.length : 0;

    const grandTotal = calculateGrandTotal();

    const employeesList = selectedEmployees.map((empId) => {
      const emp = EMPLOYEES[empId];
      return {
        id: empId,
        name: emp?.name || "",
        tips: tipsPerEmployee,
      };
    });

    const currentVehicleType = vehicleTypes.find(vt => vt.id === vehicleType);

    // Get selected company details if any
    const selectedCompanyDetails = selectedCompany ?
      companyList.find(company => company.id === selectedCompany) : null;

    const invoice = {
      id: Date.now().toString(),
      date: new Date().toISOString(),
      customer: {
        name: customerName,
        phone: customerPhone,
        email: customerEmail,
        company: selectedCompanyDetails ? {
          id: selectedCompanyDetails.id,
          name: selectedCompanyDetails.name,
          contactPersons: selectedCompanyDetails.contactPersons
        } : null
      },
      vehicle: {
        type: vehicleType,
        typeName: currentVehicleType?.name || vehicleType,
        subtype: selectedSubType,
        subtypeName: availableSubTypes.find(st => st.id === selectedSubType)?.name || "",
        license: vehicleLicense,
      },
      items,
      employees: employeesList,
      tips: tipsAmount,
      additionalCharge: additionalChargeAmount,
      discount: discountAmount,
      subtotal,
      total: grandTotal,
      notes,
    };

    // ✅ UPDATED: Save invoice locally and sync to Google Sheets
    try {
      const serviceInvoices = JSON.parse(localStorage.getItem(INVOICES_KEY)) || [];
      const updatedServiceInvoices = [...serviceInvoices, invoice];

      // Save to localStorage (instant, no blocking)
      try {
        localStorage.setItem(INVOICES_KEY, JSON.stringify(updatedServiceInvoices));
        console.log('✅ Invoice saved to localStorage');
      } catch (storageError) {
        // If storage full, keep only last 50 invoices
        const trimmedInvoices = updatedServiceInvoices.slice(-50);
        localStorage.setItem(INVOICES_KEY, JSON.stringify(trimmedInvoices));
        console.warn('⚠️ Storage trimmed to last 50 invoices');
      }

      // Sync to Google Sheets (background, non-blocking)
      googleSheetsService.saveInvoice(invoice).then(result => {
        if (result.success) {
          console.log('✅ Invoice synced to Google Sheets');
        } else {
          console.warn('⚠️ Invoice saved locally but not synced to cloud:', result.error);
        }
      }).catch(err => {
        console.error('❌ Google Sheets sync error (invoice still saved locally):', err);
      });

    } catch (error) {
      console.error('Error saving invoice:', error);
      alert("❌ Error saving invoice. Please try again.");
      return; // Don't return early - still call onInvoiceGenerated
    }

    // Call the callback to redirect to current invoice
    onInvoiceGenerated(invoice);
  };

  // FIXED: Get available services for rendering
  const availableServices = getAvailableServices();

  // NEW: Check if form has validation errors
  const hasValidationErrors = () => {
    return phoneError || emailError;
  };

  return (
    <div className="billing-form">
      <h2>🛠️ Create New Service Invoice</h2>

      {/* Customer Info */}
      <div className="form-section">
        <h3>Customer Information</h3>
        <div className="form-grid">
          <div className="form-group">
            <label>Customer Name *</label>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Enter customer name"
              required
            />
          </div>
          <div className="form-group">
            <label>Phone Number</label>
            <input
              type="tel"
              value={customerPhone}
              onChange={handlePhoneChange}
              onBlur={validatePhoneNumber}
              placeholder="Enter 10-digit phone number"
              pattern="[0-9]{10}"
              inputMode="numeric"
              maxLength="10"
              className={phoneError ? "error" : ""}
            />
            {phoneError && (
              <div className="error-message">
                {phoneError}
              </div>
            )}
            {!phoneError && customerPhone.length === 10 && (
              <div className="success-message">
                ✓ Valid phone number
              </div>
            )}
            <small style={{ color: '#666', marginTop: '5px', display: 'block' }}>
              Enter 10-digit Indian phone number (optional)
            </small>
          </div>
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              value={customerEmail}
              onChange={handleEmailChange}
              onBlur={validateEmailField}
              placeholder="Enter email address"
              className={emailError ? "error" : ""}
            />
            {emailError && (
              <div className="error-message">
                {emailError}
              </div>
            )}
            {!emailError && customerEmail && validateEmail(customerEmail) && (
              <div className="success-message">
                ✓ Valid email address
              </div>
            )}
            <small style={{ color: '#666', marginTop: '5px', display: 'block' }}>
              Enter email address (optional)
            </small>
          </div>
          {/* Company Name Dropdown */}
          <div className="form-group">
            <label>Company Name (Optional)</label>
            <CustomDropdown
              options={companyOptions}
              value={selectedCompany}
              onChange={setSelectedCompany}
              placeholder="Select Company (Optional)"
            />
            <small style={{ color: '#666', marginTop: '5px', display: 'block' }}>
              {companyList.length} companies available
            </small>
          </div>
        </div>
      </div>

      {/* Vehicle Info */}
      <div className="form-section">
        <h3>Vehicle Information</h3>
        <div className="form-grid">
          <div className="form-group">
            <label>Vehicle Type *</label>
            <CustomDropdown
              options={vehicleOptions}
              value={vehicleType}
              onChange={setVehicleType}
              placeholder="Select vehicle type"
            />
            <small style={{ color: '#666', marginTop: '5px', display: 'block' }}>
              {vehicleTypes.length} vehicle types loaded
            </small>
          </div>

          {/* Sub Type Selection */}
          {availableSubTypes.length > 0 && (
            <div className="form-group">
              <label>Vehicle Sub Type</label>
              <CustomDropdown
                options={subTypeOptions}
                value={selectedSubType}
                onChange={setSelectedSubType}
                placeholder="Select sub type (Optional)"
              />
              {selectedSubType && (
                <small style={{ color: '#667eea', marginTop: '5px', display: 'block' }}>
                  Showing services for {availableSubTypes.find(st => st.id === selectedSubType)?.name}
                </small>
              )}
            </div>
          )}

          <div className="form-group">
            <label>License Plate</label>
            <input
              type="text"
              value={vehicleLicense}
              onChange={(e) => setVehicleLicense(e.target.value)}
              placeholder="Enter license plate"
            />
          </div>
        </div>
      </div>

      {/* Services */}
      <div className="form-section">
        <h3>Services</h3>
        {vehicleType ? (
          <div className="services-grid">
            {availableServices.length > 0 ? (
              availableServices.map((service) => {
                const isSelected = selectedServices.includes(service.id);

                return (
                  <div
                    key={service.id}
                    className={`service-card ${isSelected ? "selected" : ""}`}
                    onClick={() => handleServiceToggle(service.id)}
                  >
                    <div className="service-header">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(e) => {
                          e.stopPropagation();
                          handleServiceToggle(service.id);
                        }}
                      />
                      <span className="service-name">
                        {service.name}
                        {service.isCustom && (
                          <span style={{ color: '#667eea', fontSize: '0.8em', marginLeft: '5px' }}>(Custom)</span>
                        )}
                        {selectedSubType && !service.isCustom && (
                          <span style={{ color: '#28a745', fontSize: '0.8em', marginLeft: '5px' }}>(Subtype)</span>
                        )}
                      </span>
                      <span className="service-price">₹{service.price}</span>
                    </div>
                    <p className="service-description">{service.description}</p>
                  </div>
                );
              })
            ) : (
              <div className="info-message">
                <p>No services available for this vehicle type.</p>
                <p>Go to <strong>Detailing → Manage Vehicle Services</strong> to add custom services.</p>
              </div>
            )}
          </div>
        ) : (
          <p className="info-message">Please select a vehicle type to see available services</p>
        )}

        {/* Show custom services count */}
        {vehicleType && customServices.length > 0 && (
          <div style={{ marginTop: '15px', padding: '10px', background: '#e7f3ff', borderRadius: '6px', borderLeft: '4px solid #667eea' }}>
            <small style={{ color: '#667eea', fontWeight: '600' }}>
              💡 {customServices.length} custom service(s) loaded from Detailing module
            </small>
          </div>
        )}
      </div>

      {/* Employee Selection */}
      <div className="form-section">
        <h3>Employee Information</h3>
        <div className="form-group">
          <label>Select Employees * (Tips will be split equally)</label>
          <div className="employees-grid">
            {(employees && employees.length > 0 ? employees : getAllEmployees()).map((emp) => {
              const isSelected = selectedEmployees.includes(emp.id);

              return (
                <div
                  key={emp.id}
                  className={`employee-card ${isSelected ? "selected" : ""}`}
                  onClick={(e) => {
                    // FIXED: Prevent event bubbling when clicking directly on checkbox
                    if (e.target.type !== 'checkbox') {
                      handleEmployeeToggle(emp.id);
                    }
                  }}
                >
                  <div className="employee-profile-section">
                    <EmployeeImage
                      basePath={emp.profilePic || `/employees/${emp.id}`}
                      alt={emp.name}
                      className="employee-profile-pic"
                      placeholderClassName="employee-profile-placeholder"
                      placeholderText={emp.name.charAt(0)}
                    />
                    <div className="employee-info">
                      <span className="employee-name">{emp.name}</span>
                      <span className="employee-code">{emp.code}</span>
                    </div>
                  </div>
                  <div className="employee-checkbox">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={(e) => {
                        // FIXED: Stop propagation and handle checkbox change
                        e.stopPropagation();
                        handleEmployeeToggle(emp.id);
                      }}
                      onClick={(e) => {
                        // FIXED: Stop click event from bubbling to parent div
                        e.stopPropagation();
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="form-group" style={{ marginTop: "20px" }}>
          <label>Total Tips (₹)</label>
          <input
            type="text"
            value={tips}
            onChange={handleNumberInput(setTips)}
            onBlur={handleNumberBlur(setTips, tips)}
            placeholder="Enter total tips amount"
            inputMode="decimal"
            className="no-spinner money-input"
          />
        </div>
      </div>

      {/* Additional Notes and Charge */}
      <div className="form-section">
        <h3>Additional Information</h3>
        <div className="form-grid">
          <div className="form-group">
            <label>Additional Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add any special instructions or notes..."
              rows="3"
            />
          </div>
          <div className="form-group">
            <label>Additional Charge (₹)</label>
            <input
              type="text"
              value={additionalCharge}
              onChange={handleNumberInput(setAdditionalCharge)}
              onBlur={handleNumberBlur(setAdditionalCharge, additionalCharge)}
              placeholder="Enter additional charge amount"
              inputMode="decimal"
              className="no-spinner money-input"
            />
          </div>
          <div className="form-group">
            <label>Discount (₹)</label>
            <input
              type="text"
              value={discount}
              onChange={handleNumberInput(setDiscount)}
              onBlur={handleNumberBlur(setDiscount, discount)}
              placeholder="Enter discount amount"
              inputMode="decimal"
              className="no-spinner money-input"
            />
          </div>
        </div>
      </div>

      {/* Price Summary */}
      {selectedServices.length > 0 && vehicleType && (
        <div className="price-summary">
          <div className="summary-row">
            <span>Subtotal:</span>
            <span>₹{calculateSubtotal().toFixed(2)}</span>
          </div>
          {tips && parseFloat(tips) > 0 && (
            <div className="summary-row">
              <span>Tips:</span>
              <span>₹{parseFloat(tips).toFixed(2)}</span>
            </div>
          )}
          {additionalCharge && parseFloat(additionalCharge) > 0 && (
            <div className="summary-row">
              <span>Additional Charge:</span>
              <span>₹{parseFloat(additionalCharge).toFixed(2)}</span>
            </div>
          )}
          {discount && parseFloat(discount) > 0 && (
            <div className="summary-row discount">
              <span>Discount:</span>
              <span style={{ color: '#dc3545' }}>-₹{parseFloat(discount).toFixed(2)}</span>
            </div>
          )}
          <div className="summary-row total">
            <span>Total:</span>
            <span>₹{calculateGrandTotal().toFixed(2)}</span>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="billing-action-buttons">
        <button
          className="generate-invoice-btn"
          onClick={handleGenerateInvoice}
          disabled={!customerName || !vehicleType || selectedServices.length === 0 || selectedEmployees.length === 0 || hasValidationErrors()}
        >
          Generate Invoice
        </button>
      </div>
    </div>
  );
}

export default BillingForm;