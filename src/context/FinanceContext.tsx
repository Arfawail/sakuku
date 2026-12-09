import React, { createContext, useContext, useEffect, useState } from 'react';
import { SyncStatus, Transaction } from '../types/finance';
import { storageService } from '../services/storageService';
import { googleSheetService } from '../services/googleSheetService';

interface FinanceContextType {
  transactions: Transaction[];
  monthlyBudget: number;
  scriptUrl: string;
  syncStatus: SyncStatus;
  addTransaction: (tx: Omit<Transaction, 'id'>) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  updateBudget: (newBudget: number) => Promise<void>;
  configureScriptUrl: (url: string) => Promise<void>;
  syncNow: () => Promise<void>;
}

const FinanceContext = createContext<FinanceContextType | undefined>(undefined);

export const FinanceProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [monthlyBudget, setMonthlyBudget] = useState<number>(7500000);
  const [scriptUrl, setScriptUrl] = useState<string>('');
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local');

  // Load initial local data & sync if URL exists
  useEffect(() => {
    (async () => {
      const [localTx, localBudget, savedUrl] = await Promise.all([
        storageService.getTransactions(),
        storageService.getBudget(),
        storageService.getScriptUrl(),
      ]);

      setTransactions(localTx);
      setMonthlyBudget(localBudget);
      setScriptUrl(savedUrl);

      if (savedUrl) {
        await pullFromSheet(savedUrl);
      }
    })();
  }, []);

  const pullFromSheet = async (url: string) => {
    try {
      setSyncStatus('syncing');
      const res = await googleSheetService.fetchAll(url);
      if (res.status === 'ok') {
        if (typeof res.budget === 'number') {
          setMonthlyBudget(res.budget);
          await storageService.saveBudget(res.budget);
        }
        if (Array.isArray(res.transactions)) {
          const formatted = res.transactions.map((t) => ({
            ...t,
            id: String(t.id),
            amount: Number(t.amount),
          }));
          setTransactions(formatted);
          await storageService.saveTransactions(formatted);
        }
        setSyncStatus('connected');
      } else {
        setSyncStatus('error');
      }
    } catch {
      setSyncStatus('error');
    }
  };

  const syncNow = async () => {
    if (!scriptUrl) return;
    await pullFromSheet(scriptUrl);
  };

  const configureScriptUrl = async (url: string) => {
    const clean = url.trim();
    setScriptUrl(clean);
    await storageService.saveScriptUrl(clean);
    if (clean) {
      await pullFromSheet(clean);
    } else {
      setSyncStatus('local');
    }
  };

  const addTransaction = async (txInput: Omit<Transaction, 'id'>) => {
    const newTx: Transaction = { ...txInput, id: String(Date.now()) };
    const updated = [newTx, ...transactions];

    // Optimistic UI update + simpan lokal
    setTransactions(updated);
    await storageService.saveTransactions(updated);

    if (scriptUrl) {
      try {
        setSyncStatus('syncing');
        await googleSheetService.postAction(scriptUrl, {
          action: 'add',
          transaction: newTx,
        });
        setSyncStatus('connected');
      } catch {
        setSyncStatus('error');
      }
    }
  };

  const deleteTransaction = async (id: string) => {
    const updated = transactions.filter((t) => t.id !== id);
    setTransactions(updated);
    await storageService.saveTransactions(updated);

    if (scriptUrl) {
      try {
        setSyncStatus('syncing');
        await googleSheetService.postAction(scriptUrl, {
          action: 'delete',
          id,
        });
        setSyncStatus('connected');
      } catch {
        setSyncStatus('error');
      }
    }
  };

  const updateBudget = async (newBudget: number) => {
    setMonthlyBudget(newBudget);
    await storageService.saveBudget(newBudget);

    if (scriptUrl) {
      try {
        setSyncStatus('syncing');
        await googleSheetService.postAction(scriptUrl, {
          action: 'updateBudget',
          budget: newBudget,
        });
        setSyncStatus('connected');
      } catch {
        setSyncStatus('error');
      }
    }
  };

  return (
    <FinanceContext.Provider
      value={{
        transactions,
        monthlyBudget,
        scriptUrl,
        syncStatus,
        addTransaction,
        deleteTransaction,
        updateBudget,
        configureScriptUrl,
        syncNow,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
};

export const useFinance = () => {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error('useFinance must be used inside FinanceProvider');
  return ctx;
};