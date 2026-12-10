import React, { useEffect, useState } from 'react';
import { Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { COLORS } from '../constans/theme';
import { formatInputNumber, parseInputNumber } from '../utils/formatter';
import { ModalShell } from './ModalShell';

interface Props {
  visible: boolean;
  currentBudget: number;
  onClose: () => void;
  onSave: (amount: number) => void;
}

/** Pengganti Alert.prompt (yang hanya ada di iOS) agar jalan di semua platform. */
export const BudgetEditModal: React.FC<Props> = ({
  visible,
  currentBudget,
  onClose,
  onSave,
}) => {
  const [value, setValue] = useState('');

  useEffect(() => {
    if (visible) setValue(formatInputNumber(String(currentBudget)));
  }, [visible, currentBudget]);

  const num = parseInputNumber(value);

  return (
    <ModalShell visible={visible} title="Ubah Anggaran Bulanan" onClose={onClose}>
      <Text style={styles.desc}>Masukkan batas pengeluaran per bulan (Rp):</Text>
      <TextInput
        style={styles.input}
        keyboardType="number-pad"
        value={value}
        onChangeText={(v) => setValue(formatInputNumber(v))}
        autoFocus
        selectTextOnFocus
      />
      <TouchableOpacity
        disabled={num <= 0}
        onPress={() => {
          onSave(num);
          onClose();
        }}
        style={[styles.btn, num <= 0 && { opacity: 0.45 }]}
      >
        <Text style={styles.btnText}>Simpan</Text>
      </TouchableOpacity>
    </ModalShell>
  );
};

const styles = StyleSheet.create({
  desc: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 10 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 16,
  },
  btn: {
    backgroundColor: COLORS.textPrimary,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  btnText: { color: '#FFF', fontWeight: '700', fontSize: 14 },
});
