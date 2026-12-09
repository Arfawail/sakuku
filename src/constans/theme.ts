import { CategoryType } from '../types/finance';

export const COLORS = {
  background: '#F8FAFC',
  surface: '#FFFFFF',
  border: '#E2E8F0',
  textPrimary: '#0F172A',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
  emerald: '#10B981',
  emeraldLight: '#ECFDF5',
  rose: '#F43F5E',
  roseLight: '#FFF1F2',
  amber: '#F59E0B',
  amberLight: '#FFFBEB',
  sky: '#0EA5E9',
  skyLight: '#F0F9FF',
  violet: '#8B5CF6',
  violetLight: '#F5F3FF',
};

export const EXPENSE_CATEGORIES: CategoryType[] = [
  'Makanan',
  'Tagihan',
  'Transportasi',
  'Belanja',
  'Tabungan',
];

export const CATEGORY_META: Record<
  CategoryType,
  { color: string; bg: string; iconName: string }
> = {
  Makanan: { color: COLORS.rose, bg: COLORS.roseLight, iconName: 'utensils' },
  Tagihan: { color: COLORS.amber, bg: COLORS.amberLight, iconName: 'receipt' },
  Transportasi: { color: COLORS.sky, bg: COLORS.skyLight, iconName: 'car' },
  Belanja: { color: COLORS.violet, bg: COLORS.violetLight, iconName: 'shopping-bag' },
  Tabungan: { color: COLORS.emerald, bg: COLORS.emeraldLight, iconName: 'piggy-bank' },
  Pemasukan: { color: COLORS.emerald, bg: COLORS.emeraldLight, iconName: 'wallet' },
};