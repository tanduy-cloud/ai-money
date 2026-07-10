/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BankConfig } from '../types';

export const VIETNAMESE_BANKS: BankConfig[] = [
  {
    id: 'vcb',
    name: 'Ngân hàng TMCP Ngoại Thương Việt Nam',
    shortName: 'Vietcombank',
    logoUrl: 'https://api.vietqr.io/img/VCB.png',
    bin: '970436',
  },
  {
    id: 'tcb',
    name: 'Ngân hàng TMCP Kỹ Thương Việt Nam',
    shortName: 'Techcombank',
    logoUrl: 'https://api.vietqr.io/img/TCB.png',
    bin: '970407',
  },
  {
    id: 'mb',
    name: 'Ngân hàng TMCP Quân Đội',
    shortName: 'MB Bank',
    logoUrl: 'https://api.vietqr.io/img/MB.png',
    bin: '970422',
  },
  {
    id: 'acb',
    name: 'Ngân hàng TMCP Á Châu',
    shortName: 'ACB',
    logoUrl: 'https://api.vietqr.io/img/ACB.png',
    bin: '970416',
  },
  {
    id: 'bidv',
    name: 'Ngân hàng TMCP Đầu tư và Phát triển Việt Nam',
    shortName: 'BIDV',
    logoUrl: 'https://api.vietqr.io/img/BIDV.png',
    bin: '970418',
  },
  {
    id: 'ctg',
    name: 'Ngân hàng TMCP Công Thương Việt Nam',
    shortName: 'VietinBank',
    logoUrl: 'https://api.vietqr.io/img/CTG.png',
    bin: '970415',
  },
  {
    id: 'stb',
    name: 'Ngân hàng TMCP Sài Gòn Thương Tín',
    shortName: 'Sacombank',
    logoUrl: 'https://api.vietqr.io/img/STB.png',
    bin: '970403',
  },
  {
    id: 'tpB',
    name: 'Ngân hàng TMCP Tiên Phong',
    shortName: 'TPBank',
    logoUrl: 'https://api.vietqr.io/img/TPB.png',
    bin: '970423',
  },
];

export function getBankByShortName(name: string): BankConfig | undefined {
  return VIETNAMESE_BANKS.find(
    (b) =>
      b.shortName.toLowerCase() === name.toLowerCase() ||
      b.id.toLowerCase() === name.toLowerCase()
  );
}

// Generate real VietQR URL
export function generateVietQRUrl(
  bankShortName: string,
  accountNo: string,
  accountName: string,
  amount: number,
  content: string
): string {
  // VietQR Template API
  // https://img.vietqr.io/image/<BANK_ID>-<ACCOUNT_NO>-compact2.png?amount=<AMOUNT>&addInfo=<CONTENT>&accountName=<ACCOUNT_NAME>
  const bank = getBankByShortName(bankShortName) || VIETNAMESE_BANKS[0];
  const encodedName = encodeURIComponent(accountName.toUpperCase());
  const encodedContent = encodeURIComponent(content);
  return `https://img.vietqr.io/image/${bank.shortName}-${accountNo}-compact2.png?amount=${amount}&addInfo=${encodedContent}&accountName=${encodedName}`;
}
