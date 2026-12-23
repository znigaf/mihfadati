import { useEffect, useRef, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Delete,
  Download,
  Lock,
  PauseCircle,
  PlayCircle,
  Plus,
  RotateCcw,
  Share,
  Shield,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  CreditDirection,
  CreditEntry,
  Expense,
  ExpenseSection,
  ExtraIncome,
  Subscription,
  SubscriptionCycle,
} from '../types';
import {
  evaluateExpression,
  formatDateArabic,
  formatMoney,
  formatMonthArabic,
  getCreditStats,
  getTodayISO,
} from '../utils/format';
import { BottomSheet } from './BottomSheet';
import { SectionIconView } from './SectionIconView';

function parseAmountInput(raw: string): number | null {
  const evaluated = evaluateExpression(raw);
  if (evaluated === null || evaluated <= 0) return null;
  return Math.round(evaluated * 100) / 100;
}

/* ==================== 1. SALARY & EXTRA INCOME SHEET ==================== */
interface SalarySheetProps {
  open: boolean;
  onClose: () => void;
  monthKey: string;
  currentSalary: number;
  extraIncomes: ExtraIncome[];
  currency: string;
  onSaveSalary: (amount: number, setAsDefault: boolean) => void;
  onAddExtraIncome: (input: { title: string; amount: number; date: string }) => void;
  onDeleteExtraIncome: (id: string) => void;
}

