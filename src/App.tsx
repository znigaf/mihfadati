import { useCallback, useEffect, useState } from 'react';
import { Calculator, LayoutGrid, Repeat, Settings, Users, Wallet } from 'lucide-react';
import type { CreditDirection, CreditEntry, Expense, Subscription, TabId } from './types';
import { useWalletStore } from './store/useWalletStore';
import { getMonthKey, getTodayISO, shiftMonthKey } from './utils/format';
import { WalletOverview } from './components/WalletOverview';
import { SectionsView } from './components/SectionsView';
import { SubscriptionsView } from './components/SubscriptionsView';
import { CreditsView } from './components/CreditsView';
import { CalculatorSheet } from './components/CalculatorSheet';
import {
  CreditDetailSheet,
  CreditFormSheet,
  ExpenseFormSheet,
  InstallGuideSheet,
  PinLockOverlay,
  SalarySheet,
  SettingsSheet,
  SubscriptionFormSheet,
} from './components/Modals';

function isRunningStandalone(): boolean {
  if (typeof window === 'undefined') return true;
  const mq = window.matchMedia?.('(display-mode: standalone)')?.matches;
  const iosStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return Boolean(mq || iosStandalone);
}

export default function App() {
  const store = useWalletStore();
  const { state } = store;

  const [activeTab, setActiveTab] = useState<TabId>('wallet');
  const [monthKey, setMonthKey] = useState<string>(() => getMonthKey());
  const [activeSectionId, setActiveSectionId] = useState<string>('home');
  const [creditDirection, setCreditDirection] = useState<CreditDirection>('owe_them');

  // Lock state
  const [unlocked, setUnlocked] = useState<boolean>(() => !state.pinCode);

  // Sheets & Modals
  const [showCalculator, setShowCalculator] = useState(false);
  const [showSalarySheet, setShowSalarySheet] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [installHintDismissed, setInstallHintDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('mihfadati_install_hint_dismissed') === '1' || isRunningStandalone();
    } catch {
      return true;
    }
  });

  // Expense Form state
  const [expenseSheetOpen, setExpenseSheetOpen] = useState(false);
  const [expenseInitialSection, setExpenseInitialSection] = useState('home');
  const [expenseInitialAmount, setExpenseInitialAmount] = useState<number | null>(null);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  // Subscription Form state
  const [subSheetOpen, setSubSheetOpen] = useState(false);
  const [editingSub, setEditingSub] = useState<Subscription | null>(null);

  // Credit Form & Detail state
  const [creditSheetOpen, setCreditSheetOpen] = useState(false);
  const [creditInitialDir, setCreditInitialDir] = useState<CreditDirection>('owe_them');
  const [creditInitialAmount, setCreditInitialAmount] = useState<number | null>(null);
  const [editingCredit, setEditingCredit] = useState<CreditEntry | null>(null);
  const [selectedCreditId, setSelectedCreditId] = useState<string | null>(null);

  // Toast
  const [toast, setToast] = useState<string | null>(null);
  const notify = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  // Keep activeSectionId valid if custom section was deleted
  useEffect(() => {
    if (!state.sections.some((s) => s.id === activeSectionId)) {
      setActiveSectionId(state.sections[0]?.id ?? 'home');
    }
  }, [state.sections, activeSectionId]);

  const currentSalary = store.getSalaryForMonth(monthKey);
  const monthExtraTotal = state.extraIncomes
    .filter((i) => i.monthKey === monthKey)
    .reduce((s, i) => s + i.amount, 0);
  const totalMonthlyIncome = currentSalary + monthExtraTotal;

  const selectedCredit = selectedCreditId ? state.credits.find((c) => c.id === selectedCreditId) ?? null : null;

  const handleOpenAddExpense = (sectionId = activeSectionId, prefillAmount: number | null = null) => {
    setEditingExpense(null);
    setExpenseInitialSection(sectionId);
    setExpenseInitialAmount(prefillAmount);
    setExpenseSheetOpen(true);
  };

  const handleOpenAddCredit = (dir: CreditDirection = creditDirection, prefillAmount: number | null = null) => {
    setEditingCredit(null);
    setCreditInitialDir(dir);
    setCreditInitialAmount(prefillAmount);
    setCreditSheetOpen(true);
  };

  const handleExportBackup = async () => {
    const json = store.exportBackupJson();
    const filename = `mihfadati-backup-${getTodayISO()}.json`;

    try {
      const file = new File([json], filename, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'نسخة احتياطية — محفظتي' });
        notify('تم تجهيز النسخة الاحتياطية');
        return;
      }
    } catch {
      // Fallback to download
    }

    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    notify('تم تحميل النسخة الاحتياطية');
  };

  const dismissInstallHint = () => {
    setInstallHintDismissed(true);
    try {
      localStorage.setItem('mihfadati_install_hint_dismissed', '1');
    } catch {
      // ignore
    }
  };

  if (state.pinCode && !unlocked) {
    return <PinLockOverlay expectedPin={state.pinCode} onUnlock={() => setUnlocked(true)} />;
  }

  return (
    <div className="app-shell">
      {toast && <div className="toast">{toast}</div>}

      {/* Top Sticky Header */}
      <header className="top-header">
        <div className="brand-mark">
          <div className="brand-logo" aria-hidden="true">
            <Wallet size={17} strokeWidth={2.1} />
          </div>
          <div>
            <div className="brand-title">محفظتي</div>
            <div className="brand-sub">
              {activeTab === 'wallet' && 'الملخص والنسب'}
              {activeTab === 'sections' && 'المنزل • الزوجة • الأقسام'}
              {activeTab === 'subscriptions' && 'الاشتراكات الدورية'}
              {activeTab === 'credits' && 'الكريديات والسلف'}
            </div>
          </div>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="icon-btn highlight"
            onClick={() => setShowCalculator(true)}
            aria-label="الحاسبة"
            title="الحاسبة"
          >
            <Calculator size={18} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setShowSettings(true)}
            aria-label="الإعدادات"
            title="الإعدادات"
          >
            <Settings size={18} />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="main-content">
        {activeTab === 'wallet' && (
          <WalletOverview
            monthKey={monthKey}
            onShiftMonth={(d) => setMonthKey((k) => shiftMonthKey(k, d))}
            salary={currentSalary}
            extraIncomes={state.extraIncomes}
            currency={state.currency}
            sections={state.sections}
            expenses={state.expenses}
            subscriptions={state.subscriptions}
            credits={state.credits}
            showInstallHint={!installHintDismissed}
            onDismissInstallHint={dismissInstallHint}
            onOpenInstallGuide={() => setShowInstallGuide(true)}
            onEditSalary={() => setShowSalarySheet(true)}
            onQuickAddExpense={() => handleOpenAddExpense('home')}
            onOpenCalculator={() => setShowCalculator(true)}
            onSelectSection={(secId) => {
              setActiveSectionId(secId);
              setActiveTab('sections');
            }}
            onGoSubscriptions={() => setActiveTab('subscriptions')}
            onGoCredits={(dir) => {
              setCreditDirection(dir);
              setActiveTab('credits');
            }}
          />
        )}

        {activeTab === 'sections' && (
          <SectionsView
            monthKey={monthKey}
            onShiftMonth={(d) => setMonthKey((k) => shiftMonthKey(k, d))}
            salary={currentSalary}
            extraIncomes={state.extraIncomes}
            currency={state.currency}
            sections={state.sections}
            activeSectionId={activeSectionId}
            onSelectSection={setActiveSectionId}
            expenses={state.expenses}
            onAddExpense={(secId) => handleOpenAddExpense(secId)}
            onEditExpense={(exp) => {
              setEditingExpense(exp);
              setExpenseInitialSection(exp.sectionId);
              setExpenseInitialAmount(null);
              setExpenseSheetOpen(true);
            }}
            onCreateSection={(name, icon) => {
              const created = store.addSection(name, icon);
              setActiveSectionId(created.id);
              notify(`تم إنشاء قسم «${created.name}»`);
            }}
            onDeleteSection={(secId) => {
              store.deleteSection(secId);
              notify('تم حذف القسم');
            }}
          />
        )}

        {activeTab === 'subscriptions' && (
          <SubscriptionsView
            subscriptions={state.subscriptions}
            monthlyIncome={totalMonthlyIncome}
            currency={state.currency}
            onAddSubscription={() => {
              setEditingSub(null);
              setSubSheetOpen(true);
            }}
            onEditSubscription={(sub) => {
              setEditingSub(sub);
              setSubSheetOpen(true);
            }}
          />
        )}

        {activeTab === 'credits' && (
          <CreditsView
            credits={state.credits}
            currency={state.currency}
            direction={creditDirection}
            onChangeDirection={setCreditDirection}
            onAddCredit={(dir) => handleOpenAddCredit(dir)}
            onOpenCreditDetail={(c) => setSelectedCreditId(c.id)}
            onQuickSettle={(id) => {
              store.settleCredit(id);
              notify('تم تصفية الكريدي بالكامل');
            }}
          />
        )}
      </main>

      {/* Bottom Tab Bar */}
      <nav className="bottom-nav" aria-label="التنقل الرئيسي">
        <button
          type="button"
          className={`nav-item ${activeTab === 'wallet' ? 'active' : ''}`}
          onClick={() => setActiveTab('wallet')}
        >
          <span className="nav-icon-wrap">
            <Wallet size={20} strokeWidth={activeTab === 'wallet' ? 2.2 : 1.8} />
          </span>
          <span>المحفظة</span>
        </button>

        <button
          type="button"
          className={`nav-item ${activeTab === 'sections' ? 'active' : ''}`}
          onClick={() => setActiveTab('sections')}
        >
          <span className="nav-icon-wrap">
            <LayoutGrid size={20} strokeWidth={activeTab === 'sections' ? 2.2 : 1.8} />
          </span>
          <span>الأقسام</span>
        </button>

        <button
          type="button"
          className={`nav-item ${activeTab === 'subscriptions' ? 'active' : ''}`}
          onClick={() => setActiveTab('subscriptions')}
        >
          <span className="nav-icon-wrap">
            <Repeat size={20} strokeWidth={activeTab === 'subscriptions' ? 2.2 : 1.8} />
          </span>
          <span>الاشتراكات</span>
        </button>

        <button
          type="button"
          className={`nav-item ${activeTab === 'credits' ? 'active' : ''}`}
          onClick={() => setActiveTab('credits')}
        >
          <span className="nav-icon-wrap">
            <Users size={20} strokeWidth={activeTab === 'credits' ? 2.2 : 1.8} />
          </span>
          <span>الكريديات</span>
        </button>
      </nav>

      {/* ==================== SHEETS & MODALS ==================== */}
      <CalculatorSheet
        open={showCalculator}
        onClose={() => setShowCalculator(false)}
        monthlyIncome={totalMonthlyIncome}
        currency={state.currency}
        onSaveAsExpense={(amt) => handleOpenAddExpense(activeSectionId, amt)}
        onSaveAsCredit={(amt) => handleOpenAddCredit(creditDirection, amt)}
      />

      <SalarySheet
        open={showSalarySheet}
        onClose={() => setShowSalarySheet(false)}
        monthKey={monthKey}
        currentSalary={currentSalary}
        extraIncomes={state.extraIncomes}
        currency={state.currency}
        onSaveSalary={(amt, asDefault) => {
          store.setSalaryForMonth(monthKey, amt, asDefault);
          notify('تم تحديث الشهرية');
        }}
        onAddExtraIncome={(input) => {
          store.addExtraIncome(input);
          notify('تمت إضافة الدخل الإضافي');
        }}
        onDeleteExtraIncome={(id) => {
          store.deleteExtraIncome(id);
          notify('تم الحذف');
        }}
      />

      <ExpenseFormSheet
        open={expenseSheetOpen}
        onClose={() => setExpenseSheetOpen(false)}
        sections={state.sections}
        currency={state.currency}
        initialSectionId={expenseInitialSection}
        initialAmount={expenseInitialAmount}
        editingExpense={editingExpense}
        onSave={(input) => {
          if (editingExpense) {
            store.updateExpense(editingExpense.id, input);
            notify('تم تعديل المصروف');
          } else {
            store.addExpense(input);
            notify('تمت إضافة المصروف');
          }
        }}
        onDelete={(id) => {
          store.deleteExpense(id);
          notify('تم حذف المصروف');
        }}
      />

      <SubscriptionFormSheet
        open={subSheetOpen}
        onClose={() => setSubSheetOpen(false)}
        currency={state.currency}
        editingSub={editingSub}
        onSave={(input) => {
          if (editingSub) {
            store.updateSubscription(editingSub.id, input);
            notify('تم تحديث الاشتراك');
          } else {
            store.addSubscription(input);
            notify('تمت إضافة الاشتراك');
          }
        }}
        onToggleActive={(id) => {
          store.toggleSubscription(id);
          notify('تم تغيير حالة الاشتراك');
        }}
        onDelete={(id) => {
          store.deleteSubscription(id);
          notify('تم حذف الاشتراك');
        }}
      />

      <CreditFormSheet
        open={creditSheetOpen}
        onClose={() => setCreditSheetOpen(false)}
        currency={state.currency}
        initialDirection={creditInitialDir}
        initialAmount={creditInitialAmount}
        editingCredit={editingCredit}
        onSave={(input) => {
          if (editingCredit) {
            store.updateCredit(editingCredit.id, {
              personName: input.personName,
              direction: input.direction,
              initialAmount: input.amount,
              date: input.date,
              note: input.note,
            });
            notify('تم تعديل الكريدي');
          } else {
            store.addCredit(input);
            setCreditDirection(input.direction);
            notify('تم تسجيل الكريدي');
          }
        }}
      />

      <CreditDetailSheet
        credit={selectedCredit}
        onClose={() => setSelectedCreditId(null)}
        currency={state.currency}
        onAddTransaction={(id, tx) => {
          store.addCreditTransaction(id, tx);
          notify(tx.type === 'payment' ? 'تم تسجيل الدفعة' : 'تمت إضافة المبلغ');
        }}
        onSettle={(id) => {
          store.settleCredit(id);
          notify('تم تصفية الكريدي بالكامل');
        }}
        onReopen={(id) => {
          store.reopenCredit(id);
          notify('تمت إعادة فتح الكريدي');
        }}
        onEdit={(c) => {
          setEditingCredit(c);
          setCreditInitialDir(c.direction);
          setCreditInitialAmount(null);
          setCreditSheetOpen(true);
        }}
        onDelete={(id) => {
          store.deleteCredit(id);
          notify('تم حذف الكريدي');
        }}
      />

      <SettingsSheet
        open={showSettings}
        onClose={() => setShowSettings(false)}
        currency={state.currency}
        pinCode={state.pinCode}
        onSetCurrency={store.setCurrency}
        onSetPinCode={(pin) => {
          store.setPinCode(pin);
          setUnlocked(true);
        }}
        onExportBackup={handleExportBackup}
        onImportBackup={store.importBackupJson}
        onResetAll={store.resetAllData}
        onOpenInstallGuide={() => setShowInstallGuide(true)}
        onNotify={notify}
      />

      <InstallGuideSheet open={showInstallGuide} onClose={() => setShowInstallGuide(false)} />
    </div>
  );
}
