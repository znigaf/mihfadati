import {
  ArrowDownLeft,
  ArrowUpRight,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Repeat,
  Share,
  X,
} from 'lucide-react';
import type { CreditDirection, CreditEntry, Expense, ExpenseSection, ExtraIncome, Subscription } from '../types';
import {
  calcPercent,
  formatMoney,
  formatMonthArabic,
  formatPeopleCount,
  formatPercent,
  getCreditStats,
  getMonthKey,
  getSubscriptionMonthlyCost,
} from '../utils/format';
import { SectionIconView } from './SectionIconView';

const MONO_SHADES = ['#ffffff', '#c8c8d0', '#9494a0', '#686874', '#484852', '#32323a'];

interface WalletOverviewProps {
  monthKey: string;
  onShiftMonth: (delta: number) => void;
  salary: number;
  extraIncomes: ExtraIncome[];
  currency: string;
  sections: ExpenseSection[];
  expenses: Expense[];
  subscriptions: Subscription[];
  credits: CreditEntry[];
  showInstallHint: boolean;
  onDismissInstallHint: () => void;
  onOpenInstallGuide: () => void;
  onEditSalary: () => void;
  onQuickAddExpense: () => void;
  onOpenCalculator: () => void;
  onSelectSection: (sectionId: string) => void;
  onGoSubscriptions: () => void;
  onGoCredits: (direction: CreditDirection) => void;
}