export function SalarySheet({
  open,
  onClose,
  monthKey,
  currentSalary,
  extraIncomes,
  currency,
  onSaveSalary,
  onAddExtraIncome,
  onDeleteExtraIncome,
}: SalarySheetProps) {
  const [amountStr, setAmountStr] = useState('');
  const [setDefault, setSetDefault] = useState(true);
  const [extraTitle, setExtraTitle] = useState('');
  const [extraAmount, setExtraAmount] = useState('');

  useEffect(() => {
    if (open) {
      setAmountStr(currentSalary > 0 ? String(currentSalary) : '');
      setSetDefault(true);
      setExtraTitle('');
      setExtraAmount('');
    }
  }, [open, currentSalary]);

  const monthExtras = extraIncomes.filter((i) => i.monthKey === monthKey);
  const previewVal = evaluateExpression(amountStr);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const val = evaluateExpression(amountStr);
    if (val === null || val < 0) return;
    onSaveSalary(Math.round(val * 100) / 100, setDefault);
    onClose();
  };

  const handleExtra = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseAmountInput(extraAmount);
    if (val === null) return;
    const defaultDate = `${monthKey}-${getTodayISO().slice(8, 10)}`;
    onAddExtraIncome({ title: extraTitle.trim() || 'دخل إضافي', amount: val, date: defaultDate });
    setExtraTitle('');
    setExtraAmount('');
  };

  return (
    <BottomSheet open={open} title={`الشهرية — ${formatMonthArabic(monthKey)}`} onClose={onClose}>
      <form className="form-stack" onSubmit={handleSave}>
        <div className="field-group">
          <label className="field-label" htmlFor="salary-input">
            مبلغ الشهرية ({currency})
          </label>
          <input
            id="salary-input"
            type="text"
            inputMode="decimal"
            className="input-box amount-input"
            placeholder="0"
            value={amountStr}
            onChange={(e) => setAmountStr(e.target.value)}
            autoFocus
          />
          {amountStr && /[+\-×÷*/]/.test(amountStr) && previewVal !== null && (
            <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--text-secondary)' }} className="num">
              = {formatMoney(previewVal, currency)}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setSetDefault((v) => !v)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '11px 12px',
            borderRadius: 12,
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-hairline)',
            fontSize: 13,
            color: 'var(--text-secondary)',
            textAlign: 'right',
            width: '100%',
          }}
        >
          <span
            style={{
              width: 20,
              height: 20,
              borderRadius: 6,
              border: `1.5px solid ${setDefault ? '#ffffff' : 'var(--border-strong)'}`,
              background: setDefault ? '#ffffff' : 'transparent',
              color: '#09090b',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {setDefault && <Check size={13} strokeWidth={3} />}
          </span>
          <span>اعتماد هذا المبلغ كشهرية افتراضية لباقي الشهور</span>
        </button>

        <button type="submit" className="btn-primary">
          <Check size={17} />
          <span>حفظ الشهرية</span>
        </button>
      </form>

      {/* Optional Extra Income */}
      <div style={{ marginTop: 22, paddingTop: 18, borderTop: '1px solid var(--border-hairline)' }}>
        <div className="section-title" style={{ fontSize: 14, marginBottom: 10 }}>
          دخل إضافي في هذا الشهر (اختياري)
        </div>
        <form className="field-row-2" onSubmit={handleExtra} style={{ marginBottom: 10 }}>
          <input
            type="text"
            className="input-box"
            style={{ minHeight: 42, fontSize: 13 }}
            placeholder="المصدر (مثلاً: منحة)"
            value={extraTitle}
            onChange={(e) => setExtraTitle(e.target.value)}
          />
          <div style={{ display: 'flex', gap: 6 }}>
            <input
              type="text"
              inputMode="decimal"
              className="input-box"
              style={{ minHeight: 42, fontSize: 13, direction: 'ltr', textAlign: 'center' }}
              placeholder="المبلغ"
              value={extraAmount}
              onChange={(e) => setExtraAmount(e.target.value)}
            />
            <button
              type="submit"
              className="icon-btn highlight"
              style={{ width: 42, height: 42, flexShrink: 0 }}
              aria-label="إضافة دخل إضافي"
            >
              <Plus size={17} />
            </button>
          </div>
        </form>

        {monthExtras.length > 0 && (
          <div className="stack-list" style={{ gap: 8 }}>
            {monthExtras.map((item) => (
              <div
                key={item.id}
                className="row-card"
                style={{ padding: '10px 12px', borderRadius: 12, background: 'var(--bg-elevated)' }}
              >
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{item.title}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }} className="num">
                    +{formatMoney(item.amount, currency)}
                  </div>
                </div>
                <button
                  type="button"
                  className="icon-btn"
                  style={{ width: 32, height: 32 }}
                  onClick={() => onDeleteExtraIncome(item.id)}
                  aria-label="حذف"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </BottomSheet>
  );
}

/* ==================== 2. EXPENSE ADD / EDIT SHEET ==================== */
interface ExpenseFormSheetProps {
  open: boolean;
  onClose: () => void;
  sections: ExpenseSection[];
  currency: string;
  initialSectionId: string;
  initialAmount?: number | null;
  editingExpense?: Expense | null;
  onSave: (input: { sectionId: string; title: string; amount: number; date: string; note?: string }) => void;
  onDelete?: (id: string) => void;
}

export function ExpenseFormSheet({
  open,
  onClose,
  sections,
  currency,
  initialSectionId,
  initialAmount,
  editingExpense,
  onSave,
  onDelete,
}: ExpenseFormSheetProps) {
  const [sectionId, setSectionId] = useState(initialSectionId);
  const [title, setTitle] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingExpense) {
      setSectionId(editingExpense.sectionId);
      setTitle(editingExpense.title);
      setAmountStr(String(editingExpense.amount));
      setDate(editingExpense.date);
      setNote(editingExpense.note ?? '');
    } else {
      setSectionId(initialSectionId || sections[0]?.id || 'home');
      setTitle('');
      setAmountStr(initialAmount && initialAmount > 0 ? String(initialAmount) : '');
      setDate(getTodayISO());
      setNote('');
    }
  }, [open, editingExpense, initialSectionId, initialAmount, sections]);

  const parsedAmount = parseAmountInput(amountStr);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || parsedAmount === null) return;
    onSave({ sectionId, title: title.trim(), amount: parsedAmount, date, note: note.trim() || undefined });
    onClose();
  };

  return (
    <BottomSheet open={open} title={editingExpense ? 'تعديل مصروف' : 'إضافة مصروف جديد'} onClose={onClose}>
      <form className="form-stack" onSubmit={handleSubmit}>
        <div className="field-group">
          <span className="field-label">القسم</span>
          <div className="pills-scroll">
            {sections.map((sec) => (
              <button
                key={sec.id}
                type="button"
                className={`pill-tab ${sectionId === sec.id ? 'active' : ''}`}
                onClick={() => setSectionId(sec.id)}
              >
                <SectionIconView icon={sec.icon} size={14} />
                <span>{sec.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="exp-amount">
            المبلغ ({currency}) — يمكنك كتابة عملية مثل 120+45
          </label>
          <input
            id="exp-amount"
            type="text"
            inputMode="decimal"
            className="input-box amount-input"
            placeholder="0"
            value={amountStr}
            onChange={(e) => setAmountStr(e.target.value)}
            required
          />
          {amountStr && /[+\-×÷*/]/.test(amountStr) && parsedAmount !== null && (
            <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--text-secondary)' }} className="num">
              المجموع: {formatMoney(parsedAmount, currency)}
            </div>
          )}
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="exp-title">
            ماذا اشتريت؟
          </label>
          <input
            id="exp-title"
            type="text"
            className="input-box"
            placeholder="مثلاً: تقدية المنزل، ملابس، هدية..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </div>

        <div className="field-row-2">
          <div className="field-group">
            <label className="field-label" htmlFor="exp-date">
              التاريخ
            </label>
            <input
              id="exp-date"
              type="date"
              className="input-box"
              style={{ direction: 'ltr', textAlign: 'center' }}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="exp-note">
              ملاحظة (اختياري)
            </label>
            <input
              id="exp-note"
              type="text"
              className="input-box"
              placeholder="تفاصيل..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>

        <button type="submit" className="btn-primary" style={{ marginTop: 4 }} disabled={!title.trim() || parsedAmount === null}>
          <Check size={17} />
          <span>{editingExpense ? 'حفظ التعديلات' : 'إضافة للمحفظة'}</span>
        </button>

        {editingExpense && onDelete && (
          <button
            type="button"
            className="btn-outline-danger"
            onClick={() => {
              onDelete(editingExpense.id);
              onClose();
            }}
          >
            <Trash2 size={15} />
            <span>حذف هذا المصروف</span>
          </button>
        )}
      </form>
    </BottomSheet>
  );
}

/* ==================== 3. SUBSCRIPTION ADD / EDIT SHEET ==================== */
interface SubscriptionFormSheetProps {
  open: boolean;
  onClose: () => void;
  currency: string;
  editingSub?: Subscription | null;
  onSave: (input: { name: string; amount: number; cycle: SubscriptionCycle; startDate: string; note?: string }) => void;
  onToggleActive?: (id: string) => void;
  onDelete?: (id: string) => void;
}

export function SubscriptionFormSheet({
  open,
  onClose,
  currency,
  editingSub,
  onSave,
  onToggleActive,
  onDelete,
}: SubscriptionFormSheetProps) {
  const [name, setName] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [cycle, setCycle] = useState<SubscriptionCycle>('monthly');
  const [startDate, setStartDate] = useState(getTodayISO());
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingSub) {
      setName(editingSub.name);
      setAmountStr(String(editingSub.amount));
      setCycle(editingSub.cycle);
      setStartDate(editingSub.startDate);
      setNote(editingSub.note ?? '');
    } else {
      setName('');
      setAmountStr('');
      setCycle('monthly');
      setStartDate(getTodayISO());
      setNote('');
    }
  }, [open, editingSub]);

  const parsedAmount = parseAmountInput(amountStr);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || parsedAmount === null) return;
    onSave({ name: name.trim(), amount: parsedAmount, cycle, startDate, note: note.trim() || undefined });
    onClose();
  };

  return (
    <BottomSheet open={open} title={editingSub ? 'تعديل اشتراك' : 'إضافة اشتراك جديد'} onClose={onClose}>
      <form className="form-stack" onSubmit={handleSubmit}>
        <div className="field-group">
          <span className="field-label">نوع الاشتراك</span>
          <div className="segmented">
            <button
              type="button"
              className={`seg-btn ${cycle === 'monthly' ? 'active-solid' : ''}`}
              onClick={() => setCycle('monthly')}
            >
              اشتراك شهري
            </button>
            <button
              type="button"
              className={`seg-btn ${cycle === 'yearly' ? 'active-solid' : ''}`}
              onClick={() => setCycle('yearly')}
            >
              اشتراك سنوي
            </button>
          </div>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="sub-name">
            اسم الاشتراك
          </label>
          <input
            id="sub-name"
            type="text"
            className="input-box"
            placeholder="مثلاً: Netflix، الإنترنت، iCloud، الجيم..."
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="sub-amount">
            قيمة الاشتراك ({cycle === 'monthly' ? 'شهرياً' : 'سنوياً'} — {currency})
          </label>
          <input
            id="sub-amount"
            type="text"
            inputMode="decimal"
            className="input-box amount-input"
            placeholder="0"
            value={amountStr}
            onChange={(e) => setAmountStr(e.target.value)}
            required
          />
          {parsedAmount !== null && cycle === 'yearly' && (
            <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--text-secondary)' }}>
              يعادل شهرياً: <span className="num">{formatMoney(parsedAmount / 12, currency)}</span>
            </div>
          )}
        </div>

        <div className="field-row-2">
          <div className="field-group">
            <label className="field-label" htmlFor="sub-date">
              تاريخ الاشتراك / التجديد
            </label>
            <input
              id="sub-date"
              type="date"
              className="input-box"
              style={{ direction: 'ltr', textAlign: 'center' }}
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="sub-note">
              ملاحظة (اختياري)
            </label>
            <input
              id="sub-note"
              type="text"
              className="input-box"
              placeholder="الحساب، البطاقة..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>

        <button type="submit" className="btn-primary" style={{ marginTop: 4 }} disabled={!name.trim() || parsedAmount === null}>
          <Check size={17} />
          <span>{editingSub ? 'حفظ التعديلات' : 'حفظ الاشتراك'}</span>
        </button>

        {editingSub && onToggleActive && (
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              onToggleActive(editingSub.id);
              onClose();
            }}
          >
            {editingSub.active ? <PauseCircle size={16} /> : <PlayCircle size={16} />}
            <span>{editingSub.active ? 'إيقاف الاشتراك مؤقتاً' : 'إعادة تفعيل الاشتراك'}</span>
          </button>
        )}

        {editingSub && onDelete && (
          <button
            type="button"
            className="btn-outline-danger"
            onClick={() => {
              onDelete(editingSub.id);
              onClose();
            }}
          >
            <Trash2 size={15} />
            <span>حذف الاشتراك</span>
          </button>
        )}
      </form>
    </BottomSheet>
  );
}

