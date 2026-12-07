import { format, isUnit } from 'mathjs';

export const PRECISIONS = ['auto', 0, 1, 2, 3, 4, 'full'];

// Two decimals, unless that changes the value by over 1%, as with 0.004.
function roundAuto(value) {
  const rounded = Number(Number(value).toFixed(2));
  if (value !== 0 && Math.abs(rounded - value) > 0.01 * Math.abs(value)) {
    return format(value, { lowerExp: -9, precision: 4 });
  }
  return String(rounded);
}

function roundFixed(value, decimals) {
  const fixed = Number(value).toFixed(decimals);
  // Avoid -0.00.
  return /^-0\.?0*$/.test(fixed) ? fixed.slice(1) : fixed;
}

// 15 significant figures drops float noise: 0.1 + 0.2 gives 0.3.
const FULL = { lowerExp: -9, precision: 15, upperExp: 21 };

// math.js would show 12,345 km as 12.345 Mm. Keep the unit as typed, except for
// combined units, which math.js simplifies first (m^3 becomes litres).
function keepPrefix(value) {
  if (!isUnit(value) || value.units.length !== 1 || value.units[0].power !== 1) {
    return value;
  }
  const fixed = value.clone();
  fixed.fixPrefix = true;
  return fixed;
}

function groupThousands(text) {
  return text.replace(/^(-?)(\d+)/, (_, sign, digits) => sign + digits.replace(/\B(?=(\d{3})+$)/g, ','));
}

export function formatFull(value) {
  return format(keepPrefix(value), FULL);
}

export function formatOutput(value, precision, separators) {
  let round = (number) => roundFixed(number, precision);
  if (precision === 'auto') {
    round = roundAuto;
  } else if (precision === 'full') {
    round = (number) => format(number, FULL);
  }
  const formatNumber = separators ? (number) => groupThousands(round(number)) : round;
  return (typeof value === 'number') ? formatNumber(value) : format(keepPrefix(value), formatNumber);
}
