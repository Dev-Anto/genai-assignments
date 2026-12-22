import { UNIT_CATEGORIES } from "./units-data.js";

function findUnit(category, unitId) {
  return category.units.find((unit) => unit.id === unitId);
}

function toKelvin(value, unit) {
  if (unit === "c") {
    return value + 273.15;
  }
  if (unit === "f") {
    return (value - 32) * 5 / 9 + 273.15;
  }
  return value;
}

function fromKelvin(value, unit) {
  if (unit === "c") {
    return value - 273.15;
  }
  if (unit === "f") {
    return (value - 273.15) * 9 / 5 + 32;
  }
  return value;
}

export function convertUnit(value, categoryId, fromId, toId) {
  if (!Number.isFinite(value)) {
    throw new Error("Enter a valid number to convert.");
  }
  const category = UNIT_CATEGORIES[categoryId];
  if (!category) {
    throw new Error("Choose a supported unit category.");
  }
  const source = findUnit(category, fromId);
  const target = findUnit(category, toId);
  if (!source || !target) {
    throw new Error("Choose valid units for this category.");
  }

  let converted;
  if (categoryId === "temperature") {
    const kelvin = toKelvin(value, fromId);
    if (kelvin < 0) {
      throw new Error("Temperature cannot be below absolute zero.");
    }
    converted = fromKelvin(kelvin, toId);
  } else {
    converted = value * source.factor / target.factor;
  }
  if (!Number.isFinite(converted)) {
    throw new Error("The converted value is outside the supported numeric range.");
  }
  return converted;
}

export function formatUnitValue(value, precision) {
  return new Intl.NumberFormat(undefined, {
    minimumFractionDigits: precision,
    maximumFractionDigits: precision,
    useGrouping: true
  }).format(value);
}

export function getConversionDetails(value, categoryId, fromId, toId, precision) {
  const category = UNIT_CATEGORIES[categoryId];
  const source = findUnit(category, fromId);
  const target = findUnit(category, toId);
  const converted = convertUnit(value, categoryId, fromId, toId);

  if (categoryId === "temperature") {
    const formulae = {
      "c:f": "°F = (°C × 9/5) + 32",
      "f:c": "°C = (°F − 32) × 5/9",
      "c:k": "K = °C + 273.15",
      "k:c": "°C = K − 273.15",
      "f:k": "K = (°F − 32) × 5/9 + 273.15",
      "k:f": "°F = (K − 273.15) × 9/5 + 32"
    };
    const formula = fromId === toId
      ? "The value is unchanged because both units are the same."
      : formulae[`${fromId}:${toId}`];
    return {
      converted,
      formula,
      explanation: `Temperature is converted using the defined ${source.label} to ${target.label} formula.`
    };
  }

  const ratio = source.factor / target.factor;
  return {
    converted,
    formula: fromId === toId
      ? "The value is unchanged because both units are the same."
      : `${formatUnitValue(value, precision)} × ${formatUnitValue(ratio, precision)} = ${formatUnitValue(converted, precision)}`,
    explanation: fromId === toId
      ? category.explanation
      : `Convert through ${category.baseUnit}: multiply by the source factor, then divide by the target factor. ${category.explanation}`
  };
}