/* ==================== 4. CREDIT ADD / EDIT SHEET ==================== */
interface CreditFormSheetProps {
  open: boolean;
  onClose: () => void;
  currency: string;
  initialDirection: CreditDirection;
  initialAmount?: number | null;
  editingCredit?: CreditEntry | null;
  onSave: (input: { personName: string; direction: CreditDirection; amount: number; date: string; note?: string }) => void;
}

export function CreditFormSheet({
  open,
  onClose,
  currency,
  initialDirection,
  initialAmount,
  editingCredit,
  onSave,
}: CreditFormSheetProps) {
  const [direction, setDirection] = useState<CreditDirection>(initialDirection);
  const [personName, setPersonName] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingCredit) {
      setDirection(editingCredit.direction);
      setPersonName(editingCredit.personName);
      setAmountStr(String(editingCredit.initialAmount));
      setDate(editingCredit.date);
      setNote(editingCredit.note ?? '');
    } else {
      setDirection(initialDirection);
      setPersonName('');
      setAmountStr(initialAmount && initialAmount > 0 ? String(initialAmount) : '');
      setDate(getTodayISO());
      setNote('');
    }
  }, [open, editingCredit, initialDirection, initialAmount]);

  const parsedAmount = parseAmountInput(amountStr);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!personName.trim() || parsedAmount === null) return;
    onSave({
      personName: personName.trim(),
      direction,
      amount: parsedAmount,
      date,
      note: note.trim() || undefined,
    });
    onClose();
  };

  return (
    <BottomSheet open={open} title={editingCredit ? 'تعديل الكريدي' : 'تسجيل كريدي جديد'} onClose={onClose}>
      <form className="form-stack" onSubmit={handleSubmit}>
        <div className="field-group">
          <span className="field-label">الاتجاه</span>
          <div className="segmented">
            <button
              type="button"
              className={`seg-btn ${direction === 'owe_them' ? 'active-solid' : ''}`}
              onClick={() => setDirection('owe_them')}
            >
              <ArrowDownLeft size={15} />
              <span>يتسالني (عليّ)</span>
            </button>
            <button
              type="button"
              className={`seg-btn ${direction === 'owed_to_me' ? 'active-solid' : ''}`}
              onClick={() => setDirection('owed_to_me')}
            >
              <ArrowUpRight size={15} />
              <span>تسلفتو (لي)</span>
            </button>
          </div>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="cred-person">
            اسم الشخص
          </label>
          <input
            id="cred-person"
            type="text"
            className="input-box"
            placeholder={direction === 'owe_them' ? 'من يتسالك؟' : 'من تسلفتي؟'}
            value={personName}
            onChange={(e) => setPersonName(e.target.value)}
            required
          />
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="cred-amount">
            المبلغ ({currency})
          </label>
          <input
            id="cred-amount"
            type="text"
            inputMode="decimal"
            className="input-box amount-input"
            placeholder="0"
            value={amountStr}
            onChange={(e) => setAmountStr(e.target.value)}
            required
          />
        </div>

        <div className="field-row-2">
          <div className="field-group">
            <label className="field-label" htmlFor="cred-date">
              التاريخ
            </label>
            <input
              id="cred-date"
              type="date"
              className="input-box"
              style={{ direction: 'ltr', textAlign: 'center' }}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="cred-note">
              السبب / ملاحظة
            </label>
            <input
              id="cred-note"
              type="text"
              className="input-box"
              placeholder="اختياري..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>

        <button type="submit" className="btn-primary" style={{ marginTop: 4 }} disabled={!personName.trim() || parsedAmount === null}>
          <Check size={17} />
          <span>{editingCredit ? 'حفظ التعديلات' : 'تسجيل الكريدي'}</span>
        </button>
      </form>
    </BottomSheet>
  );
}

