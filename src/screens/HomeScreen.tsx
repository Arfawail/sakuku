import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlertCircle, Cloud, LogIn, Plus, RefreshCw } from 'lucide-react-native';
import { COLORS, EXPENSE_CATEGORIES } from '../constans/theme';
import { useFinance } from '../context/FinanceContext';
import { useAuth } from '../context/AuthContext';
import { useLayout } from '../hooks/useLayout';
import { CategoryType, Transaction } from '../types/finance';
import { formatMonthLabel, getCurrentMonthKey } from '../utils/formatter';
import { BudgetCard } from '../components/BudgetCard';
import { CategoryChart } from '../components/CategoryChart';
import { TransactionItem } from '../components/TransactionItem';
import { AddTransactionModal } from '../components/AddTransactionModal';
import { BudgetEditModal } from '../components/BudgetEditModal';
import { AccountModal, Avatar } from '../components/AccountModal';

export const HomeScreen: React.FC = () => {
  const {
    transactions,
    monthlyBudget,
    syncStatus,
    syncError,
    pendingCount,
    addTransaction,
    deleteTransaction,
    updateBudget,
    syncNow,
  } = useFinance();
  const { user } = useAuth();
  const layout = useLayout();
  const insets = useSafeAreaInsets();
  const { isWide, gutter, maxContentWidth, chartSize, width } = layout;

  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isBudgetOpen, setIsBudgetOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [pulling, setPulling] = useState(false);

  const monthKey = getCurrentMonthKey();

  // Ringkasan hanya untuk BULAN BERJALAN (sesuai label "sisa anggaran bulan ini").
  const { totalIncome, totalExpense, categoryTotals } = useMemo(() => {
    let inc = 0;
    let exp = 0;
    const totals: Record<CategoryType, number> = {
      Makanan: 0, Tagihan: 0, Transportasi: 0, Belanja: 0, Tabungan: 0, Pemasukan: 0,
    };
    for (const t of transactions) {
      if (!t.date.startsWith(monthKey)) continue;
      if (t.type === 'income') {
        inc += t.amount;
      } else {
        exp += t.amount;
        totals[t.category] = (totals[t.category] || 0) + t.amount;
      }
    }
    return { totalIncome: inc, totalExpense: exp, categoryTotals: totals };
  }, [transactions, monthKey]);

  const filteredTransactions = useMemo(
    () =>
      selectedCategory === 'Semua'
        ? transactions
        : transactions.filter((t) => t.category === selectedCategory),
    [transactions, selectedCategory]
  );

  const onRefresh = useCallback(async () => {
    setPulling(true);
    await syncNow();
    setPulling(false);
  }, [syncNow]);

  const renderItem = useCallback(
    ({ item }: { item: Transaction }) => (
      <TransactionItem item={item} onDelete={deleteTransaction} />
    ),
    [deleteTransaction]
  );

  // ---------- potongan UI ----------
  const SummaryBlock = (
    <View style={styles.block}>
      <BudgetCard
        monthLabel={formatMonthLabel(monthKey)}
        monthlyBudget={monthlyBudget}
        totalIncome={totalIncome}
        totalExpense={totalExpense}
        onEditBudget={() => setIsBudgetOpen(true)}
      />
      <CategoryChart
        categoryTotals={categoryTotals}
        totalExpense={totalExpense}
        size={chartSize}
      />
    </View>
  );

  const HistoryHeader = (
    <View style={styles.historyHeaderWrap}>
      <Text style={styles.sectionTitle}>Riwayat Transaksi</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {['Semua', ...EXPENSE_CATEGORIES].map((cat) => {
          const active = selectedCategory === cat;
          return (
            <TouchableOpacity
              key={cat}
              onPress={() => setSelectedCategory(cat)}
              style={[styles.filterChip, active && styles.filterChipActive]}
            >
              <Text style={[styles.filterText, active && { color: '#FFF', fontWeight: '700' }]}>
                {cat}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );

  const Empty = (
    <View style={styles.emptyBox}>
      <Text style={styles.emptyText}>Belum ada transaksi tercatat.</Text>
    </View>
  );

  const listPadding = {
    paddingHorizontal: isWide ? 12 : gutter,
    paddingBottom: 110 + insets.bottom, // ruang untuk tombol Catat
  };

  const refreshControl = user ? (
    <RefreshControl refreshing={pulling} onRefresh={onRefresh} />
  ) : undefined;

  // ---------- status sinkron di header ----------
  const compactBadge = width < 380;
  const statusColor =
    syncStatus === 'error' ? COLORS.rose : syncStatus === 'connected' ? COLORS.emerald : COLORS.amber;
  const statusLabel =
    syncStatus === 'syncing'
      ? 'Sinkron…'
      : syncStatus === 'connected'
      ? pendingCount > 0 ? `${pendingCount} menunggu` : 'Tersinkron'
      : syncStatus === 'error'
      ? 'Gagal sinkron'
      : '';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <View style={[styles.headerInner, { maxWidth: maxContentWidth, paddingHorizontal: gutter }]}>
          <View style={{ flexShrink: 1 }}>
            <Text style={styles.headerSub}>SakuKu Mobile</Text>
            <Text style={styles.headerTitle} numberOfLines={1}>
              Ringkasan Keuangan
            </Text>
          </View>

          {user ? (
            <TouchableOpacity
              onPress={() => setIsAccountOpen(true)}
              style={[styles.accountBtn, { borderColor: statusColor + '55' }]}
              accessibilityLabel="Akun dan sinkronisasi"
            >
              <Avatar name={user.name ?? user.email} uri={user.photo} size={28} />
              {!compactBadge && (
                <>
                  {syncStatus === 'syncing' ? (
                    <RefreshCw size={13} color={statusColor} />
                  ) : syncStatus === 'error' ? (
                    <AlertCircle size={13} color={statusColor} />
                  ) : (
                    <Cloud size={13} color={statusColor} />
                  )}
                  <Text style={[styles.statusText, { color: statusColor }]}>{statusLabel}</Text>
                </>
              )}
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              onPress={() => setIsAccountOpen(true)}
              style={styles.loginBtn}
              accessibilityLabel="Masuk dengan Google"
            >
              <LogIn size={14} color="#FFF" />
              <Text style={styles.loginText}>{compactBadge ? 'Masuk' : 'Masuk Google'}</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {user && syncStatus === 'error' ? (
        <TouchableOpacity onPress={onRefresh} style={styles.errorBanner}>
          <AlertCircle size={14} color={COLORS.rose} />
          <Text style={styles.errorText} numberOfLines={2}>
            {syncError ?? 'Gagal sinkron'} • ketuk untuk coba lagi
          </Text>
        </TouchableOpacity>
      ) : null}

      <View style={[styles.body, { maxWidth: maxContentWidth }]}>
        {isWide ? (
          // Tablet / foldable / landscape: ringkasan kiri, riwayat kanan; masing-masing scroll sendiri.
          <View style={styles.twoCol}>
            <ScrollView
              style={styles.leftCol}
              contentContainerStyle={{
                paddingHorizontal: gutter,
                paddingBottom: 110 + insets.bottom,
              }}
              showsVerticalScrollIndicator={false}
            >
              {SummaryBlock}
            </ScrollView>
            <FlatList
              style={styles.rightCol}
              data={filteredTransactions}
              keyExtractor={(t) => t.id}
              renderItem={renderItem}
              ListHeaderComponent={HistoryHeader}
              ListEmptyComponent={Empty}
              contentContainerStyle={listPadding}
              showsVerticalScrollIndicator={false}
              refreshControl={refreshControl}
            />
          </View>
        ) : (
          // HP portrait: satu kolom.
          <FlatList
            data={filteredTransactions}
            keyExtractor={(t) => t.id}
            renderItem={renderItem}
            ListHeaderComponent={
              <>
                {SummaryBlock}
                {HistoryHeader}
              </>
            }
            ListEmptyComponent={Empty}
            contentContainerStyle={listPadding}
            showsVerticalScrollIndicator={false}
            refreshControl={refreshControl}
          />
        )}
      </View>

      <TouchableOpacity
        onPress={() => setIsAddOpen(true)}
        style={[
          styles.fab,
          { bottom: Math.max(insets.bottom, 12) + 12, right: Math.max(insets.right, 0) + gutter },
        ]}
        accessibilityLabel="Catat transaksi baru"
        activeOpacity={0.85}
      >
        <Plus size={20} color="#FFF" />
        <Text style={styles.fabText}>Catat</Text>
      </TouchableOpacity>

      <AddTransactionModal
        visible={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onSubmit={addTransaction}
      />
      <BudgetEditModal
        visible={isBudgetOpen}
        currentBudget={monthlyBudget}
        onClose={() => setIsBudgetOpen(false)}
        onSave={updateBudget}
      />
      <AccountModal visible={isAccountOpen} onClose={() => setIsAccountOpen(false)} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  header: {
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    alignItems: 'center',
  },
  headerInner: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  headerSub: { fontSize: 11, color: COLORS.textMuted, fontWeight: '600' },
  headerTitle: { fontSize: 18, fontWeight: '800', color: COLORS.textPrimary },
  accountBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
    paddingLeft: 4,
    paddingRight: 10,
    borderRadius: 999,
    borderWidth: 1,
    backgroundColor: COLORS.surface,
    minHeight: 40,
  },
  statusText: { fontSize: 11, fontWeight: '700' },
  loginBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    minHeight: 40,
    borderRadius: 999,
    backgroundColor: COLORS.textPrimary,
  },
  loginText: { color: '#FFF', fontSize: 12, fontWeight: '700' },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.roseLight,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  errorText: { flex: 1, fontSize: 11, color: COLORS.rose, fontWeight: '600' },
  body: { flex: 1, width: '100%', alignSelf: 'center' },
  twoCol: { flex: 1, flexDirection: 'row', paddingTop: 16 },
  leftCol: { flex: 5 },
  rightCol: { flex: 6 },
  block: { gap: 16, paddingTop: 16 },
  historyHeaderWrap: { marginTop: 20, marginBottom: 12, gap: 10 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary },
  filterRow: { gap: 8, paddingRight: 8 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterChipActive: { backgroundColor: COLORS.textPrimary, borderColor: COLORS.textPrimary },
  filterText: { fontSize: 12, color: COLORS.textSecondary },
  emptyBox: {
    backgroundColor: COLORS.surface,
    padding: 28,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyText: { fontSize: 13, color: COLORS.textMuted },
  fab: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.textPrimary,
    paddingHorizontal: 20,
    minHeight: 52,
    borderRadius: 999,
    elevation: 6,
    shadowColor: '#0F172A',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  fabText: { color: '#FFF', fontSize: 14, fontWeight: '700' },
});
