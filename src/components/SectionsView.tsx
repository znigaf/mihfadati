import { useState } from 'react';
import { ChevronLeft, ChevronRight, FolderPlus, Plus, Trash2 } from 'lucide-react';
import type { Expense, ExpenseSection, ExtraIncome, SectionIcon } from '../types';
import {
  calcPercent,
  formatDateArabic,
  formatMoney,
  formatMonthArabic,
  formatPercent,
  getMonthKey,
} from '../utils/format';
import { BottomSheet } from './BottomSheet';
import { SECTION_ICON_OPTIONS, SectionIconView } from './SectionIconView';

interface SectionsViewProps {
  monthKey: string;
  onShiftMonth: (delta: number) => void;
  salary: number;
  extraIncomes: ExtraIncome[];
  currency: string;
  sections: ExpenseSection[];
  activeSectionId: string;
  onSelectSection: (sectionId: string) => void;
  expenses: Expense[];
  onAddExpense: (sectionId: string) => void;
  onEditExpense: (expense: Expense) => void;
  onCreateSection: (name: string, icon: SectionIcon) => void;
  onDeleteSection: (sectionId: string) => void;
}

export function SectionsView({
  monthKey,
  onShiftMonth,
  salary,
  extraIncomes,
  currency,
  sections,
  activeSectionId,
  onSelectSection,
  expenses,
  onAddExpense,
  onEditExpense,
  onCreateSection,
  onDeleteSection,
}: SectionsViewProps) {
  const [showNewSection, setShowNewSection] = useState(false);
  const [newName, setNewName] = useState('');
  const [newIcon, setNewIcon] = useState<SectionIcon>('shopping');
  const [confirmDeleteSection, setConfirmDeleteSection] = useState(false);

  const activeSection = sections.find((s) => s.id === activeSectionId) ?? sections[0];
  const isCurrentMonth = monthKey === getMonthKey();

  const monthExpenses = expenses.filter((e) => e.monthKey === monthKey);
  const sectionExpenses = monthExpenses
    .filter((e) => e.sectionId === activeSection.id)
    .sort((a, b) => (b.date !== a.date ? b.date.localeCompare(a.date) : b.createdAt.localeCompare(a.createdAt)));

  const sectionTotal = sectionExpenses.reduce((sum, e) => sum + e.amount, 0);
  const monthAllExpensesTotal = monthExpenses.reduce((sum, e) => sum + e.amount, 0);
  const monthIncome = salary + extraIncomes.filter((i) => i.monthKey === monthKey).reduce((s, i) => s + i.amount, 0);
  const baseForPercent = monthIncome > 0 ? monthIncome : monthAllExpensesTotal;
  const sectionPct = calcPercent(sectionTotal, baseForPercent);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onCreateSection(newName.trim(), newIcon);
    setNewName('');
    setNewIcon('shopping');
    setShowNewSection(false);
  };

  return (
    <>
      {/* Month Switcher */}
      <div className="month-bar">
        <button type="button" className="month-nav-btn" onClick={() => onShiftMonth(-1)} aria-label="الشهر السابق">
          <ChevronRight size={19} />
        </button>
        <div className="month-label">
          <span>{formatMonthArabic(monthKey)}</span>
          {isCurrentMonth && <span className="today-dot">الحالي</span>}
        </div>
        <button type="button" className="month-nav-btn" onClick={() => onShiftMonth(1)} aria-label="الشهر القادم">
          <ChevronLeft size={19} />
        </button>
      </div>

      {/* Horizontal Section Pills */}
      <div className="pills-scroll" role="tablist" aria-label="أقسام المصاريف">
        {sections.map((sec) => {
          const isActive = sec.id === activeSection.id;
          return (
            <button
              key={sec.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`pill-tab ${isActive ? 'active' : ''}`}
              onClick={() => {
                onSelectSection(sec.id);
                setConfirmDeleteSection(false);
              }}
            >
              <SectionIconView icon={sec.icon} size={15} />
              <span>{sec.name}</span>
            </button>
          );
        })}
        <button type="button" className="pill-tab dashed" onClick={() => setShowNewSection(true)}>
          <FolderPlus size={15} />
          <span>قسم جديد</span>
        </button>
      </div>

      {/* Active Section Summary Card */}
      <section className="hero-card">
        <div className="hero-top">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ color: 'var(--text-secondary)', display: 'inline-flex' }}>
                <SectionIconView icon={activeSection.icon} size={17} />
              </span>
              <span className="hero-caption">قسم {activeSection.name}</span>
            </div>
            <div className="hero-amount num" style={{ fontSize: 30 }}>
              {formatMoney(sectionTotal, currency)}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
            <span className="badge bright num" style={{ fontSize: 13, padding: '5px 11px' }}>
              {formatPercent(sectionTotal, baseForPercent)}
            </span>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              {monthIncome > 0 ? 'من الشهرية' : 'من المصاريف'}
            </span>
          </div>
        </div>

        <div style={{ marginTop: 16 }}>
          <div className="progress-track">
            <div
              className="progress-seg"
              style={{
                width: `${Math.min(100, sectionPct)}%`,
                background: '#ffffff',
              }}
            />
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginTop: 10,
              fontSize: 12,
              color: 'var(--text-muted)',
            }}
          >
            <span>عدد العناصر: {sectionExpenses.length}</span>
            {!activeSection.builtIn && (
              <div>
                {confirmDeleteSection ? (
                  <button
                    type="button"
                    className="badge bright"
                    onClick={() => {
                      onDeleteSection(activeSection.id);
                      setConfirmDeleteSection(false);
                    }}
                  >
                    تأكيد حذف القسم؟
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn-ghost"
                    style={{ padding: '2px 6px', fontSize: 11 }}
                    onClick={() => setConfirmDeleteSection(true)}
                  >
                    <Trash2 size={13} />
                    <span>حذف القسم</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Add to this section */}
      <button type="button" className="btn-primary" onClick={() => onAddExpense(activeSection.id)}>
        <Plus size={18} strokeWidth={2.4} />
        <span>إضافة مشتريات في {activeSection.name}</span>
      </button>

      {/* Items List */}
      {sectionExpenses.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            <SectionIconView icon={activeSection.icon} size={22} />
          </div>
          <div className="empty-title">لا توجد مصاريف في قسم {activeSection.name}</div>
          <div className="empty-desc">
            أضف أي شيء اشتريته في هذا القسم لمتابعة مجموع مصاريفك ونسبتها من شهريتك.
          </div>
        </div>
      ) : (
        <div className="stack-list">
          {sectionExpenses.map((item) => (
            <div
              key={item.id}
              className="row-card clickable"
              role="button"
              tabIndex={0}
              onClick={() => onEditExpense(item)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onEditExpense(item);
                }
              }}
            >
              <div className="row-main">
                <div className="row-icon">
                  <SectionIconView icon={activeSection.icon} size={17} />
                </div>
                <div className="row-info">
                  <div className="row-title">{item.title}</div>
                  <div className="row-meta">
                    <span>{formatDateArabic(item.date)}</span>
                    {item.note && (
                      <>
                        <span>•</span>
                        <span>{item.note}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <div className="row-end">
                <div className="row-amount num">{formatMoney(item.amount, currency)}</div>
                {monthIncome > 0 && (
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }} className="num">
                    {formatPercent(item.amount, monthIncome)}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* New Custom Section Sheet */}
      <BottomSheet open={showNewSection} title="إنشاء قسم جديد" onClose={() => setShowNewSection(false)}>
        <form className="form-stack" onSubmit={handleCreate}>
          <div className="field-group">
            <label className="field-label" htmlFor="new-section-name">
              اسم القسم (مثلاً: السيارة، الأولاد، الادخار...)
            </label>
            <input
              id="new-section-name"
              type="text"
              className="input-box"
              placeholder="اكتب اسم القسم..."
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              autoFocus
              required
            />
          </div>

          <div className="field-group">
            <span className="field-label">اختر أيقونة القسم</span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
              {SECTION_ICON_OPTIONS.map((opt) => {
                const selected = newIcon === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setNewIcon(opt.id)}
                    style={{
                      padding: '10px 6px',
                      borderRadius: 12,
                      background: selected ? '#ffffff' : 'var(--bg-elevated)',
                      color: selected ? '#09090b' : 'var(--text-secondary)',
                      border: `1px solid ${selected ? '#ffffff' : 'var(--border-hairline)'}`,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 5,
                      fontSize: 11,
                      fontWeight: 600,
                    }}
                  >
                    <SectionIconView icon={opt.id} size={17} />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <button type="submit" className="btn-primary" style={{ marginTop: 4 }}>
            إنشاء القسم
          </button>
        </form>
      </BottomSheet>
    </>
  );
}
