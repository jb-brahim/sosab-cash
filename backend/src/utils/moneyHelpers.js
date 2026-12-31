/**
 * Precision-safe money helpers for Tunisian Dinar (TND)
 * 1 TND = 1,000 millimes
 * All storage and internal calculations must use INTEGER millimes.
 */

export const moneyHelpers = {
  /**
   * Convert TND decimal/string representation to integer millimes
   * e.g., 10 -> 10000, "125.500" -> 125500, "1000.000" -> 1000000
   */
  tndToMillimes: (tnd) => {
    if (typeof tnd === 'number') {
      return Math.round(tnd * 1000);
    }
    if (typeof tnd === 'string') {
      const parsed = parseFloat(tnd.trim());
      if (isNaN(parsed)) throw new Error(`Invalid TND amount: "${tnd}"`);
      return Math.round(parsed * 1000);
    }
    throw new Error(`Unsupported amount format: ${typeof tnd}`);
  },

  /**
   * Convert integer millimes to decimal TND number
   * e.g., 125500 -> 125.5
   */
  millimesToTnd: (millimes) => {
    if (typeof millimes !== 'number' || isNaN(millimes)) {
      return 0;
    }
    return millimes / 1000;
  },

  /**
   * Format integer millimes to standard TND display string with 3 decimal places
   * e.g., 125500 -> "125.500 TND"
   */
  formatTnd: (millimes, includeCurrency = true) => {
    const tnd = moneyHelpers.millimesToTnd(millimes);
    const formatted = tnd.toFixed(3);
    return includeCurrency ? `${formatted} TND` : formatted;
  },

  /**
   * Validate that amount is an integer millimes value and > 0
   */
  isValidMillimesAmount: (amount) => {
    return (
      typeof amount === 'number' &&
      Number.isInteger(amount) &&
      amount > 0 &&
      amount <= Number.MAX_SAFE_INTEGER
    );
  },
};
