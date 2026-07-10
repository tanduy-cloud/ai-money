/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Parses any user input string into a standard Vietnamese Dong integer.
 * Rules:
 * - If it's a plain integer (no dots/commas/spaces/units), default to thousands (VND). E.g. "25" -> 25000.
 * - Supports shortcuts:
 *   - "k" -> * 1,000 (e.g. "25k" -> 25000)
 *   - "triệu", "trieu", "tr" -> * 1,000,000 (e.g. "2.5 triệu" -> 2500000)
 *   - "tỷ", "ty" -> * 1,000,000,000 (e.g. "1.2 tỷ" -> 1200000000)
 * - Otherwise, cleans the separators and parses the raw number.
 */
export function parseAmount(input: string): number {
  if (!input) return 0;
  
  // Clean string
  let clean = input.trim().toLowerCase();
  if (!clean) return 0;

  // Check for "tỷ", "ty"
  if (clean.includes('tỷ') || clean.includes('ty')) {
    const cleanNum = clean.replace(/(tỷ|ty)/g, '').replace(/[^0-9.]/g, '');
    const numPart = parseFloat(cleanNum);
    return isNaN(numPart) ? 0 : Math.round(numPart * 1000000000);
  }
  
  // Check for "triệu", "trieu", "tr"
  if (clean.includes('triệu') || clean.includes('trieu') || clean.includes('tr')) {
    const cleanNum = clean.replace(/(triệu|trieu|tr)/g, '').replace(/[^0-9.]/g, '');
    const numPart = parseFloat(cleanNum);
    return isNaN(numPart) ? 0 : Math.round(numPart * 1000000);
  }

  // Check for "k"
  if (clean.includes('k')) {
    const cleanNum = clean.replace(/k/g, '').replace(/[^0-9.]/g, '');
    const numPart = parseFloat(cleanNum);
    return isNaN(numPart) ? 0 : Math.round(numPart * 1000);
  }

  // Check if it is a pure integer string with no dots, commas or other characters
  const isPlainInteger = /^\d+$/.test(clean);

  if (isPlainInteger) {
    const val = parseInt(clean, 10);
    return isNaN(val) ? 0 : val * 1000;
  }

  // If it contains dots or commas, treat as a direct formatted value (e.g. "25.000")
  const stripped = clean.replace(/[^0-9]/g, '');
  const val = parseInt(stripped, 10);
  return isNaN(val) ? 0 : val;
}

/**
 * Formats a raw integer number to standard Vietnamese format (e.g. 25.000 ₫).
 */
export function formatAmount(value: number): string {
  if (!value || isNaN(value)) return '0 ₫';
  return value.toLocaleString('vi-VN') + ' ₫';
}

/**
 * Processes on-the-fly typing changes in text inputs for amount fields.
 * Returns the next raw string and its display equivalent.
 */
export function handleAmountTyping(
  newVal: string,
  prevDisplay: string,
  prevRaw: string
): { rawText: string; displayText: string; parsedValue: number } {
  if (!newVal) {
    return { rawText: '', displayText: '', parsedValue: 0 };
  }

  let nextRaw = '';

  // 1. Check if backspace was pressed (new input is shorter than previous formatted display)
  if (newVal.length < prevDisplay.length) {
    nextRaw = prevRaw.slice(0, -1);
  } else {
    // 2. Addition occurred
    let added = '';
    if (newVal.startsWith(prevDisplay)) {
      added = newVal.slice(prevDisplay.length);
    } else {
      // General case: user clicked or pasted somewhere
      added = newVal;
    }

    // Keep only digits, dots, commas, spaces and allowed shortcut characters
    const cleanAdded = added.replace(/[^0-9kKtrRmMíÍêÊuUyY., ]/g, '');
    nextRaw = prevRaw + cleanAdded;
  }

  // Avoid multiple consecutive spaces or trailing dots causing issues
  const parsedValue = parseAmount(nextRaw);
  
  // Format the display text. If nextRaw ends with units, we can keep the text form or show formatted.
  // The user requirement says: "Ngay khi người dùng gõ: 2 -> Hiển thị: 2.000 ₫".
  // So we show the formatted currency string immediately.
  const displayText = nextRaw ? formatAmount(parsedValue) : '';

  return {
    rawText: nextRaw,
    displayText,
    parsedValue,
  };
}

/**
 * Validates whether the given input text or value is a valid transaction amount.
 * - Cannot be negative.
 * - Cannot contain forbidden special characters or spaces (except unit names/shortcuts).
 * - Cannot be 0.
 */
export function validateAmount(input: string): { isValid: boolean; error: string | null } {
  if (!input || !input.trim()) {
    return { isValid: false, error: 'Sếp vui lòng nhập số tiền nhen!' };
  }

  const parsed = parseAmount(input);
  if (parsed <= 0) {
    return { isValid: false, error: 'Số tiền phải lớn hơn 0đ nha sếp!' };
  }

  // Check for forbidden characters (e.g., negative sign, symbols like @, #, $, %, etc.)
  if (/[@#$%\^&\*_\+=\-\[\]\{\};':"\\|<>\/?]/.test(input)) {
    return { isValid: false, error: 'Vui lòng không nhập ký tự đặc biệt nhen sếp!' };
  }

  return { isValid: true, error: null };
}
