import { useCallback, useEffect, useState } from 'react';
import type {
  AppState,
  CreditDirection,
  CreditEntry,
  Expense,
  ExpenseSection,
  ExtraIncome,
  SectionIcon,
  Subscription,
  SubscriptionCycle,
} from '../types';
import { generateId, getCreditStats, getTodayISO, monthKeyFromISO } from '../utils/format';

const STORAGE_KEY = 'mihfadati_wallet_state_v1';

export const DEFAULT_SECTIONS: ExpenseSection[] = [
  { id: 'home', name: 'المنزل', icon: 'home', builtIn: true, createdAt: '2026-01-01T00:00:00.000Z' },
  { id: 'wife', name: 'الزوجة', icon: 'heart', builtIn: true, createdAt: '2026-01-01T00:00:00.000Z' },
  { id: 'personal', name: 'شخصي وعام', icon: 'wallet', builtIn: true, createdAt: '2026-01-01T00:00:00.000Z' },
];

export function createInitialState(): AppState {
  return {
    version: 1,
    defaultSalary: 0,
    monthlySalaries: {},
    currency: 'د.م.',
    pinCode: null,
    sections: DEFAULT_SECTIONS,
    expenses: [],
    extraIncomes: [],
    subscriptions: [],
    credits: [],
  };
}

function normalizeState(raw: unknown): AppState {
  const base = createInitialState();
  if (!raw || typeof raw !== 'object') return base;
  const data = raw as Partial<AppState>;

  const savedSections = Array.isArray(data.sections) ? data.sections : [];
  const sectionMap = new Map<string, ExpenseSection>();
  for (const def of DEFAULT_SECTIONS) sectionMap.set(def.id, def);
  for (const sec of savedSections) {
    if (sec && typeof sec.id === 'string' && typeof sec.name === 'string') {
      sectionMap.set(sec.id, {
        ...sec,
        builtIn: DEFAULT_SECTIONS.some((d) => d.id === sec.id) || sec.builtIn,
      });
    }
  }

  return {
    version: 1,
    defaultSalary: typeof data.defaultSalary === 'number' && Number.isFinite(data.defaultSalary) ? data.defaultSalary : 0,
    monthlySalaries:
      data.monthlySalaries && typeof data.monthlySalaries === 'object' ? { ...data.monthlySalaries } : {},
    currency: typeof data.currency === 'string' && data.currency.trim() ? data.currency : 'د.م.',
    pinCode: typeof data.pinCode === 'string' && /^\d{4}$/.test(data.pinCode) ? data.pinCode : null,
    sections: Array.from(sectionMap.values()),
    expenses: Array.isArray(data.expenses) ? data.expenses : [],
    extraIncomes: Array.isArray(data.extraIncomes) ? data.extraIncomes : [],
    subscriptions: Array.isArray(data.subscriptions) ? data.subscriptions : [],
    credits: Array.isArray(data.credits) ? data.credits : [],
  };
}

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    return normalizeState(JSON.parse(raw));
  } catch {
    return createInitialState();
  }
}

