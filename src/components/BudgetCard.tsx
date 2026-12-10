import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { ArrowDownLeft, ArrowUpRight, Pencil } from 'lucide-react-native';
import { COLORS } from '../constans/theme';
import { formatRupiah } from '../utils/formatter';

interface Props {
  monthLabel: string;
  monthlyBudget: number;
  totalIncome: number;
  totalExpense: number;
  onEditBudget: () => void;
}

export const BudgetCard: React.FC<Props> = ({
  monthLabel,
  monthlyBudget,
  totalIncome,
  totalExpense,
  onEditBudget,
}) => {
  const remaining = monthlyBudget - totalExpense;
  const pct =
    monthlyBudget > 0
      ? Math.max(0, Math.min(100, Math.round((remaining / monthlyBudget) * 100)))
      : 0;
  const isOver = remaining < 0;
  const isLow = !isOver && pct <= 25;

  const badgeBg = isOver ? COLORS.roseLight : isLow ? COLORS.amberLight : COLORS.emeraldLight;
  const badgeColor = isOver ? COLORS.rose : isLow ? COLORS.amber : COLORS.emerald;
  const badgeLabel = isOver ? 'Melebihi Batas' : isLow ? `Menipis • ${pct}%` : `Aman • ${pct}%`;

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <Text style={styles.label} numberOfLines={1}>
          SISA ANGGARAN {monthLabel.toUpperCase()}
        </Text>
        <View style={[styles.badge, { backgroundColor: badgeBg }]}>
          <Text style={[styles.badgeText, { color: badgeColor }]}>{badgeLabel}</Text>
        </View>
      </View>

      <View style={styles.amountRow}>
        <Text style={styles.mainAmount} numberOfLines={1} adjustsFontSizeToFit>
          {isOver ? '-' : ''}
          {formatRupiah(remaining)}
        </Text>
        <TouchableOpacity onPress={onEditBudget} style={styles.editBtn} hitSlop={8}>
          <Pencil size={13} color={COLORS.textSecondary} />
          <Text style={styles.editText}>Edit</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.subLabel}>dari batas anggaran {formatRupiah(monthlyBudget)}</Text>

      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: badgeColor }]} />
      </View>

      <View style={styles.summaryRow}>
        <View style={styles.summaryItem}>
          <View style={[styles.iconBox, { backgroundColor: COLORS.emeraldLight }]}>
            <ArrowDownLeft size={16} color={COLORS.emerald} />
          </View>
          <View style={styles.summaryText}>
            <Text style={styles.summaryLabel}>Pemasukan</Text>
            <Text style={[styles.summaryValue, { color: COLORS.emerald }]} numberOfLines={1}>
              +{formatRupiah(totalIncome)}
            </Text>
          </View>
        </View>

        <View style={styles.summaryItem}>
          <View style={[styles.iconBox, { backgroundColor: COLORS.roseLight }]}>
            <ArrowUpRight size={16} color={COLORS.rose} />
          </View>
          <View style={styles.summaryText}>
            <Text style={styles.summaryLabel}>Pengeluaran</Text>
            <Text style={[styles.summaryValue, { color: COLORS.rose }]} numberOfLines={1}>
              -{formatRupiah(totalExpense)}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  label: {
    flexShrink: 1,
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
    letterSpacing: 0.6,
  },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  amountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
    gap: 8,
  },
  mainAmount: {
    flexShrink: 1,
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  editBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 6, paddingHorizontal: 8 },
  editText: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  subLabel: { fontSize: 12, color: COLORS.textMuted, marginTop: 2, marginBottom: 14 },
  progressTrack: {
    height: 8,
    backgroundColor: '#F1F5F9',
    borderRadius: 999,
    overflow: 'hidden',
    marginBottom: 16,
  },
  progressFill: { height: '100%', borderRadius: 999 },
  summaryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 14,
    gap: 12,
  },
  summaryItem: {
    flexGrow: 1,
    flexBasis: 140,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  summaryText: { flexShrink: 1 },
  iconBox: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  summaryLabel: { fontSize: 11, color: COLORS.textMuted },
  summaryValue: { fontSize: 13, fontWeight: '700', fontVariant: ['tabular-nums'] },
});
