/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { VIETNAMESE_BANKS } from './bankData';
import { BankConfig } from '../types';

interface ParsedQrResult {
  bankId?: string;
  bankShortName?: string;
  accountNumber?: string;
  accountName?: string;
  amount?: number;
  content?: string;
}

/**
 * Parses EMVCo QR code string (standard VietQR/Napb/EMVCo format).
 */
export function parseEMVCo(qrText: string): ParsedQrResult {
  const result: ParsedQrResult = {};
  
  try {
    let index = 0;
    const parseTag = () => {
      if (index >= qrText.length) return null;
      const id = qrText.substring(index, index + 2);
      const length = parseInt(qrText.substring(index + 2, index + 4), 10);
      const value = qrText.substring(index + 4, index + 4 + length);
      index += 4 + length;
      return { id, length, value };
    };

    while (index < qrText.length) {
      const tag = parseTag();
      if (!tag) break;

      // Tag 38: Consumer Account Information (VietQR contains bank bin and account number here)
      if (tag.id === '38') {
        const subMerchant = tag.value;
        let subIndex = 0;
        
        while (subIndex < subMerchant.length) {
          const id = subMerchant.substring(subIndex, subIndex + 2);
          const length = parseInt(subMerchant.substring(subIndex + 2, subIndex + 4), 10);
          const value = subMerchant.substring(subIndex + 4, subIndex + 4 + length);
          subIndex += 4 + length;

          if (id === '01') {
            // value contains bank info, let's parse tag 00 (AID) and tag 01 (Bank ID / BIN and account number)
            let subSubIndex = 0;
            while (subSubIndex < value.length) {
              const subId = value.substring(subSubIndex, subSubIndex + 2);
              const subLength = parseInt(value.substring(subSubIndex + 2, subSubIndex + 4), 10);
              const subValue = value.substring(subSubIndex + 4, subSubIndex + 4 + subLength);
              subSubIndex += 4 + subLength;

              if (subId === '00') {
                // Bank BIN (6 digits)
                const bin = subValue.substring(0, 6);
                const bank = VIETNAMESE_BANKS.find(b => b.bin === bin);
                if (bank) {
                  result.bankId = bank.id;
                  result.bankShortName = bank.shortName;
                }
                
                // Account number is the remainder
                result.accountNumber = subValue.substring(6);
              }
            }
          }
        }
      }

      // Tag 54: Transaction Amount
      if (tag.id === '54') {
        result.amount = parseFloat(tag.value);
      }

      // Tag 59: Account Name
      if (tag.id === '59') {
        result.accountName = tag.value.trim().toUpperCase();
      }

      // Tag 62: Additional Data Field (Content)
      if (tag.id === '62') {
        const subData = tag.value;
        let subIndex = 0;
        while (subIndex < subData.length) {
          const id = subData.substring(subIndex, subIndex + 2);
          const length = parseInt(subData.substring(subIndex + 2, subIndex + 4), 10);
          const value = subData.substring(subIndex + 4, subIndex + 4 + length);
          subIndex += 4 + length;

          if (id === '08') {
            result.content = value.trim();
          }
        }
      }
    }
  } catch (e) {
    console.error("Error parsing EMVCo standard QR code", e);
  }

  return result;
}

/**
 * Parses any QR Code string (standard EMVCo, URL, deep-links, etc.)
 */
export function parseQrCodeString(qrText: string): ParsedQrResult | null {
  if (!qrText) return null;

  const trimmed = qrText.trim();

  // Case 1: Standard EMVCo VietQR
  if (trimmed.startsWith('000201')) {
    return parseEMVCo(trimmed);
  }

  // Case 2: URL containing VietQR format
  // Example: https://img.vietqr.io/image/VCB-123456789-compact2.png?amount=50000&addInfo=Chuyentien&accountName=TRAN%20VAN%20A
  if (trimmed.includes('vietqr.io') || trimmed.includes('vietqr.co') || trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    try {
      const url = new URL(trimmed);
      const params = new URLSearchParams(url.search);
      const result: ParsedQrResult = {};

      const amountParam = params.get('amount');
      if (amountParam) result.amount = parseFloat(amountParam);

      const addInfoParam = params.get('addInfo');
      if (addInfoParam) result.content = decodeURIComponent(addInfoParam);

      const accountNameParam = params.get('accountName');
      if (accountNameParam) result.accountName = decodeURIComponent(accountNameParam).toUpperCase();

      // Detect bank and account number from pathname
      // Pathname could be /image/VCB-123456789-compact2.png
      const pathParts = url.pathname.split('/');
      const filename = pathParts[pathParts.length - 1]; // e.g. VCB-123456789-compact2.png
      if (filename) {
        const parts = filename.split('-');
        if (parts.length >= 2) {
          const bankCode = parts[0].toLowerCase();
          const accountNo = parts[1].replace(/[^0-9]/g, ''); // strip off compact2.png etc
          
          const bank = VIETNAMESE_BANKS.find(b => b.id.toLowerCase() === bankCode || b.shortName.toLowerCase() === bankCode);
          if (bank) {
            result.bankId = bank.id;
            result.bankShortName = bank.shortName;
          }
          result.accountNumber = accountNo;
        }
      }

      return result;
    } catch (e) {
      console.error("Error parsing URL-based QR code", e);
    }
  }

  // Case 3: Simple colon or dash separation fallback
  // Example: VCB-123456789-50000 or MB:97042212345
  if (trimmed.includes('-') || trimmed.includes(':')) {
    const separator = trimmed.includes('-') ? '-' : ':';
    const parts = trimmed.split(separator);
    const first = parts[0].trim().toLowerCase();
    
    const bank = VIETNAMESE_BANKS.find(b => b.id.toLowerCase() === first || b.shortName.toLowerCase() === first);
    if (bank && parts[1]) {
      const accountNo = parts[1].replace(/[^0-9]/g, '');
      const result: ParsedQrResult = {
        bankId: bank.id,
        bankShortName: bank.shortName,
        accountNumber: accountNo
      };
      if (parts[2]) {
        const amt = parseFloat(parts[2]);
        if (!isNaN(amt)) result.amount = amt;
      }
      return result;
    }
  }

  return null;
}
