export const UNIT_CATEGORIES = {
  length: {
    label: "Length and Distance",
    baseUnit: "m",
    units: [
      { id: "mm", label: "Millimetres (mm)", factor: 0.001 },
      { id: "cm", label: "Centimetres (cm)", factor: 0.01 },
      { id: "m", label: "Metres (m)", factor: 1 },
      { id: "km", label: "Kilometres (km)", factor: 1000 },
      { id: "in", label: "Inches (in)", factor: 0.0254 },
      { id: "ft", label: "Feet (ft)", factor: 0.3048 },
      { id: "yd", label: "Yards (yd)", factor: 0.9144 },
      { id: "mi", label: "Miles (mi)", factor: 1609.344 },
      { id: "nmi", label: "Nautical miles (nmi)", factor: 1852 }
    ],
    explanation: "Length values are converted through metres."
  },
  mass: {
    label: "Mass and Weight",
    baseUnit: "kg",
    units: [
      { id: "ug", label: "Micrograms (µg)", factor: 0.000000001 },
      { id: "mg", label: "Milligrams (mg)", factor: 0.000001 },
      { id: "g", label: "Grams (g)", factor: 0.001 },
      { id: "kg", label: "Kilograms (kg)", factor: 1 },
      { id: "t", label: "Tonnes (t)", factor: 1000 },
      { id: "oz", label: "Ounces (oz)", factor: 0.028349523125 },
      { id: "lb", label: "Pounds (lb)", factor: 0.45359237 },
      { id: "st", label: "Stones (st)", factor: 6.35029318 }
    ],
    explanation: "Mass values are converted through kilograms."
  },
  time: {
    label: "Time",
    baseUnit: "s",
    units: [
      { id: "ms", label: "Milliseconds (ms)", factor: 0.001 },
      { id: "s", label: "Seconds (s)", factor: 1 },
      { id: "min", label: "Minutes (min)", factor: 60 },
      { id: "h", label: "Hours (h)", factor: 3600 },
      { id: "day", label: "Days", factor: 86400 },
      { id: "week", label: "Weeks", factor: 604800 },
      { id: "month30", label: "30-day months", factor: 2592000 },
      { id: "year365", label: "365-day years", factor: 31536000 }
    ],
    explanation: "For consistent conversions, one month is defined as exactly 30 days and one year as exactly 365 days; calendar months and leap years vary."
  },
  volume: {
    label: "Volume",
    baseUnit: "l",
    units: [
      { id: "ml", label: "Millilitres (mL)", factor: 0.001 },
      { id: "l", label: "Litres (L)", factor: 1 },
      { id: "m3", label: "Cubic metres (m³)", factor: 1000 },
      { id: "us-gal", label: "US gallons (US gal)", factor: 3.785411784 },
      { id: "us-qt", label: "US quarts (US qt)", factor: 0.946352946 },
      { id: "us-pt", label: "US pints (US pt)", factor: 0.473176473 },
      { id: "us-cup", label: "US cups", factor: 0.2365882365 },
      { id: "us-fl-oz", label: "US fluid ounces (US fl oz)", factor: 0.0295735295625 },
      { id: "us-tbsp", label: "US tablespoons (US tbsp)", factor: 0.01478676478125 },
      { id: "us-tsp", label: "US teaspoons (US tsp)", factor: 0.00492892159375 },
      { id: "imp-gal", label: "Imperial gallons (Imp gal)", factor: 4.54609 },
      { id: "imp-qt", label: "Imperial quarts (Imp qt)", factor: 1.1365225 },
      { id: "imp-pt", label: "Imperial pints (Imp pt)", factor: 0.56826125 },
      { id: "imp-fl-oz", label: "Imperial fluid ounces (Imp fl oz)", factor: 0.0284130625 },
      { id: "imp-tbsp", label: "Imperial tablespoons", factor: 0.015 },
      { id: "imp-tsp", label: "Imperial teaspoons", factor: 0.005 }
    ],
    explanation: "Volume values are converted through litres. US customary and Imperial measures are separate units."
  },
  area: {
    label: "Area",
    baseUnit: "m2",
    units: [
      { id: "mm2", label: "Square millimetres (mm²)", factor: 0.000001 },
      { id: "m2", label: "Square metres (m²)", factor: 1 },
      { id: "ha", label: "Hectares (ha)", factor: 10000 },
      { id: "acre", label: "Acres", factor: 4046.8564224 },
      { id: "km2", label: "Square kilometres (km²)", factor: 1000000 },
      { id: "ft2", label: "Square feet (ft²)", factor: 0.09290304 }
    ],
    explanation: "Area values are converted through square metres."
  },
  temperature: {
    label: "Temperature",
    baseUnit: "c",
    units: [
      { id: "c", label: "Celsius (°C)" },
      { id: "f", label: "Fahrenheit (°F)" },
      { id: "k", label: "Kelvin (K)" }
    ],
    explanation: "Temperature conversions use affine formulas; they cannot be represented by a scale factor alone."
  },
  speed: {
    label: "Speed",
    baseUnit: "mps",
    units: [
      { id: "mps", label: "Metres per second (m/s)", factor: 1 },
      { id: "kmh", label: "Kilometres per hour (km/h)", factor: 1 / 3.6 },
      { id: "mph", label: "Miles per hour (mph)", factor: 0.44704 },
      { id: "knot", label: "Knots (kn)", factor: 0.5144444444444445 }
    ],
    explanation: "Speed values are converted through metres per second."
  },
  pressure: {
    label: "Pressure",
    baseUnit: "pa",
    units: [
      { id: "pa", label: "Pascals (Pa)", factor: 1 },
      { id: "kpa", label: "Kilopascals (kPa)", factor: 1000 },
      { id: "bar", label: "Bar", factor: 100000 },
      { id: "psi", label: "Pounds per square inch (psi)", factor: 6894.757293168 },
      { id: "atm", label: "Atmospheres (atm)", factor: 101325 }
    ],
    explanation: "Pressure values are converted through pascals."
  },
  energy: {
    label: "Energy",
    baseUnit: "j",
    units: [
      { id: "j", label: "Joules (J)", factor: 1 },
      { id: "kj", label: "Kilojoules (kJ)", factor: 1000 },
      { id: "cal", label: "Calories (cal)", factor: 4.184 },
      { id: "kcal", label: "Kilocalories (kcal)", factor: 4184 },
      { id: "wh", label: "Watt-hours (Wh)", factor: 3600 },
      { id: "kwh", label: "Kilowatt-hours (kWh)", factor: 3600000 }
    ],
    explanation: "Energy values are converted through joules; calories use the thermochemical definition (1 cal = 4.184 J)."
  },
  power: {
    label: "Power",
    baseUnit: "w",
    units: [
      { id: "w", label: "Watts (W)", factor: 1 },
      { id: "kw", label: "Kilowatts (kW)", factor: 1000 },
      { id: "hp", label: "Mechanical horsepower (hp)", factor: 745.6998715822702 }
    ],
    explanation: "Power values are converted through watts; horsepower uses the mechanical definition."
  },
  data: {
    label: "Digital Storage",
    baseUnit: "byte",
    units: [
      { id: "bit", label: "Bits (bit)", factor: 0.125 },
      { id: "byte", label: "Bytes (B)", factor: 1 },
      { id: "kb", label: "Kilobytes (KB, decimal)", factor: 1000 },
      { id: "mb", label: "Megabytes (MB, decimal)", factor: 1000000 },
      { id: "gb", label: "Gigabytes (GB, decimal)", factor: 1000000000 },
      { id: "tb", label: "Terabytes (TB, decimal)", factor: 1000000000000 },
      { id: "kib", label: "Kibibytes (KiB, binary)", factor: 1024 },
      { id: "mib", label: "Mebibytes (MiB, binary)", factor: 1048576 },
      { id: "gib", label: "Gibibytes (GiB, binary)", factor: 1073741824 },
      { id: "tib", label: "Tebibytes (TiB, binary)", factor: 1099511627776 }
    ],
    explanation: "Decimal units use powers of 1,000; binary units use powers of 1,024. Bits are converted using 8 bits per byte."
  },
  angle: {
    label: "Angle",
    baseUnit: "rad",
    units: [
      { id: "deg", label: "Degrees (°)", factor: Math.PI / 180 },
      { id: "rad", label: "Radians (rad)", factor: 1 },
      { id: "arcmin", label: "Arcminutes (′)", factor: Math.PI / 10800 },
      { id: "arcsec", label: "Arcseconds (″)", factor: Math.PI / 648000 }
    ],
    explanation: "Angles are converted through radians."
  },
  frequency: {
    label: "Frequency",
    baseUnit: "hz",
    units: [
      { id: "hz", label: "Hertz (Hz)", factor: 1 },
      { id: "khz", label: "Kilohertz (kHz)", factor: 1000 },
      { id: "mhz", label: "Megahertz (MHz)", factor: 1000000 },
      { id: "ghz", label: "Gigahertz (GHz)", factor: 1000000000 }
    ],
    explanation: "Frequency values are converted through hertz."
  },
  force: {
    label: "Force",
    baseUnit: "n",
    units: [
      { id: "n", label: "Newtons (N)", factor: 1 },
      { id: "kn", label: "Kilonewtons (kN)", factor: 1000 },
      { id: "lbf", label: "Pound-force (lbf)", factor: 4.4482216152605 }
    ],
    explanation: "Force values are converted through newtons."
  }
};

export const UNIT_PRECISIONS = [2, 4, 6, 8];

export function getDefaultUnitSettings() {
  return {
    unitCategory: "length",
    unitFrom: "m",
    unitTo: "km",
    unitPrecision: 4
  };
}

export function isValidUnitSettings(settings) {
  if (!settings || typeof settings !== "object"
    || !UNIT_PRECISIONS.includes(settings.unitPrecision)) {
    return false;
  }
  const category = UNIT_CATEGORIES[settings.unitCategory];
  return Boolean(category
    && category.units.some((unit) => unit.id === settings.unitFrom)
    && category.units.some((unit) => unit.id === settings.unitTo));
}
