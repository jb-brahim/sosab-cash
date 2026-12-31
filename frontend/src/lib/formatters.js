/**
 * Tunisian Dinar (TND) display and parsing utilities
 * 1 TND = 1,000 millimes
 */

export function parseTndParts(millimes = 0) {
  const isNegative = millimes < 0;
  const abs = Math.abs(millimes);
  const dinars = Math.floor(abs / 1000);
  const mils = String(abs % 1000).padStart(3, '0');

  // Format dinars with thousand separators: 14250 -> "14 250"
  const formattedDinars = dinars.toLocaleString('fr-TN');

  return {
    isNegative,
    dinars: formattedDinars,
    millimes: mils,
    formatted: `${isNegative ? '-' : ''}${formattedDinars}.${mils} TND`,
  };
}

export function formatTnd(millimes = 0) {
  return parseTndParts(millimes).formatted;
}

/**
 * Convert user decimal input into integer millimes
 * e.g., "125.5" -> 125500, "10" -> 10000, "1500.250" -> 1500250
 */
export function inputToMillimes(value) {
  if (!value) return 0;
  const cleaned = String(value).replace(',', '.').trim();
  const num = parseFloat(cleaned);
  if (isNaN(num)) return 0;
  return Math.round(num * 1000);
}

/**
 * Convert integer millimes to decimal input string for edit inputs
 * e.g., 125500 -> "125.500"
 */
export function millimesToInput(millimes = 0) {
  return (millimes / 1000).toFixed(3);
}

export function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('fr-TN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}
