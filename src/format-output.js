import { format } from 'mathjs';

export const PRECISIONS = ['auto', 0, 1, 2, 3, 4, 'full'];

// Two decimals, unless that changes the value by over 1%, as with 0.004.
function roundAuto(value) {
  const rounded = Math.round(value * 100) / 100;
  if (value !== 0 && Math.abs(rounded - value) > 0.01 * Math.abs(value)) {
    return format(value, { precision: 4 });
  }
  return String(rounded);
}

function roundFixed(value, decimals) {
  const fixed = Number(value).toFixed(decimals);
  // Avoid -0.00.
  return /^-0\.?0*$/.test(fixed) ? fixed.slice(1) : fixed;
}

// 15 significant figures drops float noise: 0.1 + 0.2 gives 0.3.
export function formatFull(value) {
  return format(value, { lowerExp: -9, precision: 15, upperExp: 21 });
}

export function formatOutput(value, precision) {
  if (precision === 'full') {
    return formatFull(value);
  }
  const formatNumber = (precision === 'auto')
    ? roundAuto
    : (number) => roundFixed(number, precision);
  return (typeof value === 'number') ? formatNumber(value) : format(value, formatNumber);
}