/* ==================== 5. CREDIT DETAIL & PARTIAL PAYMENTS SHEET ==================== */
interface CreditDetailSheetProps {
  credit: CreditEntry | null;
  onClose: () => void;
  currency: string;
  onAddTransaction: (creditId: string, input: { amount: number; type: 'payment' | 'addition'; note?: string }) => void;
  onSettle: (creditId: string) => void;
  onReopen: (creditId: string) => void;
  onEdit: (credit: CreditEntry) => void;
  onDelete: (creditId: string) => void;
}

export function CreditDetailSheet({
  credit,
  onClose,
  currency,
  onAddTransaction,
  onSettle,
  onReopen,
  onEdit,
  onDelete,
}: CreditDetailSheetProps) {
  const [txType, setTxType] = useState<'payment' | 'addition'>('payment');
  const [txAmount, setTxAmount] = useState('');
  const [txNote, setTxNote] = useState('');

  useEffect(() => {
    setTxType('payment');
    setTxAmount('');
    setTxNote('');
  }, [credit?.id]);

  if (!credit) return null;

  const stats = getCreditStats(credit);
  const parsedTx = parseAmountInput(txAmount);

  const handleTxSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (parsedTx === null) return;
    onAddTransaction(credit.id, { amount: parsedTx, type: txType, note: txNote.trim() || undefined });
    setTxAmount('');
    setTxNote('');
  };

  return (
    <BottomSheet open={Boolean(credit)} title={credit.personName} onClose={onClose}>
      <div className="form-stack">
        {/* Top Summary */}
        <div
          className="card"
          style={{
            background: '#0a0a0d',
            padding: 16,
            borderRadius: 18,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span className="badge bright">
              {credit.direction === 'owe_them' ? 'يتسالني (عليّ)' : 'تسلفتو (لي)'}
            </span>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{formatDateArabic(credit.date)}</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>المبلغ المتبقي</span>
            <span className="num" style={{ fontSize: 28, fontWeight: 800 }}>
              {formatMoney(stats.remaining, currency)}
            </span>
          </div>

          <div className="progress-track thin">
            <div className="progress-seg" style={{ width: `${stats.progress}%`, background: '#ffffff' }} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-muted)' }}>
            <span>
              المجموع الأصلي: <span className="num">{formatMoney(stats.totalPrincipal, currency)}</span>
            </span>
            <span>
              المدفوع: <span className="num">{formatMoney(stats.totalPaid, currency)}</span>
            </span>
          </div>
          {credit.note && <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>ملاحظة: {credit.note}</div>}
        </div>

        {/* Add Payment / Addition Form */}
        {!credit.settled ? (
          <form
            className="card"
            style={{ padding: 14, borderRadius: 16, display: 'flex', flexDirection: 'column', gap: 10 }}
            onSubmit={handleTxSubmit}
          >
            <div className="segmented">
              <button
                type="button"
                className={`seg-btn ${txType === 'payment' ? 'active-solid' : ''}`}
                onClick={() => setTxType('payment')}
              >
                تسجيل دفعة (تنقيص)
              </button>
              <button
                type="button"
                className={`seg-btn ${txType === 'addition' ? 'active-solid' : ''}`}
                onClick={() => setTxType('addition')}
              >
                زيادة مبلغ جديد
              </button>
            </div>

            <div className="field-row-2">
              <input
                type="text"
                inputMode="decimal"
                className="input-box"
                style={{ direction: 'ltr', textAlign: 'center', fontWeight: 700 }}
                placeholder={`المبلغ (${currency})`}
                value={txAmount}
                onChange={(e) => setTxAmount(e.target.value)}
              />
              <input
                type="text"
                className="input-box"
                placeholder="ملاحظة (اختياري)"
                value={txNote}
                onChange={(e) => setTxNote(e.target.value)}
              />
            </div>

            <button type="submit" className="btn-primary" style={{ minHeight: 44 }} disabled={parsedTx === null}>
              <Check size={16} />
              <span>{txType === 'payment' ? 'تسجيل الدفعة' : 'إضافة للمبلغ'}</span>
            </button>
          </form>
        ) : (
          <button
            type="button"
            className="btn-secondary"
            onClick={() => onReopen(credit.id)}
          >
            <RotateCcw size={16} />
            <span>إعادة فتح الكريدي (غير مخلّص)</span>
          </button>
        )}

        {/* Transaction History */}
        {credit.transactions.length > 0 && (
          <div>
            <div className="field-label" style={{ marginBottom: 8 }}>
              سجل الدفعات والإضافات
            </div>
            <div className="stack-list" style={{ gap: 7 }}>
              {credit.transactions.map((tx) => (
                <div
                  key={tx.id}
                  className="row-card"
                  style={{ padding: '10px 13px', borderRadius: 12, background: 'var(--bg-elevated)' }}
                >
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>
                      {tx.type === 'payment' ? 'دفعة' : 'إضافة مبلغ'}
                      {tx.note ? ` — ${tx.note}` : ''}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{formatDateArabic(tx.date)}</div>
                  </div>
                  <div className="num" style={{ fontSize: 14, fontWeight: 700 }}>
                    {tx.type === 'payment' ? '−' : '+'}
                    {formatMoney(tx.amount, currency)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="quick-actions-row">
          {!credit.settled && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                onSettle(credit.id);
                onClose();
              }}
            >
              <CheckCircle2 size={16} />
              <span>تخلّص بالكامل</span>
            </button>
          )}
          <button
            type="button"
            className="btn-secondary"
            style={{ gridColumn: credit.settled ? 'span 2' : undefined }}
            onClick={() => {
              onClose();
              onEdit(credit);
            }}
          >
            <span>تعديل البيانات</span>
          </button>
        </div>

        <button
          type="button"
          className="btn-outline-danger"
          onClick={() => {
            onDelete(credit.id);
            onClose();
          }}
        >
          <Trash2 size={15} />
          <span>حذف السجل نهائياً</span>
        </button>
      </div>
    </BottomSheet>
  );
}

/* ==================== 6. SETTINGS & BACKUP SHEET ==================== */
interface SettingsSheetProps {
  open: boolean;
  onClose: () => void;
  currency: string;
  pinCode: string | null;
  onSetCurrency: (currency: string) => void;
  onSetPinCode: (pin: string | null) => void;
  onExportBackup: () => void;
  onImportBackup: (json: string) => { ok: boolean; error?: string };
  onResetAll: () => void;
  onOpenInstallGuide: () => void;
  onNotify: (msg: string) => void;
}

const CURRENCY_PRESETS = ['د.م.', 'MAD', '€', '$', 'ر.س.'];

export function SettingsSheet({
  open,
  onClose,
  currency,
  pinCode,
  onSetCurrency,
  onSetPinCode,
  onExportBackup,
  onImportBackup,
  onResetAll,
  onOpenInstallGuide,
  onNotify,
}: SettingsSheetProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [pinInput, setPinInput] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!open) {
      setPinInput('');
      setConfirmReset(false);
    }
  }, [open]);

  const handleSavePin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(pinInput)) {
      onNotify('أدخل 4 أرقام فقط للرمز السري');
      return;
    }
    onSetPinCode(pinInput);
    setPinInput('');
    onNotify('تم تفعيل القفل بالرمز السري');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const res = onImportBackup(text);
      if (res.ok) {
        onNotify('تم استعادة النسخة الاحتياطية بنجاح');
        onClose();
      } else {
        onNotify(res.error || 'ملف غير صالح');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <BottomSheet open={open} title="الإعدادات والنسخ الاحتياطي" onClose={onClose}>
      <div className="form-stack">
        {/* Currency */}
        <div className="field-group">
          <span className="field-label">العملة</span>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {CURRENCY_PRESETS.map((cur) => (
              <button
                key={cur}
                type="button"
                className={`pill-tab ${currency === cur ? 'active' : ''}`}
                onClick={() => {
                  onSetCurrency(cur);
                  onNotify(`تم اختيار العملة: ${cur}`);
                }}
              >
                {cur}
              </button>
            ))}
          </div>
        </div>

        {/* PIN Privacy Lock */}
        <div className="card" style={{ padding: 14, borderRadius: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Shield size={16} />
              <span style={{ fontSize: 14, fontWeight: 700 }}>قفل الخصوصية (4 أرقام)</span>
            </div>
            <span className={`badge ${pinCode ? 'bright' : ''}`}>{pinCode ? 'مفعّل' : 'غير مفعّل'}</span>
          </div>

          {pinCode ? (
            <button
              type="button"
              className="btn-secondary"
              style={{ minHeight: 40, fontSize: 13 }}
              onClick={() => {
                onSetPinCode(null);
                onNotify('تم إلغاء القفل السري');
              }}
            >
              إلغاء القفل السري
            </button>
          ) : (
            <form style={{ display: 'flex', gap: 8 }} onSubmit={handleSavePin}>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                className="input-box"
                style={{ minHeight: 42, direction: 'ltr', textAlign: 'center', letterSpacing: 6 }}
                placeholder="••••"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
              />
              <button type="submit" className="btn-primary" style={{ width: 'auto', minHeight: 42, padding: '0 16px' }}>
                تفعيل
              </button>
            </form>
          )}
        </div>

        {/* Backup & Restore */}
        <div className="card" style={{ padding: 14, borderRadius: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 14, fontWeight: 700 }}>حفظ بياناتك (نسخة احتياطية)</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 }}>
            بياناتك محفوظة على جهازك فقط. يمكنك تصدير نسخة احتياطية في أي وقت لحفظها في ملفات الآيفون أو iCloud.
          </div>
          <div className="quick-actions-row">
            <button type="button" className="btn-secondary" style={{ minHeight: 42, fontSize: 13 }} onClick={onExportBackup}>
              <Download size={15} />
              <span>تصدير نسخة</span>
            </button>
            <button
              type="button"
              className="btn-secondary"
              style={{ minHeight: 42, fontSize: 13 }}
              onClick={() => fileRef.current?.click()}
            >
              <Upload size={15} />
              <span>استعادة نسخة</span>
            </button>
          </div>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={handleFileChange} />
        </div>

        {/* Install Guide */}
        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            onClose();
            onOpenInstallGuide();
          }}
        >
          <Share size={15} />
          <span>طريقة التثبيت على شاشة الآيفون</span>
        </button>

        {/* Danger Zone */}
        {confirmReset ? (
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              onResetAll();
              setConfirmReset(false);
              onNotify('تم مسح جميع البيانات');
              onClose();
            }}
          >
            تأكيد مسح جميع البيانات؟
          </button>
        ) : (
          <button type="button" className="btn-outline-danger" onClick={() => setConfirmReset(true)}>
            <Trash2 size={15} />
            <span>مسح كل البيانات والبدء من جديد</span>
          </button>
        )}
      </div>
    </BottomSheet>
  );
}

