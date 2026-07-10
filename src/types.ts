/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Role = 'user' | 'assistant';

export type NamiEmotion = 'idle' | 'happy' | 'excited' | 'thinking' | 'sad' | 'sparkle' | 'surprised';

export interface Message {
  id: string;
  role: Role;
  content: string;
  timestamp: string;
  emotion?: NamiEmotion;
  isThinking?: boolean;
  extractedTransaction?: {
    type: 'income' | 'expense';
    amount: number;
    category: string;
    description: string;
  };
}

export type TransactionCategory =
  | 'Food & Drink'
  | 'Salary'
  | 'Bills'
  | 'Shopping'
  | 'Entertainment'
  | 'Transportation'
  | 'Utilities'
  | 'Savings & Investment'
  | 'Others';

export interface Transaction {
  id: string;
  type: 'income' | 'expense';
  category: TransactionCategory;
  amount: number;
  description: string;
  date: string;
  isAutoParsed?: boolean;
}

export type GoalCategory = 'savings' | 'investment' | 'emergency' | 'debt';

export interface Goal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  category: GoalCategory;
  status: 'active' | 'completed';
  deadline?: string;
}

export interface Recipient {
  id: string;
  bankId: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  isFavorite: boolean;
  isPinned: boolean;
  lastTransferDate?: string;
}

export type NamiPersona = "cute" | "playful" | "humorous" | "serious";

export interface UserMemory {
  userName?: string;
  hobbies?: string[];
  preferredBank?: string;
  savingsGoal?: string;
  spendingHabit?: string;
  chatStyle?: string;
  favoriteTopics?: string[];
}

export interface BankConfig {
  id: string;
  name: string;
  shortName: string;
  logoUrl: string;
  bin: string;
}
