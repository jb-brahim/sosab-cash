/**
 * Date helper utilities for financial reporting and month boundaries.
 * Default timezone: Africa/Tunis (UTC+1)
 */

export const dateHelpers = {
  /**
   * Get start and end of month in ISO/Date objects
   */
  getMonthBounds: (year, month) => {
    // month is 1-indexed (1 = January, 12 = December)
    const y = parseInt(year, 10);
    const m = parseInt(month, 10);

    const startDate = new Date(Date.UTC(y, m - 1, 1, 0, 0, 0, 0));
    // Last day of month
    const endDate = new Date(Date.UTC(y, m, 0, 23, 59, 59, 999));

    return { startDate, endDate };
  },

  /**
   * Get start and end of year
   */
  getYearBounds: (year) => {
    const y = parseInt(year, 10);
    const startDate = new Date(Date.UTC(y, 0, 1, 0, 0, 0, 0));
    const endDate = new Date(Date.UTC(y, 11, 31, 23, 59, 59, 999));
    return { startDate, endDate };
  },

  /**
   * Get start of day (00:00:00.000) for a given date
   */
  getStartOfDay: (dateInput) => {
    const d = new Date(dateInput);
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0, 0));
  },

  /**
   * Get end of day (23:59:59.999) for a given date
   */
  getEndOfDay: (dateInput) => {
    const d = new Date(dateInput);
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 23, 59, 59, 999));
  },

  /**
   * Parse "YYYY-MM" or year & month to numeric { year, month }
   */
  parseMonthYear: (queryYear, queryMonth) => {
    const now = new Date();
    const year = queryYear ? parseInt(queryYear, 10) : now.getUTCFullYear();
    const month = queryMonth ? parseInt(queryMonth, 10) : now.getUTCMonth() + 1;
    return { year, month };
  },

  /**
   * Format Date to YYYY-MM-DD
   */
  formatISODate: (date) => {
    const d = new Date(date);
    return d.toISOString().split('T')[0];
  },
};
