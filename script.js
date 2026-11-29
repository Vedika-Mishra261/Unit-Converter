"use strict";

// Each unit is stored as its value in a shared base unit:
// length uses meters, weight uses kilograms.
const UNIT_FACTORS = {
  length: {
    m: 1,
    km: 1000,
    cm: 0.01,
    mm: 0.001,
    ft: 0.3048,
    in: 0.0254,
    mi: 1609.344,
  },
  weight: {
    kg: 1,
    g: 0.001,
    mg: 0.000001,
    lb: 0.45359237,
    oz: 0.028349523125,
  },
};

const UNIT_LABELS = {
  length: {
    m: "m",
    km: "km",
    cm: "cm",
    mm: "mm",
    ft: "ft",
    in: "in",
    mi: "mi",
  },
  weight: {
    kg: "kg",
    g: "g",
    mg: "mg",
    lb: "lb",
    oz: "oz",
  },
};

const DEFAULT_UNITS = {
  length: { from: "m", to: "ft" },
  weight: { from: "kg", to: "lb" },
};

// Accepts whole numbers and decimals, with an optional leading + or -.
function isValidNumber(text) {
  return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text.trim());
}

function hasOwn(object, key) {
  return Object.prototype.hasOwnProperty.call(object, key);
}

// Conditional lookup keeps unknown categories and units from breaking the app.
function getUnitFactor(category, unit) {
  const factors = UNIT_FACTORS[category];

  if (factors && hasOwn(factors, unit)) {
    return factors[unit];
  }

  return NaN;
}

function getUnitLabel(category, unit) {
  const labels = UNIT_LABELS[category];

  if (labels && hasOwn(labels, unit)) {
    return labels[unit];
  }

  return unit;
}

// Convert through the base unit: value -> base -> target.
function convertWithFactors(value, fromUnit, toUnit, factors) {
  if (!hasOwn(factors, fromUnit) || !hasOwn(factors, toUnit)) {
    return NaN;
  }

  return (value * factors[fromUnit]) / factors[toUnit];
}

function convertLength(value, fromUnit, toUnit) {
  return convertWithFactors(value, fromUnit, toUnit, UNIT_FACTORS.length);
}

function convertWeight(value, fromUnit, toUnit) {
  return convertWithFactors(value, fromUnit, toUnit, UNIT_FACTORS.weight);
}

function convertCategoryValue(value, category, fromUnit, toUnit) {
  if (category === "length") {
    return convertLength(value, fromUnit, toUnit);
  }

  if (category === "weight") {
    return convertWeight(value, fromUnit, toUnit);
  }

  return NaN;
}

function trimTrailingZeros(text) {
  if (text.includes(".")) {
    return text.replace(/\.?0+$/, "");
  }

  return text;
}

// Use significant digits, then strip unused zeros for a clean answer.
function formatResult(number) {
  if (!Number.isFinite(number)) {
    return "—";
  }

  if (number === 0) {
    return "0";
  }

  const absolute = Math.abs(number);

  if (absolute >= 1e21) {
    return trimTrailingZeros(number.toExponential(8));
  }

  const rounded = Number(number.toPrecision(8));
  const roundedAbsolute = Math.abs(rounded);

  if (roundedAbsolute < 0.000001) {
    const decimals = Math.min(15, Math.max(6, Math.ceil(-Math.log10(roundedAbsolute)) + 8));
    return trimTrailingZeros(rounded.toFixed(decimals));
  }

  return trimTrailingZeros(rounded.toString());
}

function setError(refs, message) {
  refs.error.textContent = message;
}

function showUnavailableResult(refs) {
  refs.result.textContent = "—";
}

function updateResult(category, refs) {
  const rawValue = refs.input.value.trim();
  setError(refs, "");

  if (rawValue === "") {
    showUnavailableResult(refs);
    return;
  }

  if (!isValidNumber(rawValue)) {
    setError(refs, "Please enter a valid number, such as 12 or 3.5.");
    showUnavailableResult(refs);
    return;
  }

  const value = Number(rawValue);

  if (!Number.isFinite(value)) {
    setError(refs, "That number is too large. Please try a smaller value.");
    showUnavailableResult(refs);
    return;
  }

  const convertedValue = convertCategoryValue(value, category, refs.from.value, refs.to.value);

  if (!Number.isFinite(convertedValue)) {
    setError(refs, "Please choose a valid unit.");
    showUnavailableResult(refs);
    return;
  }

  refs.result.textContent = `${formatResult(convertedValue)} ${getUnitLabel(category, refs.to.value)}`;
}

function swapUnits(category, refs) {
  const previousFrom = refs.from.value;
  refs.from.value = refs.to.value;
  refs.to.value = previousFrom;
  updateResult(category, refs);
}

function resetAll(elements) {
  Object.keys(elements).forEach((category) => {
    const refs = elements[category];
    refs.input.value = "";
    refs.from.value = DEFAULT_UNITS[category].from;
    refs.to.value = DEFAULT_UNITS[category].to;
    refs.error.textContent = "";
    showUnavailableResult(refs);
  });
}

function setupApp() {
  const elements = {
    length: {
      input: document.getElementById("length-value"),
      from: document.getElementById("length-from"),
      to: document.getElementById("length-to"),
      result: document.getElementById("length-result"),
      error: document.getElementById("length-error"),
      swap: document.querySelector('[data-swap="length"]'),
    },
    weight: {
      input: document.getElementById("weight-value"),
      from: document.getElementById("weight-from"),
      to: document.getElementById("weight-to"),
      result: document.getElementById("weight-result"),
      error: document.getElementById("weight-error"),
      swap: document.querySelector('[data-swap="weight"]'),
    },
  };

  Object.keys(elements).forEach((category) => {
    const refs = elements[category];

    refs.input.addEventListener("input", () => updateResult(category, refs));
    refs.from.addEventListener("change", () => updateResult(category, refs));
    refs.to.addEventListener("change", () => updateResult(category, refs));
    refs.swap.addEventListener("click", () => swapUnits(category, refs));
  });

  document.getElementById("reset-all").addEventListener("click", () => resetAll(elements));

  Object.keys(elements).forEach((category) => updateResult(category, elements[category]));
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", setupApp);
}
