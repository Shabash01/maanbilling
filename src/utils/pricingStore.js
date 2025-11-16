// src/utils/pricingStore.js
const LS_KEY = "maanWaterServicePricing";

/**
 * LS shape example:
 * {
 *   "car": [{ name: "Exterior Wash", price: 300 }, ...],
 *   "suv": [...],
 *   ...
 * }
 */

export const getAllPricing = () => {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

export const getPricingForVehicle = (vehicleType) => {
  const all = getAllPricing();
  const list = all?.[vehicleType];
  return Array.isArray(list) ? list : [];
};

export const savePricingForVehicle = (vehicleType, list) => {
  const all = getAllPricing();
  all[vehicleType] = list;
  localStorage.setItem(LS_KEY, JSON.stringify(all));
  // notify same-tab listeners (Billing) for instant refresh
  window.dispatchEvent(new CustomEvent("pricing-updated", { detail: { vehicleType } }));
};

// Merge defaults (from config/pricing.js) with saved overrides (from LS).
// Match by service name (case-insensitive). Saved price wins; saved extra rows are kept.
export const mergeWithDefaults = (vehicleType, defaultList) => {
  const def = Array.isArray(defaultList) ? defaultList : [];
  const saved = getPricingForVehicle(vehicleType);
  const key = (n) => (n || "").trim().toLowerCase();

  const savedMap = new Map(saved.map(s => [key(s.name), s]));
  const merged = def.map(d => {
    const dName = typeof d.name === "string" ? d.name : String(d.name ?? "");
    const dPrice = Number(d.price) || 0;
    const hit = savedMap.get(key(dName));
    if (hit) return { name: dName, price: Number(hit.price) || 0 };
    return { name: dName, price: dPrice };
  });

  // include custom services not in defaults
  saved.forEach(s => {
    if (!merged.find(m => key(m.name) === key(s.name))) {
      merged.push({ name: s.name, price: Number(s.price) || 0 });
    }
  });

  return merged;
};
