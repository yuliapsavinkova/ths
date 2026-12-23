/**
 * Returns the number of days in a given month of a year.
 */
export const getDaysInMonth = (y: number, m: number): number => {
  return new Date(y, m + 1, 0).getDate();
};

/**
 * Safely format year, month index, and day as a local YYYY-MM-DD string.
 */
export const formatDateStr = (y: number, mIndex: number, d: number): string => {
  const mm = String(mIndex + 1).padStart(2, '0');
  const dd = String(d).padStart(2, '0');
  return `${y}-${mm}-${dd}`;
};

/**
 * Returns a Date formatted as the visitor's local YYYY-MM-DD calendar date (never UTC-shifted).
 */
export const getLocalDateStr = (date: Date = new Date()): string => {
  return formatDateStr(date.getFullYear(), date.getMonth(), date.getDate());
};

/**
 * Validates that a YYYY-MM-DD string represents a real calendar date (no rollover like 2027-02-30).
 */
export const isValidDateStr = (dateStr?: string): boolean => {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [yearStr, monthStr, dayStr] = dateStr.split('-');
  const year = parseInt(yearStr, 10);
  const monthIndex = parseInt(monthStr, 10) - 1;
  const day = parseInt(dayStr, 10);
  const date = new Date(Date.UTC(year, monthIndex, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === monthIndex &&
    date.getUTCDate() === day
  );
};

/**
 * Formats a local date string (YYYY-MM-DD) into a friendly human-readable format.
 */
export const formatHumanDate = (dateStr?: string): string => {
  if (!dateStr) return '';
  if (!isValidDateStr(dateStr)) {
    return dateStr;
  }
  const [yearStr, monthStr, dayStr] = dateStr.split('-');
  const date = new Date(
    Date.UTC(parseInt(yearStr, 10), parseInt(monthStr, 10) - 1, parseInt(dayStr, 10)),
  );
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
};

/**
 * Calculates the exact night difference between two local YYYY-MM-DD date strings,
 * free from Daylight Saving Time (DST) hour shifts.
 */
export const getDatesDiff = (startStr: string, endStr: string): number => {
  if (!startStr || !endStr) return 1;
  const [sY, sM, sD] = startStr.split('-').map(Number);
  const [eY, eM, eD] = endStr.split('-').map(Number);
  if (isNaN(sY) || isNaN(eY)) return 1;
  const sUtc = Date.UTC(sY, sM - 1, sD);
  const eUtc = Date.UTC(eY, eM - 1, eD);
  const diff = Math.round((eUtc - sUtc) / (1000 * 60 * 60 * 24));
  return Math.max(1, diff);
};

/**
 * Calculates end date (YYYY-MM-DD) from a start date and number of nights,
 * utilizing calendar arithmetic to avoid DST shifts.
 */
export const calculateEndDateStr = (startStr: string, nights: number): string => {
  if (!startStr) return '';
  const [year, month, day] = startStr.split('-').map(Number);
  if (isNaN(year) || isNaN(month) || isNaN(day)) return '';
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + nights);
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

/**
 * Calculates end date (YYYY-MM-DD) from a start date adding exact calendar months.
 * Accurately handles variable month lengths (28, 29, 30, 31) and leap years by clamping
 * to the last valid day of the target month (e.g. Jan 31 + 1 month -> Feb 28 or Feb 29).
 */
export const calculateEndDateWithMonths = (startStr: string, monthsToAdd: number): string => {
  if (!startStr) return '';
  const [year, month, day] = startStr.split('-').map(Number);
  if (isNaN(year) || isNaN(month) || isNaN(day)) return '';
  
  const totalMonths = month - 1 + monthsToAdd;
  const targetYear = year + Math.floor(totalMonths / 12);
  const targetMonthIndex = ((totalMonths % 12) + 12) % 12;
  const maxDays = getDaysInMonth(targetYear, targetMonthIndex);
  const targetDay = Math.min(day, maxDays);
  
  return formatDateStr(targetYear, targetMonthIndex, targetDay);
};

