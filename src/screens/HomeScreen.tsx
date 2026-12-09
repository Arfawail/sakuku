import React, { useMemo, useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { Plus, Cloud, CloudOff, RefreshCw } from 'lucide-react-native';
import { COLORS, EXPENSE_CATEGORIES } from '../constans/theme';
import { useFinance } from '../context/FinanceContext';
import { CategoryType } from '../types/finance';
import { BudgetCard } from '../components/BudgetCard';
import { CategoryChart } from '../components/CategoryChart';
import { TransactionItem } from '../components/TransactionItem';
import { AddTransactionModal } from '../components/AddTransactionModal';
import { SheetConfigModal } from '../components/SheetConfigModal';

export const HomeScreen: React.FC = () => {
  const {
    transactions,
    monthlyBudget,
    scriptUrl,
    syncStatus,
    addTransaction,
    deleteTransaction,
    updateBudget,
    configureScriptUrl,
    syncNow,
  } = useFinance();

  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  const { totalIncome, totalExpense, categoryTotals } = useMemo(() => {
    let inc = 0;
    let exp = 0;
    const totals: Record<CategoryType, number> = {
      Makanan: 0,
      Tagihan: 0,
      Transportasi: 0,
      Belanja: 0,
      Tabungan: 0,
      Pemasukan: 0,
    };

    transactions.forEach((t) => {
      if (t.type === 'income') {
        inc += t.amount;
      } else {
        exp += t.amount;
        totals[t.category] = (totals[t.category] || 0) + t.amount;
      }
    });

    return { totalIncome: inc, totalExpense: exp, categoryTotals: totals };
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    if (selectedCategory === 'Semua') return transactions;
    return transactions.filter((t) => t.category === selectedCategory);
  }, [transactions, selectedCategory]);

  const handleEditBudgetPrompt = () => {
    Alert.prompt(
      'Ubah Anggaran Bulanan',
      'Masukkan target batas pengeluaran baru (Rp):',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Simpan',
          onPress: (val) => {
            const num = Number(val?.replace(/[^0-9]/g, ''));
            if (num > 0) updateBudget(num);
          },
        },
      ],
      'plain-text',
      String(monthlyBudget)
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerSub}>SakuKu Mobile</Text>
          <Text style={styles.headerTitle}>Ringkasan Keuangan</Text>
        </View>

        <TouchableOpacity
          onPress={() => setIsSheetOpen(true)}
          style={[
            styles.syncBadge,
            {
              backgroundColor:
                syncStatus === 'connected' ? COLORS.emeraldLight : '#F1F5F9',
            },
          ]}
        >
          {syncStatus === 'syncing' ? (
            <RefreshCw size={14} color={COLORS.emerald} />
          ) : syncStatus === 'connected' ? (
            <Cloud size={14} color={COLORS.emerald} />
          ) : (
            <CloudOff size={14} color={COLORS.textSecondary} />
          )}
          <Text
            style={[
              styles.syncText,
              {
                color:
                  syncStatus === 'connected'
                    ? COLORS.emerald
                    : COLORS.textSecondary,
              },
            ]}
          >
            {syncStatus === 'connected'
              ? 'Sheet Aktif'
              : syncStatus === 'syncing'
              ? 'Sinkron...'
              : 'Lokal'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <BudgetCard
          monthlyBudget={monthlyBudget}
          totalIncome={totalIncome}
          totalExpense={totalExpense}
          onEditBudget={handleEditBudgetPrompt}
        />

        {/* Tombol Cepat + Tambah Pengeluaran */}
        <TouchableOpacity
          onPress={() => setIsAddOpen(true)}
          style={styles.addBtn}
        >
          <Plus size={20} color={COLORS.rose} />
          <Text style={styles.addBtnText}>Tambah Pengeluaran</Text>
        </TouchableOpacity>

        <CategoryChart
          categoryTotals={categoryTotals}
          totalExpense={totalExpense}
        />

        {/* Filter Kategori */}
        <View style={styles.historyHeader}>
          <Text style={styles.sectionTitle}>Riwayat Transaksi</Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterRow}
        >
          {['Semua', ...EXPENSE_CATEGORIES].map((cat) => (
            <TouchableOpacity
              key={cat}
              onPress={() => setSelectedCategory(cat)}
              style={[
                styles.filterChip,
                selectedCategory === cat && styles.filterChipActive,
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  selectedCategory === cat && { color: '#FFF', fontWeight: '700' },
                ]}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Daftar Transaksi */}
        {filteredTransactions.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>Belum ada transaksi tercatat.</Text>
          </View>
        ) : (
          filteredTransactions.map((item) => (
            <TransactionItem
              key={item.id}
              item={item}
              onDelete={deleteTransaction}
            />
          ))
        )}
      </ScrollView>

      <AddTransactionModal
        visible={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onSubmit={addTransaction}
      />

      <SheetConfigModal
        visible={isSheetOpen}
        currentUrl={scriptUrl}
        onClose={() => setIsSheetOpen(false)}
        onSaveUrl={configureScriptUrl}
        onSyncNow={syncNow}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerSub: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  syncBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  syncText: {
    fontSize: 11,
    fontWeight: '700',
  },
  scrollContent: {
    padding: 18,
    gap: 16,
    paddingBottom: 40,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.textPrimary,
    paddingVertical: 15,
    borderRadius: 16,
    gap: 8,
  },
  addBtnText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '700',
  },
  historyHeader: {
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  filterRow: {
    marginBottom: 4,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
  },
  filterChipActive: {
    backgroundColor: COLORS.textPrimary,
    borderColor: COLORS.textPrimary,
  },
  filterText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  emptyBox: {
    backgroundColor: COLORS.surface,
    padding: 28,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyText: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
});