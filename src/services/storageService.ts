import AsyncStorage from '@react-native-async-storage/async-storage';
import { Transaction } from '../types/finance';

const KEYS = {
  TRANSACTIONS: '@sakuku_transactions',
  BUDGET: '@sakuku_budget',
  SCRIPT_URL: '@sakuku_script_url',
};

export const storageService = {
  async getTransactions(): Promise<Transaction[]> {
    const raw = await AsyncStorage.getItem(KEYS.TRANSACTIONS);
    return raw ? JSON.parse(raw) : [];
  },

  async saveTransactions(data: Transaction[]): Promise<void> {
    await AsyncStorage.setItem(KEYS.TRANSACTIONS, JSON.stringify(data));
  },

  async getBudget(): Promise<number> {
    const raw = await AsyncStorage.getItem(KEYS.BUDGET);
    return raw ? Number(raw) : 7500000;
  },

  async saveBudget(amount: number): Promise<void> {
    await AsyncStorage.setItem(KEYS.BUDGET, String(amount));
  },

  async getScriptUrl(): Promise<string> {
    const raw = await AsyncStorage.getItem(KEYS.SCRIPT_URL);
    return raw || '';
  },

  async saveScriptUrl(url: string): Promise<void> {
    await AsyncStorage.setItem(KEYS.SCRIPT_URL, url.trim());
  },
};