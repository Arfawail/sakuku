import React from 'react';
import { Alert, View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import {
  Utensils,
  Car,
  Receipt,
  ShoppingBag,
  PiggyBank,
  Wallet,
  Trash2,
} from 'lucide-react-native';
import { CATEGORY_META, COLORS } from '../constans/theme';
import { Transaction } from '../types/finance';
import { formatRupiah } from '../utils/formatter';

interface Props {
  item: Transaction;
  onDelete: (id: string) => void;
}

export const TransactionItem: React.FC<Props> = ({ item, onDelete }) => {
  const meta = CATEGORY_META[item.category] || CATEGORY_META.Belanja;
  const isIncome = item.type === 'income';

  const confirmDelete = () =>
    Alert.alert('Hapus transaksi?', `${item.title} (${formatRupiah(item.amount)})`, [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', style: 'destructive', onPress: () => onDelete(item.id) },
    ]);

  const renderIcon = () => {
    const props = { size: 18, color: meta.color };
    switch (item.category) {
      case 'Makanan':
        return <Utensils {...props} />;
      case 'Transportasi':
        return <Car {...props} />;
      case 'Tagihan':
        return <Receipt {...props} />;
      case 'Tabungan':
        return <PiggyBank {...props} />;
      case 'Pemasukan':
        return <Wallet {...props} />;
      default:
        return <ShoppingBag {...props} />;
    }
  };

  return (
    <View style={styles.container}>
      <View style={[styles.iconBox, { backgroundColor: meta.bg }]}>
        {renderIcon()}
      </View>

      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={styles.subtitle} numberOfLines={1}>
          {item.category} • {item.date} ({item.time})
        </Text>
      </View>

      <Text
        style={[
          styles.amount,
          { color: isIncome ? COLORS.emerald : COLORS.rose },
        ]}
      >
        {isIncome ? '+' : '-'}
        {formatRupiah(item.amount)}
      </Text>

      <TouchableOpacity
        onPress={confirmDelete}
        style={styles.deleteBtn}
        hitSlop={8}
        accessibilityLabel={`Hapus ${item.title}`}
      >
        <Trash2 size={16} color={COLORS.textMuted} />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
    gap: 12,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  amount: {
    flexShrink: 0,
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  deleteBtn: {
    padding: 10,
  },
});