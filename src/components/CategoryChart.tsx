import React, { useState } from 'react';
import { View, Text, StyleSheet, LayoutChangeEvent } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { CATEGORY_META, COLORS, EXPENSE_CATEGORIES } from '../constans/theme';
import { CategoryType } from '../types/finance';
import { formatShortRupiah } from '../utils/formatter';

interface Props {
  categoryTotals: Record<CategoryType, number>;
  totalExpense: number;
  /** Diameter donut (px); diatur dari useLayout agar pas di semua layar. */
  size?: number;
}

export const CategoryChart: React.FC<Props> = ({
  categoryTotals,
  totalExpense,
  size = 120,
}) => {
  const [cardWidth, setCardWidth] = useState(0);
  // Kartu sempit (HP kecil / split-screen): susun donut di atas legenda.
  const stacked = cardWidth > 0 && cardWidth < size + 190;
  const strokeWidth = Math.round(size * 0.13);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let accumulatedPercent = 0;

  return (
    <View
      style={styles.card}
      onLayout={(e: LayoutChangeEvent) => setCardWidth(e.nativeEvent.layout.width)}
    >
      <Text style={styles.title}>Pengeluaran per Kategori</Text>

      <View style={[styles.contentRow, stacked && styles.contentStacked]}>
        {/* Donut SVG */}
        <View style={[styles.chartWrapper, { width: size, height: size }]}>
          <Svg width={size} height={size}>
            <G rotation="-90" origin={`${size / 2}, ${size / 2}`}>
              {totalExpense === 0 ? (
                <Circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  stroke="#E2E8F0"
                  strokeWidth={strokeWidth}
                  fill="transparent"
                />
              ) : (
                EXPENSE_CATEGORIES.map((cat) => {
                  const val = categoryTotals[cat] || 0;
                  const pct = val / totalExpense;
                  const strokeDashoffset = circumference * (1 - pct);
                  const rotation = accumulatedPercent * 360;
                  accumulatedPercent += pct;

                  if (val === 0) return null;

                  return (
                    <Circle
                      key={cat}
                      cx={size / 2}
                      cy={size / 2}
                      r={radius}
                      stroke={CATEGORY_META[cat].color}
                      strokeWidth={strokeWidth}
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                      rotation={rotation}
                      origin={`${size / 2}, ${size / 2}`}
                      fill="transparent"
                    />
                  );
                })
              )}
            </G>
          </Svg>
          <View style={styles.centerLabel}>
            <Text style={styles.centerSub}>Total</Text>
            <Text style={styles.centerVal}>{formatShortRupiah(totalExpense)}</Text>
          </View>
        </View>

        {/* Legend */}
        <View style={[styles.legendList, stacked && { alignSelf: 'stretch' }]}>
          {EXPENSE_CATEGORIES.map((cat) => {
            const val = categoryTotals[cat] || 0;
            const pct = totalExpense > 0 ? Math.round((val / totalExpense) * 100) : 0;
            return (
              <View key={cat} style={styles.legendRow}>
                <View style={styles.legendLeft}>
                  <View
                    style={[
                      styles.dot,
                      { backgroundColor: CATEGORY_META[cat].color },
                    ]}
                  />
                  <Text style={styles.legendName}>{cat}</Text>
                </View>
                <Text style={styles.legendPct}>{pct}%</Text>
              </View>
            );
          })}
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
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 16,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
  },
  contentStacked: { flexDirection: 'column', alignItems: 'center', gap: 16 },
  chartWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerLabel: {
    position: 'absolute',
    alignItems: 'center',
  },
  centerSub: {
    fontSize: 10,
    color: COLORS.textMuted,
  },
  centerVal: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  legendList: {
    flex: 1,
    gap: 8,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  legendLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 99,
  },
  legendName: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  legendPct: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
    fontVariant: ['tabular-nums'],
  },
});