export function WalletOverview({
  monthKey,
  onShiftMonth,
  salary,
  extraIncomes,
  currency,
  sections,
  expenses,
  subscriptions,
  credits,
  showInstallHint,
  onDismissInstallHint,
  onOpenInstallGuide,
  onEditSalary,
  onQuickAddExpense,
  onOpenCalculator,
  onSelectSection,
  onGoSubscriptions,
  onGoCredits,
}: WalletOverviewProps) {
  const isCurrentMonth = monthKey === getMonthKey();
  const monthExpenses = expenses.filter((e) => e.monthKey === monthKey);
  const monthExtraTotal = extraIncomes.filter((i) => i.monthKey === monthKey).reduce((s, i) => s + i.amount, 0);
  const totalIncome = salary + monthExtraTotal;

  const activeSubs = subscriptions.filter((s) => s.active);
  const monthlySubsTotal = activeSubs.reduce((sum, s) => sum + getSubscriptionMonthlyCost(s), 0);

  const expensesOnlyTotal = monthExpenses.reduce((sum, e) => sum + e.amount, 0);
  const totalSpent = expensesOnlyTotal + monthlySubsTotal;
  const remaining = totalIncome - totalSpent;
  const denominator = totalIncome > 0 ? totalIncome : totalSpent;

  const sectionTotals = sections.map((sec, idx) => {
    const items = monthExpenses.filter((e) => e.sectionId === sec.id);
    const total = items.reduce((s, e) => s + e.amount, 0);
    return {
      id: sec.id,
      name: sec.name,
      icon: sec.icon,
      count: items.length,
      total,
      shade: MONO_SHADES[idx % MONO_SHADES.length],
      isSubscription: false,
    };
  });

  const breakdownRows = [
    ...sectionTotals,
    {
      id: '__subscriptions__',
      name: 'الاشتراكات (شهرياً)',
      icon: 'layers' as const,
      count: activeSubs.length,
      total: monthlySubsTotal,
      shade: MONO_SHADES[sectionTotals.length % MONO_SHADES.length],
      isSubscription: true,
    },
  ];

  // Credits summary
  let oweThemTotal = 0;
  let oweThemCount = 0;
  let owedToMeTotal = 0;
  let owedToMeCount = 0;

  for (const c of credits) {
    if (c.settled) continue;
    const { remaining: rem } = getCreditStats(c);
    if (rem <= 0) continue;
    if (c.direction === 'owe_them') {
      oweThemTotal += rem;
      oweThemCount++;
    } else {
      owedToMeTotal += rem;
      owedToMeCount++;
    }
  }

  return (
    <>
      {showInstallHint && (
        <div className="install-banner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <div className="row-icon" style={{ width: 34, height: 34, borderRadius: 10 }}>
              <Share size={15} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 700 }}>ثبّت محفظتي على شاشة الآيفون</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                يعمل بدون إنترنت كتطبيق أصلي
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            <button
              type="button"
              className="badge bright"
              style={{ padding: '6px 10px', cursor: 'pointer' }}
              onClick={onOpenInstallGuide}
            >
              الطريقة
            </button>
            <button
              type="button"
              className="icon-btn"
              style={{ width: 28, height: 28, borderRadius: 8 }}
              onClick={onDismissInstallHint}
              aria-label="إخفاء"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Month Switcher */}
      <div className="month-bar">
        <button
          type="button"
          className="month-nav-btn"
          onClick={() => onShiftMonth(-1)}
          aria-label="الشهر السابق"
        >
          <ChevronRight size={19} />
        </button>
        <div className="month-label">
          <span>{formatMonthArabic(monthKey)}</span>
          {isCurrentMonth && <span className="today-dot">الحالي</span>}
        </div>
        <button
          type="button"
          className="month-nav-btn"
          onClick={() => onShiftMonth(1)}
          aria-label="الشهر القادم"
        >
          <ChevronLeft size={19} />
        </button>
      </div>

      {/* Hero Wallet Balance Card */}
      <section className="hero-card">
        <div className="hero-top">
          <div>
            <div className="hero-caption">
              {totalIncome > 0 ? 'الباقي من الشهرية' : 'إجمالي المصاريف هذا الشهر'}
            </div>
            <div className={`hero-amount num ${remaining < 0 ? 'negative' : ''}`}>
              {totalIncome > 0 ? formatMoney(remaining, currency) : formatMoney(totalSpent, currency)}
            </div>
            {totalIncome === 0 && (
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
                أدخل شهريتك لتتعرف على نسبة كل قسم بدقة
              </div>
            )}
            {totalIncome > 0 && remaining < 0 && (
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 6 }}>
                تجاوزت الشهرية بـ <span className="num">{formatMoney(Math.abs(remaining), currency)}</span>
              </div>
            )}
          </div>

          <button type="button" className="salary-edit-pill" onClick={onEditSalary}>
            <Pencil size={13} />
            <span>{salary > 0 ? 'الشهرية' : 'أدخل الشهرية'}</span>
          </button>
        </div>

        {/* Monochrome Stacked Distribution Bar */}
        <div style={{ marginTop: 18, position: 'relative' }}>
          <div className="progress-track">
            {denominator > 0 &&
              breakdownRows
                .filter((row) => row.total > 0)
                .map((row) => {
                  const pct = Math.min(100, calcPercent(row.total, denominator));
                  return (
                    <div
                      key={row.id}
                      className="progress-seg"
                      style={{
                        width: `${pct}%`,
                        background: row.shade,
                        minWidth: pct > 0 ? 4 : 0,
                      }}
                    />
                  );
                })}
          </div>
        </div>

        <div className="hero-metrics">
          <div className="metric-box">
            <span className="metric-label">الشهرية والدخل</span>
            <span className="metric-val num">{formatMoney(totalIncome, currency)}</span>
          </div>
          <div className="metric-box">
            <span className="metric-label">المصاريف</span>
            <span className="metric-val muted num">{formatMoney(totalSpent, currency)}</span>
          </div>
          <div className="metric-box">
            <span className="metric-label">نسبة الاستهلاك</span>
            <span className="metric-val num">
              {totalIncome > 0 ? formatPercent(totalSpent, totalIncome) : '—'}
            </span>
          </div>
        </div>
      </section>

      {/* Quick Action Row */}
      <div className="quick-actions-row">
        <button type="button" className="btn-primary" onClick={onQuickAddExpense}>
          <Plus size={18} strokeWidth={2.4} />
          <span>إضافة مصروف</span>
        </button>
        <button type="button" className="btn-secondary" onClick={onOpenCalculator}>
          <Calculator size={17} />
          <span>الحاسبة</span>
        </button>
      </div>

      {/* Percentage Breakdown per Section */}
      <section className="card">
        <div className="section-header">
          <div>
            <h3 className="section-title">توزيع مالي حسب الأقسام</h3>
            <div className="section-subtitle">
              {totalIncome > 0 ? 'نسبة كل قسم من شهريتك' : 'نسبة كل قسم من إجمالي المصاريف'}
            </div>
          </div>
          {totalIncome > 0 && (
            <span className="badge">
              المتبقي <span className="ltr-num">{formatPercent(Math.max(0, remaining), totalIncome)}</span>
            </span>
          )}
        </div>

        <div>
          {breakdownRows.map((row) => {
            const pct = calcPercent(row.total, denominator);
            return (
              <div
                key={row.id}
                className="breakdown-item"
                role="button"
                tabIndex={0}
                onClick={() => (row.isSubscription ? onGoSubscriptions() : onSelectSection(row.id))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (row.isSubscription) onGoSubscriptions();
                    else onSelectSection(row.id);
                  }
                }}
              >
                <div className="breakdown-top">
                  <div className="breakdown-left">
                    <span className="breakdown-dot" style={{ background: row.shade }} />
                    <span style={{ color: 'var(--text-secondary)', display: 'inline-flex' }}>
                      {row.isSubscription ? <Repeat size={15} /> : <SectionIconView icon={row.icon} size={15} />}
                    </span>
                    <span className="breakdown-name">{row.name}</span>
                    {row.count > 0 && (
                      <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>({row.count})</span>
                    )}
                  </div>
                  <div className="breakdown-right">
                    <span className="breakdown-amt num">{formatMoney(row.total, currency)}</span>
                    <span className="breakdown-pct num">{formatPercent(row.total, denominator)}</span>
                  </div>
                </div>
                <div className="progress-track thin">
                  <div
                    className="progress-seg"
                    style={{
                      width: `${Math.min(100, pct)}%`,
                      background: row.shade,
                    }}
                  />
                </div>
              </div>
            );
          })}

          {totalIncome > 0 && (
            <div className="breakdown-item" style={{ cursor: 'default' }}>
              <div className="breakdown-top">
                <div className="breakdown-left">
                  <span
                    className="breakdown-dot"
                    style={{ background: 'transparent', border: '1.5px solid #a1a1aa' }}
                  />
                  <span className="breakdown-name" style={{ color: 'var(--text-secondary)' }}>
                    الباقي (غير مصروف)
                  </span>
                </div>
                <div className="breakdown-right">
                  <span className="breakdown-amt num">{formatMoney(Math.max(0, remaining), currency)}</span>
                  <span className="breakdown-pct num">{formatPercent(Math.max(0, remaining), totalIncome)}</span>
                </div>
              </div>
              <div className="progress-track thin">
                <div
                  className="progress-seg"
                  style={{
                    width: `${Math.min(100, calcPercent(Math.max(0, remaining), totalIncome))}%`,
                    background: 'rgba(255,255,255,0.28)',
                  }}
                />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Quick Credits Snapshot */}
      <section>
        <div className="section-header" style={{ marginBottom: 10 }}>
          <h3 className="section-title">ملخص الكريديات الجارية</h3>
          <button
            type="button"
            className="btn-ghost"
            style={{ padding: '4px 8px', fontSize: 12 }}
            onClick={() => onGoCredits('owe_them')}
          >
            عرض الكل
          </button>
        </div>

        <div className="split-grid">
          <button
            type="button"
            className="mini-stat-card"
            onClick={() => onGoCredits('owe_them')}
          >
            <div className="mini-stat-head">
              <span>يتسالوني (عليّ)</span>
              <ArrowDownLeft size={15} />
            </div>
            <div className="mini-stat-val num">{formatMoney(oweThemTotal, currency)}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              {oweThemCount === 0 ? 'لا يوجد كريدي عليك' : formatPeopleCount(oweThemCount)}
            </div>
          </button>

          <button
            type="button"
            className="mini-stat-card"
            onClick={() => onGoCredits('owed_to_me')}
          >
            <div className="mini-stat-head">
              <span>تسلفتهم (لي)</span>
              <ArrowUpRight size={15} />
            </div>
            <div className="mini-stat-val num">{formatMoney(owedToMeTotal, currency)}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              {owedToMeCount === 0 ? 'لا يوجد سلف عند أحد' : formatPeopleCount(owedToMeCount)}
            </div>
          </button>
        </div>
      </section>
    </>
  );
}
