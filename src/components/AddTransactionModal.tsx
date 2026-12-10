import React, { useState } from 'react';
import { Text, TextInput, TouchableOpacity, StyleSheet, View } from 'react-native';
import { COLORS, EXPENSE_CATEGORIES } from '../constans/theme';
import { CategoryType, TransactionType } from '../types/finance';
import {
  formatInputNumber,
  getCurrentTimeString,
  getTodayDateString,
  parseInputNumber,
} from '../utils/formatter';
import { ModalShell } from './ModalShell';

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

export const AddTransactionModal: React.FC<Props> = ({ visible, onClose, onSubmit }) => {
  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CategoryType>('Makanan');

  const numericAmount = parseInputNumber(amount);
  const canSave = numericAmount > 0 && title.trim().length > 0;

  const handleSave = () => {
    if (!canSave) return;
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
    <ModalShell visible={visible} title="Catat Transaksi Baru" onClose={onClose}>
      <View style={styles.switchRow}>
        {(['expense', 'income'] as TransactionType[]).map((t) => {
          const active = type === t;
          const color = t === 'expense' ? COLORS.rose : COLORS.emerald;
          return (
            <TouchableOpacity
              key={t}
              onPress={() => setType(t)}
              style={[styles.switchBtn, active && styles.switchActive]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              <Text style={[styles.switchText, active && { color, fontWeight: '700' }]}>
                {t === 'expense' ? 'Pengeluaran' : 'Pemasukan'}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={styles.label}>Nominal (Rp)</Text>
      <TextInput
        style={styles.inputAmount}
        keyboardType="number-pad"
        placeholder="50.000"
        placeholderTextColor={COLORS.textMuted}
        value={amount}
        onChangeText={(v) => setAmount(formatInputNumber(v))}
      />

      <Text style={styles.label}>Keterangan</Text>
      <TextInput
        style={styles.input}
        placeholder="Contoh: Kopi & Makan Siang"
        placeholderTextColor={COLORS.textMuted}
        value={title}
        onChangeText={setTitle}
        returnKeyType="done"
        onSubmitEditing={handleSave}
      />

      {type === 'expense' && (
        <>
          <Text style={styles.label}>Kategori</Text>
          <View style={styles.catWrap}>
            {EXPENSE_CATEGORIES.map((cat) => (
              <TouchableOpacity
                key={cat}
                onPress={() => setCategory(cat)}
                style={[styles.catChip, category === cat && styles.catChipActive]}
              >
                <Text
                  style={[styles.catText, category === cat && { color: '#FFF', fontWeight: '700' }]}
                >
                  {cat}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </>
      )}

      <TouchableOpacity
        onPress={handleSave}
        disabled={!canSave}
        style={[
          styles.submitBtn,
          { backgroundColor: type === 'expense' ? COLORS.rose : COLORS.emerald },
          !canSave && { opacity: 0.45 },
        ]}
      >
        <Text style={styles.submitText}>
          {type === 'expense' ? 'Simpan Pengeluaran' : 'Simpan Pemasukan'}
        </Text>
      </TouchableOpacity>
    </ModalShell>
  );
};

const styles = StyleSheet.create({
  switchRow: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  switchBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 9 },
  switchActive: { backgroundColor: COLORS.surface },
  switchText: { fontSize: 13, color: COLORS.textSecondary },
  label: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 6 },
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
    paddingVertical: 12,
    fontSize: 14,
    color: COLORS.textPrimary,
    marginBottom: 14,
  },
  catWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  catChipActive: { backgroundColor: COLORS.textPrimary, borderColor: COLORS.textPrimary },
  catText: { fontSize: 12, color: COLORS.textSecondary },
  submitBtn: { paddingVertical: 15, borderRadius: 14, alignItems: 'center', marginTop: 6 },
  submitText: { color: '#FFF', fontSize: 14, fontWeight: '700' },
});
