import React, { forwardRef, useImperativeHandle, useState, useEffect } from "react";
import { getAllVehicleTypes, getSubtypesByVehicleType } from "../config/vehicleTypes";
import { SERVICES } from "../config/services";
import { EMPLOYEES, getAllEmployees } from "../config/employees";
import { getPrice } from "../config/pricing";
import EmployeeImage from "./EmployeeImage";
import CustomDropdown from "./CustomDropdown";
import "./BillingForm.css";
import { getAllImagePaths } from '../utils/imageLoader';
import googleSheetsService from "../services/googleSheetsService"; // ✅ IMPORT ADDED
import SignaturePad from "./SignaturePad"; // ✅ IMPORT ADDED

const LOCAL_STORAGE_KEY = "maanWaterServicePricing";
const COMPANY_STORAGE_KEY = "maanWaterCompanyDetails";
const INVOICES_KEY = "maanWaterServiceInvoices"; // Add this constant
const DRAFT_KEY = "maanWaterBillingDraft";

const BillingForm = forwardRef(function BillingForm({ employees, onInvoiceGenerated, onNavigate }, ref) {
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [savedClients, setSavedClients] = useState([]);
  const [selectedClientId, setSelectedClientId] = useState("");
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
  const [signature, setSignature] = useState(null); // NEW: Signature state
  const [showSignaturePad, setShowSignaturePad] = useState(false); // NEW: Signature pad toggle
  const [isLoaded, setIsLoaded] = useState(false);
  const [isSavingInvoice, setIsSavingInvoice] = useState(false);

  // Load draft from localStorage
  useEffect(() => {
    const savedDraft = localStorage.getItem(DRAFT_KEY);
    if (savedDraft) {
      try {
        const draft = JSON.parse(savedDraft);
        setCustomerName(draft.customerName || "");
        setCustomerPhone(draft.customerPhone || "");
        setCustomerEmail(draft.customerEmail || "");
        setSelectedClientId(draft.selectedClientId || "");
        setVehicleType(draft.vehicleType || "");
        setSelectedSubType(draft.selectedSubType || "");
        setVehicleLicense(draft.vehicleLicense || "");
        setSelectedServices(draft.selectedServices || []);
        setSelectedEmployees(draft.selectedEmployees || []);
        setTips(draft.tips || "");
        setNotes(draft.notes || "");
        setAdditionalCharge(draft.additionalCharge || "");
        setDiscount(draft.discount || "");
        setSelectedCompany(draft.selectedCompany || "");
      } catch (err) {
        console.error("Error loading draft:", err);
      }
    }
    setIsLoaded(true);
  }, []);

  // Save draft to localStorage
  useEffect(() => {
    if (!isLoaded) return;

    const draft = {
      customerName,
      customerPhone,
      customerEmail,
      selectedClientId,
      vehicleType,
      selectedSubType,
      vehicleLicense,
      selectedServices,
      selectedEmployees,
      tips,
      notes,
      additionalCharge,
      discount,
      selectedCompany
    };
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  }, [customerName, customerPhone, customerEmail, selectedClientId, vehicleType, selectedSubType, vehicleLicense, selectedServices, selectedEmployees, tips, notes, additionalCharge, discount, selectedCompany, isLoaded]);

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

  const clientOptions = savedClients.map(client => ({
    value: client.id,
    label: client.companyName ? `${client.name} · ${client.companyName}` : client.name
  }));

  // Convert subtypes to dropdown options
  const subTypeOptions = availableSubTypes.map(subtype => ({
    value: subtype.id,
    label: subtype.name
  }));

  // Load company list from localStorage
  useEffect(() => {
    const loadCompanies = async () => {
      try {
        const savedCompanies = localStorage.getItem(COMPANY_STORAGE_KEY);
        const localCompanies = savedCompanies ? JSON.parse(savedCompanies) : [];
        setCompanyList(Array.isArray(localCompanies) ? localCompanies : []);
        const cloudCompanies = await googleSheetsService.getCompanyDetails();
        const companies = cloudCompanies.length ? cloudCompanies : localCompanies;
        setCompanyList(Array.isArray(companies) ? companies : []);
        localStorage.setItem(COMPANY_STORAGE_KEY, JSON.stringify(companies));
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

  useEffect(() => {
    const loadClients = () => {
      try {
        const clients = JSON.parse(localStorage.getItem('maanWaterServiceClients') || '[]');
        setSavedClients(Array.isArray(clients) ? clients : []);
      } catch (error) {
        console.error('Error loading saved clients:', error);
        setSavedClients([]);
      }
    };

    loadClients();
    window.addEventListener('focus', loadClients);
    window.addEventListener('maanClientsUpdated', loadClients);
    return () => {
      window.removeEventListener('focus', loadClients);
      window.removeEventListener('maanClientsUpdated', loadClients);
    };
  }, []);

  const handleSavedClientChange = (clientId) => {
    setSelectedClientId(clientId);
    const client = savedClients.find(item => item.id === clientId);
    if (!client) return;
    setCustomerName(client.name || '');
    setCustomerPhone(client.phone || '');
    setCustomerEmail(client.email || '');
    const company = companyList.find(item =>
      item.id === client.companyId ||
      item.name.toLocaleLowerCase() === (client.companyName || '').toLocaleLowerCase()
    );
    setSelectedCompany(company?.id || '');
  };

  // Refresh vehicle types when component mounts and on focus
  useEffect(() => {
    const refreshVehicleTypes = () => {
      const newTypes = getAllVehicleTypes();
      setVehicleTypes(newTypes);
      if (vehicleType) {
        setAvailableSubTypes(getSubtypesByVehicleType(vehicleType) || []);
      }
    };

    refreshVehicleTypes();

    const handleFocus = () => {
      refreshVehicleTypes();
    };

    window.addEventListener('focus', handleFocus);
    window.addEventListener('maanVehicleSettingsUpdated', handleFocus);

    return () => {
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('maanVehicleSettingsUpdated', handleFocus);
    };
  }, [vehicleType]);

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
    window.addEventListener('maanPricingUpdated', handleFocus);
    return () => {
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('maanPricingUpdated', handleFocus);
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
      const storageKey = selectedSubType ? `${vTypeId}_${selectedSubType}` : vTypeId;
      const vehiclePricing = saved[storageKey];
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
      const savedPricing = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY) || '{}');
      const subtypePricing = savedPricing[`${vehicleType}_${selectedSubType}`] || [];
      const subtypeDefaultServices = getSubtypeServices().map(service => {
        const savedService = subtypePricing.find(item => item.serviceId === service.id);
        return savedService ? { ...service, price: Number(savedService.price) } : service;
      });
      const subtypeServiceIds = new Set(subtypeDefaultServices.map(service => service.id));
      return [
        ...subtypeDefaultServices,
        ...customServices.filter(service => !subtypeServiceIds.has(service.id))
      ];
    }

    if (!vehicleType) return [];

    // Get default services for vehicle type
    const defaultServices = Object.values(SERVICES).map(service => ({
      ...service,
      price: getLatestPrice(vehicleType, service.id),
      vehicleTypes: [vehicleType]
    }));
    const defaultServiceIds = new Set(defaultServices.map(service => service.id));

    // COMBINE default services with custom services
    return [
      ...defaultServices,
      ...customServices.filter(service => !defaultServiceIds.has(service.id))
    ];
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
  const handleGenerateInvoice = async () => {
    // Validate phone number before proceeding
    if (customerPhone && !validatePhoneNumber()) {
      return false;
    }

    // Validate email before proceeding
    if (customerEmail && !validateEmailField()) {
      return false;
    }

    if (!customerName || !vehicleType || !selectedServices.length || !selectedEmployees.length) {
      alert("Please fill customer name, select vehicle type, at least one service, and at least one employee.");
      return false;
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

    const employeeRecords = employees && employees.length > 0 ? employees : getAllEmployees();
    const employeesList = selectedEmployees.map((empId) => {
      const emp = employeeRecords.find(employee => employee.id === empId) || EMPLOYEES[empId];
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
    const selectedClient = savedClients.find(client => client.id === selectedClientId);
    const invoiceCompany = selectedCompanyDetails
      ? {
        id: selectedCompanyDetails.id,
        name: selectedCompanyDetails.name,
        contactPersons: selectedCompanyDetails.contactPersons
      }
      : selectedClient?.companyName ? { name: selectedClient.companyName } : null;

    const invoice = {
      id: Date.now().toString(),
      date: new Date().toISOString(),
      customer: {
        id: selectedClient?.id || null,
        name: customerName,
        phone: customerPhone,
        email: customerEmail,
        address: selectedClient?.address || '',
        company: invoiceCompany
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
      signature, // ✅ ADDED: Include signature in invoice
    };

    setIsSavingInvoice(true);
    try {
      await googleSheetsService.saveInvoice(invoice);

      if (invoice.customer?.company?.name) {
        const heldInvoice = {
          ...invoice,
          status: 'held',
          heldDate: new Date().toISOString()
        };
        const heldInvoices = JSON.parse(localStorage.getItem('heldInvoices') || '[]');
        const updatedHeldInvoices = [
          heldInvoice,
          ...heldInvoices.filter(item => item.id !== heldInvoice.id)
        ];
        await googleSheetsService.saveHeldInvoices(updatedHeldInvoices);
      }

      localStorage.removeItem(DRAFT_KEY);
      onInvoiceGenerated(invoice);
      return true;
    } catch (error) {
      console.error('Invoice save error:', error);
      alert(error.message || 'Invoice could not be saved. Please try again.');
      return false;
    } finally {
      setIsSavingInvoice(false);
    }
  };

  const normalizeAssistantText = (value) => value.trim().toLocaleLowerCase();

  const findAssistantOption = (options, query, labelFor) => {
    const normalizedQuery = normalizeAssistantText(query);
    const exact = options.find(option => normalizeAssistantText(labelFor(option)) === normalizedQuery);
    if (exact) return exact;
    const matches = options.filter(option =>
      normalizeAssistantText(labelFor(option)).includes(normalizedQuery) ||
      normalizedQuery.includes(normalizeAssistantText(labelFor(option)))
    );
    return matches.length === 1 ? matches[0] : null;
  };

  useImperativeHandle(ref, () => ({
    getAssistantOptions: () => ({
      vehicles: vehicleTypes.map(vehicle => ({ id: vehicle.id, name: vehicle.name })),
      services: getAvailableServices().map(service => ({ id: service.id, name: service.name })),
      employees: (employees && employees.length > 0 ? employees : getAllEmployees())
        .map(employee => ({ id: employee.id, name: employee.name }))
    }),
    setAssistantField: (field, value) => {
      if (field === 'customerName') {
        setCustomerName(value);
        return { success: true, value };
      }
      if (field === 'phone') {
        const spokenDigits = {
          zero: '0', oh: '0', one: '1', two: '2', three: '3', four: '4',
          five: '5', six: '6', seven: '7', eight: '8', nine: '9'
        };
        const literalDigits = value.replace(/\D/g, '');
        const wordDigits = value.toLocaleLowerCase().split(/[^a-z]+/).filter(Boolean)
          .filter(word => spokenDigits[word]).map(word => spokenDigits[word]).join('');
        const digits = literalDigits || wordDigits;
        if (digits && digits.length !== 10) return { success: false, error: 'Phone numbers must have 10 digits, or say skip.' };
        setCustomerPhone(digits);
        return { success: true, value: digits };
      }
      if (field === 'vehicle') {
        const option = findAssistantOption(vehicleTypes, value, item => item.name);
        if (!option) return { success: false, error: 'I could not match that vehicle type. Please say one of the listed types.' };
        setVehicleType(option.id);
        return { success: true, value: option.name };
      }
      if (field === 'license') {
        setVehicleLicense(value);
        return { success: true, value };
      }
      if (field === 'service') {
        const options = getAvailableServices();
        const option = findAssistantOption(options, value, item => item.name);
        if (!option) return { success: false, error: 'I could not match that service. Please say its name again.' };
        setSelectedServices(current => current.includes(option.id) ? current : [...current, option.id]);
        return { success: true, value: option.name };
      }
      if (field === 'employee') {
        const options = employees && employees.length > 0 ? employees : getAllEmployees();
        const option = findAssistantOption(options, value, item => item.name);
        if (!option) return { success: false, error: 'I could not match that employee. Please say their name again.' };
        setSelectedEmployees(current => current.includes(option.id) ? current : [...current, option.id]);
        return { success: true, value: option.name };
      }
      if (['tips', 'additionalCharge', 'discount'].includes(field)) {
        const numericValue = value.replace(/[^\d.]/g, '');
        const amount = Number(numericValue);
        if (!numericValue || !Number.isFinite(amount) || amount < 0) return { success: false, error: 'Please say a numeric amount, or say skip.' };
        const formatted = String(amount);
        if (field === 'tips') setTips(formatted);
        if (field === 'additionalCharge') setAdditionalCharge(formatted);
        if (field === 'discount') setDiscount(formatted);
        return { success: true, value: formatted };
      }
      return { success: false, error: 'That field cannot be filled by voice.' };
    },
    beginAssistantBill: () => Boolean(
      customerName || customerPhone || customerEmail || vehicleType || vehicleLicense ||
      selectedServices.length || selectedEmployees.length || tips || notes ||
      additionalCharge || discount || selectedCompany || signature
    ),
    clearAssistantDraft: () => {
      setCustomerName('');
      setCustomerPhone('');
      setCustomerEmail('');
      setSelectedClientId('');
      setVehicleType('');
      setSelectedSubType('');
      setVehicleLicense('');
      setSelectedServices([]);
      setSelectedEmployees([]);
      setTips('');
      setNotes('');
      setAdditionalCharge('');
      setDiscount('');
      setSelectedCompany('');
      setSignature(null);
    },
    generateAssistantInvoice: handleGenerateInvoice
  }));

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
            <label>Saved Client (Optional)</label>
            <CustomDropdown
              options={clientOptions}
              value={selectedClientId}
              onChange={handleSavedClientChange}
              placeholder="Select client to fill contact details"
            />
          </div>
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
            <small style={{ marginTop: '5px', display: 'block' }}>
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
            <small style={{ marginTop: '5px', display: 'block' }}>
              Enter email address (optional)
            </small>
          </div>
          <div className="form-group">
            <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              Company Name (Optional)
              <button
                type="button"
                className="text-btn"
                onClick={() => {
                  localStorage.setItem('detailingActiveTab', 'companies');
                  onNavigate('detailing');
                }}
                style={{ fontSize: '0.8rem', color: '#667eea', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
              >
                + Add Company
              </button>
            </label>
            <CustomDropdown
              options={companyOptions}
              value={selectedCompany}
              onChange={setSelectedCompany}
              placeholder="Select Company (Optional)"
            />
            <small style={{ marginTop: '5px', display: 'block' }}>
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
            <small style={{ marginTop: '5px', display: 'block' }}>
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
                <small style={{ marginTop: '5px', display: 'block' }}>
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
                <button
                  type="button"
                  className="add-service-shortcut-btn"
                  onClick={() => {
                    localStorage.setItem('detailingActiveTab', 'manage');
                    // Pre-fill detailing state for return
                    const detailingState = {
                      activeTab: "manage",
                      vehicleTypeId: vehicleType,
                      selectedSubType: selectedSubType
                    };
                    localStorage.setItem('detailingPageState', JSON.stringify(detailingState));
                    onNavigate('detailing');
                  }}
                  style={{
                    marginTop: '10px',
                    padding: '10px 20px',
                    background: 'rgba(102, 126, 234, 0.2)',
                    border: '1px solid #667eea',
                    color: 'white',
                    borderRadius: '6px',
                    cursor: 'pointer'
                  }}
                >
                  ➕ Add Services for this Vehicle
                </button>
                <p style={{ marginTop: '10px', fontSize: '0.8rem', opacity: 0.8 }}>
                  Go to <strong>Detailing → Manage Vehicle Services</strong> to add custom services.
                </p>
              </div>
            )}
          </div>
        ) : (
          <p className="info-message">Please select a vehicle type to see available services</p>
        )}

        {/* Show custom services count */}
        {vehicleType && customServices.length > 0 && (
          <div style={{ marginTop: '15px', padding: '10px', background: '#1e60a28d', borderRadius: '6px', borderLeft: '4px solid #667eea' }}>
            <small style={{ fontWeight: '600' }}>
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

      {/* Signature Section */}
      <div className="form-section signature-section-container" style={{ marginTop: '20px', padding: '20px' }}>
        <h3>Customer Signature</h3>

        {!showSignaturePad && !signature && (
          <button
            className="add-signature-btn"
            onClick={() => setShowSignaturePad(true)}
            style={{
              background: 'rgba(255, 255, 255, 0.1)',
              border: '2px dashed rgba(255, 255, 255, 0.3)',
              borderRadius: '8px',
              padding: '15px',
              width: '100%',
              color: 'white',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px',
              fontSize: '1rem',
              transition: 'all 0.3s ease'
            }}
          >
            <span>✍️</span> Add Customer Signature
          </button>
        )}

        {showSignaturePad && (
          <SignaturePad
            onSave={(sigData) => {
              setSignature(sigData);
              setShowSignaturePad(false);
            }}
            onCancel={() => setShowSignaturePad(false)}
          />
        )}

        {signature && (
          <div className="signature-preview-container" style={{ textAlign: 'center' }}>
            <div style={{
              background: 'white',
              padding: '10px',
              borderRadius: '8px',
              display: 'inline-block',
              marginBottom: '15px'
            }}>
              <img src={signature} alt="Customer Signature" style={{ maxHeight: '80px', maxWidth: '100%' }} />
            </div>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
              <button
                onClick={() => setSignature(null)}
                style={{
                  background: 'rgba(255, 107, 107, 0.2)',
                  border: '1px solid #ff6b6b',
                  color: '#ff6b6b',
                  padding: '8px 16px',
                  borderRadius: '6px',
                  cursor: 'pointer'
                }}
              >
                Remove
              </button>
              <button
                onClick={() => {
                  setSignature(null);
                  setShowSignaturePad(true);
                }}
                style={{
                  background: 'rgba(102, 126, 234, 0.2)',
                  border: '1px solid #667eea',
                  color: '#667eea',
                  padding: '8px 16px',
                  borderRadius: '6px',
                  cursor: 'pointer'
                }}
              >
                Change
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="billing-action-buttons">
        <button
          className="generate-invoice-btn"
          onClick={() => handleGenerateInvoice()}
          disabled={isSavingInvoice || !customerName || !vehicleType || selectedServices.length === 0 || selectedEmployees.length === 0 || hasValidationErrors()}
        >
          {isSavingInvoice ? 'Saving Invoice...' : 'Generate Invoice'}
        </button>
      </div>
    </div>
  );
});

export default BillingForm;