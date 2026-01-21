import { parse, isValid, format } from 'date-fns';

/**
 * Common date formats that Excel might export
 */
const DATE_FORMATS = [
  'yyyy-MM-dd',      // ISO format: 2024-01-15
  'dd-MM-yyyy',      // European: 15-01-2024
  'MM-dd-yyyy',      // US format: 01-15-2024
  'dd/MM/yyyy',      // European with slash: 15/01/2024
  'MM/dd/yyyy',      // US with slash: 01/15/2024
  'yyyy/MM/dd',      // ISO with slash: 2024/01/15
  'd-M-yyyy',        // Single digit: 5-1-2024
  'd/M/yyyy',        // Single digit with slash: 5/1/2024
  'dd-MMM-yyyy',     // With month name: 15-Jan-2024
  'dd MMM yyyy',     // With month name space: 15 Jan 2024
  'MMM dd, yyyy',    // US with month name: Jan 15, 2024
  'MMMM dd, yyyy',   // Full month name: January 15, 2024
  'd MMMM yyyy',     // Single digit full month: 5 January 2024
  'dd.MM.yyyy',      // With dots: 15.01.2024
  'yyyy.MM.dd',      // ISO with dots: 2024.01.15
];

/**
 * Parse a date value from Excel that could be in various formats
 * Returns ISO date string (yyyy-MM-dd) or null if invalid
 */
export function parseFlexibleDate(value: any): string | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  // Handle Excel serial date number
  if (typeof value === 'number') {
    // Excel dates start from 1900-01-01
    // Excel incorrectly treats 1900 as a leap year, so we need to adjust
    const excelEpoch = new Date(1899, 11, 30);
    const date = new Date(excelEpoch.getTime() + value * 24 * 60 * 60 * 1000);
    if (isValid(date)) {
      return format(date, 'yyyy-MM-dd');
    }
    return null;
  }

  const dateStr = String(value).trim();
  
  // Try parsing with each format
  for (const fmt of DATE_FORMATS) {
    try {
      const parsed = parse(dateStr, fmt, new Date());
      if (isValid(parsed)) {
        // Ensure the year is reasonable (between 1900 and 2100)
        const year = parsed.getFullYear();
        if (year >= 1900 && year <= 2100) {
          return format(parsed, 'yyyy-MM-dd');
        }
      }
    } catch {
      // Continue to next format
    }
  }

  // Try native Date parsing as fallback
  try {
    const nativeDate = new Date(dateStr);
    if (isValid(nativeDate)) {
      const year = nativeDate.getFullYear();
      if (year >= 1900 && year <= 2100) {
        return format(nativeDate, 'yyyy-MM-dd');
      }
    }
  } catch {
    // Failed to parse
  }

  return null;
}

/**
 * Parse a boolean value from Excel that could be Yes/No, True/False, 1/0, etc.
 */
export function parseFlexibleBoolean(value: any): boolean {
  if (value === null || value === undefined || value === '') {
    return false;
  }
  
  if (typeof value === 'boolean') {
    return value;
  }
  
  if (typeof value === 'number') {
    return value !== 0;
  }
  
  const strValue = String(value).toLowerCase().trim();
  return ['yes', 'true', '1', 'y', 'active', 'enabled', 'on'].includes(strValue);
}

/**
 * Parse a number value from Excel, handling various formats
 */
export function parseFlexibleNumber(value: any, defaultValue: number = 0): number {
  if (value === null || value === undefined || value === '') {
    return defaultValue;
  }
  
  if (typeof value === 'number') {
    return value;
  }
  
  // Remove common formatting characters
  const cleaned = String(value)
    .replace(/[,\s]/g, '')  // Remove commas and spaces
    .replace(/^[^\d.-]+/, '') // Remove leading non-numeric chars (like currency symbols)
    .replace(/[^\d.-]+$/, ''); // Remove trailing non-numeric chars
  
  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? defaultValue : parsed;
}