export function useWalletStore() {
  const [state, setState] = useState<AppState>(() => loadState());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [state]);

  useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.storage && typeof navigator.storage.persist === 'function') {
      navigator.storage.persist().catch(() => {});
    }
  }, []);

  const getSalaryForMonth = useCallback(
    (monthKey: string): number => {
      if (Object.prototype.hasOwnProperty.call(state.monthlySalaries, monthKey)) {
        return state.monthlySalaries[monthKey];
      }
      return state.defaultSalary;
    },
    [state.defaultSalary, state.monthlySalaries]
  );

  const setSalaryForMonth = useCallback((monthKey: string, amount: number, updateDefault = true) => {
    const clean = Math.max(0, Math.round(amount * 100) / 100);
    setState((prev) => ({
      ...prev,
      defaultSalary: updateDefault || prev.defaultSalary === 0 ? clean : prev.defaultSalary,
      monthlySalaries: {
        ...prev.monthlySalaries,
        [monthKey]: clean,
      },
    }));
  }, []);

  const addExtraIncome = useCallback((input: { title: string; amount: number; date: string }) => {
    const item: ExtraIncome = {
      id: generateId(),
      title: input.title.trim() || 'دخل إضافي',
      amount: Math.max(0, Math.round(input.amount * 100) / 100),
      date: input.date || getTodayISO(),
      monthKey: monthKeyFromISO(input.date || getTodayISO()),
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, extraIncomes: [item, ...prev.extraIncomes] }));
  }, []);

  const deleteExtraIncome = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      extraIncomes: prev.extraIncomes.filter((i) => i.id !== id),
    }));
  }, []);

  const addSection = useCallback((name: string, icon: SectionIcon) => {
    const section: ExpenseSection = {
      id: `sec_${generateId()}`,
      name: name.trim(),
      icon,
      builtIn: false,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, sections: [...prev.sections, section] }));
    return section;
  }, []);

  const deleteSection = useCallback((sectionId: string) => {
    setState((prev) => {
      const target = prev.sections.find((s) => s.id === sectionId);
      if (!target || target.builtIn) return prev;
      return {
        ...prev,
        sections: prev.sections.filter((s) => s.id !== sectionId),
        expenses: prev.expenses.map((e) => (e.sectionId === sectionId ? { ...e, sectionId: 'personal' } : e)),
      };
    });
  }, []);

  const addExpense = useCallback(
    (input: { sectionId: string; title: string; amount: number; date: string; note?: string }) => {
      const date = input.date || getTodayISO();
      const expense: Expense = {
        id: generateId(),
        sectionId: input.sectionId,
        title: input.title.trim(),
        amount: Math.max(0, Math.round(input.amount * 100) / 100),
        date,
        monthKey: monthKeyFromISO(date),
        note: input.note?.trim() || undefined,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, expenses: [expense, ...prev.expenses] }));
      return expense;
    },
    []
  );

  const updateExpense = useCallback(
    (id: string, input: { sectionId: string; title: string; amount: number; date: string; note?: string }) => {
      const date = input.date || getTodayISO();
      setState((prev) => ({
        ...prev,
        expenses: prev.expenses.map((e) =>
          e.id === id
            ? {
                ...e,
                sectionId: input.sectionId,
                title: input.title.trim(),
                amount: Math.max(0, Math.round(input.amount * 100) / 100),
                date,
                monthKey: monthKeyFromISO(date),
                note: input.note?.trim() || undefined,
              }
            : e
        ),
      }));
    },
    []
  );

  const deleteExpense = useCallback((id: string) => {
    setState((prev) => ({ ...prev, expenses: prev.expenses.filter((e) => e.id !== id) }));
  }, []);

  const addSubscription = useCallback(
    (input: { name: string; amount: number; cycle: SubscriptionCycle; startDate: string; note?: string }) => {
      const sub: Subscription = {
        id: generateId(),
        name: input.name.trim(),
        amount: Math.max(0, Math.round(input.amount * 100) / 100),
        cycle: input.cycle,
        startDate: input.startDate || getTodayISO(),
        active: true,
        note: input.note?.trim() || undefined,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, subscriptions: [sub, ...prev.subscriptions] }));
      return sub;
    },
    []
  );

  const updateSubscription = useCallback(
    (
      id: string,
      input: { name: string; amount: number; cycle: SubscriptionCycle; startDate: string; note?: string }
    ) => {
      setState((prev) => ({
        ...prev,
        subscriptions: prev.subscriptions.map((s) =>
          s.id === id
            ? {
                ...s,
                name: input.name.trim(),
                amount: Math.max(0, Math.round(input.amount * 100) / 100),
                cycle: input.cycle,
                startDate: input.startDate || getTodayISO(),
                note: input.note?.trim() || undefined,
              }
            : s
        ),
      }));
    },
    []
  );

  const toggleSubscription = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      subscriptions: prev.subscriptions.map((s) => (s.id === id ? { ...s, active: !s.active } : s)),
    }));
  }, []);

  const deleteSubscription = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      subscriptions: prev.subscriptions.filter((s) => s.id !== id),
    }));
  }, []);

  const addCredit = useCallback(
    (input: { personName: string; direction: CreditDirection; amount: number; date: string; note?: string }) => {
      const entry: CreditEntry = {
        id: generateId(),
        personName: input.personName.trim(),
        direction: input.direction,
        initialAmount: Math.max(0, Math.round(input.amount * 100) / 100),
        date: input.date || getTodayISO(),
        note: input.note?.trim() || undefined,
        transactions: [],
        settled: false,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, credits: [entry, ...prev.credits] }));
      return entry;
    },
    []
  );

  const updateCredit = useCallback(
    (
      id: string,
      input: { personName: string; direction: CreditDirection; initialAmount: number; date: string; note?: string }
    ) => {
      setState((prev) => ({
        ...prev,
        credits: prev.credits.map((c) => {
          if (c.id !== id) return c;
          const updated: CreditEntry = {
            ...c,
            personName: input.personName.trim(),
            direction: input.direction,
            initialAmount: Math.max(0, Math.round(input.initialAmount * 100) / 100),
            date: input.date || c.date,
            note: input.note?.trim() || undefined,
          };
          const stats = getCreditStats({ ...updated, settled: false });
          return {
            ...updated,
            settled: stats.remaining <= 0,
            settledAt: stats.remaining <= 0 ? updated.settledAt || new Date().toISOString() : undefined,
          };
        }),
      }));
    },
    []
  );

  const addCreditTransaction = useCallback(
    (creditId: string, input: { amount: number; type: 'payment' | 'addition'; date?: string; note?: string }) => {
      const cleanAmt = Math.max(0, Math.round(input.amount * 100) / 100);
      if (cleanAmt <= 0) return;

      setState((prev) => ({
        ...prev,
        credits: prev.credits.map((c) => {
          if (c.id !== creditId) return c;
          const tx = {
            id: generateId(),
            amount: cleanAmt,
            type: input.type,
            date: input.date || getTodayISO(),
            note: input.note?.trim() || undefined,
          };
          const nextEntry: CreditEntry = {
            ...c,
            transactions: [tx, ...c.transactions],
            settled: false,
            settledAt: undefined,
          };
          const stats = getCreditStats(nextEntry);
          const isNowSettled = stats.remaining <= 0;
          return {
            ...nextEntry,
            settled: isNowSettled,
            settledAt: isNowSettled ? new Date().toISOString() : undefined,
          };
        }),
      }));
    },
    []
  );

  const settleCredit = useCallback((creditId: string) => {
    setState((prev) => ({
      ...prev,
      credits: prev.credits.map((c) => {
        if (c.id !== creditId || c.settled) return c;
        const stats = getCreditStats(c);
        const transactions =
          stats.remaining > 0
            ? [
                {
                  id: generateId(),
                  amount: stats.remaining,
                  type: 'payment' as const,
                  date: getTodayISO(),
                  note: 'تصفية كاملة',
                },
                ...c.transactions,
              ]
            : c.transactions;
        return {
          ...c,
          transactions,
          settled: true,
          settledAt: new Date().toISOString(),
        };
      }),
    }));
  }, []);

  const reopenCredit = useCallback((creditId: string) => {
    setState((prev) => ({
      ...prev,
      credits: prev.credits.map((c) => {
        if (c.id !== creditId) return c;
        // Remove the last auto-settlement payment if present so balance reopens naturally
        const [first, ...rest] = c.transactions;
        const transactions = first && first.note === 'تصفية كاملة' ? rest : c.transactions;
        return {
          ...c,
          transactions,
          settled: false,
          settledAt: undefined,
        };
      }),
    }));
  }, []);

  const deleteCredit = useCallback((id: string) => {
    setState((prev) => ({ ...prev, credits: prev.credits.filter((c) => c.id !== id) }));
  }, []);

  const setCurrency = useCallback((currency: string) => {
    const clean = currency.trim() || 'د.م.';
    setState((prev) => ({ ...prev, currency: clean }));
  }, []);

  const setPinCode = useCallback((pin: string | null) => {
    setState((prev) => ({ ...prev, pinCode: pin }));
  }, []);

  const exportBackupJson = useCallback((): string => {
    return JSON.stringify(state, null, 2);
  }, [state]);

  const importBackupJson = useCallback((jsonText: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(jsonText);
      if (!parsed || typeof parsed !== 'object') {
        return { ok: false, error: 'الملف غير صالح' };
      }
      const normalized = normalizeState(parsed);
      setState(normalized);
      return { ok: true };
    } catch {
      return { ok: false, error: 'تعذر قراءة ملف النسخة الاحتياطية' };
    }
  }, []);

  const resetAllData = useCallback(() => {
    const clean = createInitialState();
    setState(clean);
  }, []);

  return {
    state,
    getSalaryForMonth,
    setSalaryForMonth,
    addExtraIncome,
    deleteExtraIncome,
    addSection,
    deleteSection,
    addExpense,
    updateExpense,
    deleteExpense,
    addSubscription,
    updateSubscription,
    toggleSubscription,
    deleteSubscription,
    addCredit,
    updateCredit,
    addCreditTransaction,
    settleCredit,
    reopenCredit,
    deleteCredit,
    setCurrency,
    setPinCode,
    exportBackupJson,
    importBackupJson,
    resetAllData,
  };
}