/* ==================== 7. iOS INSTALL GUIDE SHEET ==================== */
export function InstallGuideSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <BottomSheet open={open} title="تثبيت التطبيق على الآيفون" onClose={onClose}>
      <div className="form-stack">
        <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
          لتشغيل <strong>محفظتي</strong> كتطبيق خاص على جهازك iOS بملء الشاشة وبدون إنترنت:
        </div>
        <div className="stack-list">
          {[
            { step: '1', title: 'افتح الرابط في متصفح Safari', desc: 'استعمل Safari على الآيفون وليس متصفحاً آخر.' },
            { step: '2', title: 'اضغط على زر المشاركة بالأسفل', desc: 'أيقونة المربع الذي يخرج منه سهم للأعلى.' },
            {
              step: '3',
              title: 'اختر «إضافة إلى الشاشة الرئيسية»',
              desc: 'Add to Home Screen ثم اضغط إضافة (Add).',
            },
            {
              step: '4',
              title: 'افتحه من أيقونة محفظتي مباشرة',
              desc: 'سيظهر بأيقونته السوداء ويعمل بملء الشاشة وبياناتك محفوظة محلياً.',
            },
          ].map((item) => (
            <div key={item.step} className="row-card" style={{ padding: '12px 14px' }}>
              <div className="row-main">
                <div className="row-icon avatar num" style={{ width: 32, height: 32, fontSize: 13 }}>
                  {item.step}
                </div>
                <div className="row-info">
                  <div className="row-title" style={{ fontSize: 13 }}>
                    {item.title}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{item.desc}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
        <button type="button" className="btn-primary" onClick={onClose}>
          فهمت
        </button>
      </div>
    </BottomSheet>
  );
}

/* ==================== 8. PIN LOCK SCREEN ==================== */
export function PinLockOverlay({
  expectedPin,
  onUnlock,
}: {
  expectedPin: string;
  onUnlock: () => void;
}) {
  const [entered, setEntered] = useState('');
  const [error, setError] = useState(false);

  const pressDigit = (d: string) => {
    setError(false);
    const next = (entered + d).slice(0, 4);
    setEntered(next);
    if (next.length === 4) {
      if (next === expectedPin) {
        onUnlock();
      } else {
        setError(true);
        setTimeout(() => setEntered(''), 260);
      }
    }
  };

  return (
    <div className="pin-screen">
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
        <div className="brand-logo" style={{ width: 52, height: 52, borderRadius: 16 }}>
          <Lock size={24} />
        </div>
        <div style={{ fontSize: 20, fontWeight: 700 }}>محفظتي</div>
        <div style={{ fontSize: 13, color: error ? '#ffffff' : 'var(--text-muted)' }}>
          {error ? 'الرمز السري غير صحيح، حاول مجدداً' : 'أدخل الرمز السري للدخول'}
        </div>
      </div>

      <div className="pin-dots">
        {[0, 1, 2, 3].map((idx) => (
          <div key={idx} className={`pin-dot ${idx < entered.length ? 'filled' : ''}`} />
        ))}
      </div>

      <div className="pin-pad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
          <button key={digit} type="button" className="pin-key" onClick={() => pressDigit(digit)}>
            {digit}
          </button>
        ))}
        <div />
        <button type="button" className="pin-key" onClick={() => pressDigit('0')}>
          0
        </button>
        <button
          type="button"
          className="pin-key"
          onClick={() => setEntered((prev) => prev.slice(0, -1))}
          aria-label="مسح"
        >
          <Delete size={22} />
        </button>
      </div>
    </div>
  );
}
