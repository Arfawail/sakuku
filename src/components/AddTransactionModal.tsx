import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { X } from 'lucide-react-native';
import { COLORS, EXPENSE_CATEGORIES } from '../constans/theme';
import { CategoryType, TransactionType } from '../types/finance';
import { getCurrentTimeString, getTodayDateString } from '../utils/formatter';

interface Props {
  visible: boolean;
  onClose: () => void;
  onSubmit: (data: {
    title: string;
    amount: number;
    category: CategoryType;
    type: TransactionType;
    date: string;
    time: string;
  }) => void;
}

export const AddTransactionModal: React.FC<Props> = ({
  visible,
  onClose,
  onSubmit,
}) => {
  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CategoryType>('Makanan');

  const handleSave = () => {
    const numericAmount = Number(amount.replace(/[^0-9]/g, ''));
    if (!numericAmount || !title.trim()) return;

    onSubmit({
      title: title.trim(),
      amount: numericAmount,
      category: type === 'income' ? 'Pemasukan' : category,
      type,
      date: getTodayDateString(),
      time: getCurrentTimeString(),
    });

    setAmount('');
    setTitle('');
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Catat Transaksi Baru</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={18} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Toggle Pengeluaran / Pemasukan */}
          <View style={styles.switchRow}>
            <TouchableOpacity
              onPress={() => setType('expense')}
              style={[styles.switchBtn, type === 'expense' && styles.switchActive]}
            >
              <Text
                style={[
                  styles.switchText,
                  type === 'expense' && { color: COLORS.rose, fontWeight: '700' },
                ]}
              >
                Pengeluaran
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setType('income')}
              style={[styles.switchBtn, type === 'income' && styles.switchActive]}
            >
              <Text
                style={[
                  styles.switchText,
                  type === 'income' && { color: COLORS.emerald, fontWeight: '700' },
                ]}
              >
                Pemasukan
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>Nominal (Rp)</Text>
          <TextInput
            style={styles.inputAmount}
            keyboardType="numeric"
            placeholder="50000"
            value={amount}
            onChangeText={setAmount}
          />

          <Text style={styles.label}>Keterangan</Text>
          <TextInput
            style={styles.input}
            placeholder="Contoh: Kopi & Makan Siang"
            value={title}
            onChangeText={setTitle}
          />

          {type === 'expense' && (
            <>
              <Text style={styles.label}>Kategori</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.catScroll}
              >
                {EXPENSE_CATEGORIES.map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    onPress={() => setCategory(cat)}
                    style={[
                      styles.catChip,
                      category === cat && styles.catChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.catText,
                        category === cat && { color: '#FFF', fontWeight: '700' },
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </>
          )}

          <TouchableOpacity
            onPress={handleSave}
            style={[
              styles.submitBtn,
              { backgroundColor: type === 'expense' ? COLORS.rose : COLORS.emerald },
            ]}
          >
            <Text style={styles.submitText}>
              {type === 'expense' ? 'Simpan Pengeluaran' : 'Simpan Pemasukan'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchRow: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  switchBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 9,
  },
  switchActive: {
    backgroundColor: COLORS.surface,
  },
  switchText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  inputAmount: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 14,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: COLORS.textPrimary,
    marginBottom: 14,
  },
  catScroll: {
    marginBottom: 20,
  },
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
  },
  catChipActive: {
    backgroundColor: COLORS.textPrimary,
    borderColor: COLORS.textPrimary,
  },
  catText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  submitBtn: {
    paddingVertical: 15,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 6,
  },
  submitText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '700',
  },
});