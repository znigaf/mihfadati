import type { CreditEntry, Subscription, SubscriptionCycle } from '../types';

export const MOROCCAN_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'ماي',
  'يونيو',
  'يوليوز',
  'غشت',
  'شتنبر',
  'أكتوبر',
  'نونبر',
  'دجنبر',
];

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMonthKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function monthKeyFromISO(isoDate: string): string {
  if (/^\d{4}-\d{2}/.test(isoDate)) {
    return isoDate.slice(0, 7);
  }
  return getMonthKey();
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const date = new Date(Number(yStr), Number(mStr) - 1 + delta, 1);
  return getMonthKey(date);
}

export function formatMonthArabic(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const mIdx = Number(mStr) - 1;
  const monthName = MOROCCAN_MONTHS[mIdx] ?? mStr;
  return `${monthName} ${yStr}`;
}

export function formatDateArabic(isoDate: string): string {
  if (!isoDate) return '';
  const today = getTodayISO();
  if (isoDate === today) return 'اليوم';

  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yIso = `${yesterdayDate.getFullYear()}-${String(yesterdayDate.getMonth() + 1).padStart(2, '0')}-${String(yesterdayDate.getDate()).padStart(2, '0')}`;
  if (isoDate === yIso) return 'أمس';

  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const year = Number(parts[0]);
  const month = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const monthName = MOROCCAN_MONTHS[month] ?? parts[1];
  const currentYear = new Date().getFullYear();
  return year === currentYear ? `${day} ${monthName}` : `${day} ${monthName} ${year}`;
}

export function formatNumber(value: number, maxDecimals = 2): string {
  if (!Number.isFinite(value)) return '0';
  const rounded = Math.round(value * 100) / 100;
  const isWhole = Math.abs(rounded - Math.round(rounded)) < 0.001;
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: isWhole ? 0 : maxDecimals,
  }).format(rounded);
}

export function formatMoney(amount: number, currency = 'د.م.'): string {
  const abs = Math.abs(amount);
  const sign = amount < -0.004 ? '-' : '';
  const hasArabic = /[\u0600-\u06FF]/.test(currency);
  if (hasArabic) {
    // Keep sign+number LTR and Arabic currency strictly RTL so trailing dot in "د.م." never flips
    return `\u2066${sign}${formatNumber(abs)}\u2069 \u2067${currency}\u2069`;
  }
  return `\u2066${sign}${formatNumber(abs)} ${currency}\u2069`;
}

export function formatPeopleCount(count: number): string {
  if (count === 1) return 'شخص واحد';
  if (count === 2) return 'شخصان';
  if (count >= 3 && count <= 10) return `${count} أشخاص`;
  return `${count} شخص`;
}

export function calcPercent(part: number, total: number): number {
  if (!Number.isFinite(part) || !Number.isFinite(total) || total <= 0) return 0;
  return Math.max(0, (part / total) * 100);
}

export function formatPercent(part: number, total: number): string {
  const pct = calcPercent(part, total);
  if (pct === 0) return '\u20660%\u2069';
  if (pct < 0.1) return '\u2066<0.1%\u2069';
  const rounded = Math.round(pct * 10) / 10;
  return `\u2066${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)}%\u2069`;
}

export function getSubscriptionMonthlyCost(sub: Subscription): number {
  return sub.cycle === 'monthly' ? sub.amount : sub.amount / 12;
}

export function getSubscriptionYearlyCost(sub: Subscription): number {
  return sub.cycle === 'yearly' ? sub.amount : sub.amount * 12;
}

function clampDayInMonth(year: number, monthIndex: number, day: number): Date {
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  return new Date(year, monthIndex, Math.min(day, lastDay));
}

export function getNextRenewalInfo(
  startDate: string,
  cycle: SubscriptionCycle
): { nextDate: Date; formattedDate: string; daysLeft: number; badge: string } {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const parts = startDate.split('-').map(Number);
  const sYear = parts[0] || now.getFullYear();
  const sMonth = (parts[1] || now.getMonth() + 1) - 1;
  const sDay = parts[2] || now.getDate();

  let candidate = clampDayInMonth(sYear, sMonth, sDay);

  if (candidate < todayStart) {
    if (cycle === 'monthly') {
      candidate = clampDayInMonth(todayStart.getFullYear(), todayStart.getMonth(), sDay);
      if (candidate < todayStart) {
        candidate = clampDayInMonth(todayStart.getFullYear(), todayStart.getMonth() + 1, sDay);
      }
    } else {
      candidate = clampDayInMonth(todayStart.getFullYear(), sMonth, sDay);
      if (candidate < todayStart) {
        candidate = clampDayInMonth(todayStart.getFullYear() + 1, sMonth, sDay);
      }
    }
  }

  const diffMs = candidate.getTime() - todayStart.getTime();
  const daysLeft = Math.round(diffMs / 86400000);

  let badge: string;
  if (daysLeft === 0) badge = 'اليوم';
  else if (daysLeft === 1) badge = 'غداً';
  else if (daysLeft === 2) badge = 'بعد يومين';
  else if (daysLeft <= 10) badge = `بعد ${daysLeft} أيام`;
  else badge = `بعد ${daysLeft} يوم`;

  const iso = `${candidate.getFullYear()}-${String(candidate.getMonth() + 1).padStart(2, '0')}-${String(candidate.getDate()).padStart(2, '0')}`;
  const formattedDate = `${candidate.getDate()} ${MOROCCAN_MONTHS[candidate.getMonth()]}${
    candidate.getFullYear() !== now.getFullYear() ? ` ${candidate.getFullYear()}` : ''
  }`;

  return { nextDate: candidate, formattedDate: iso === getTodayISO() ? 'اليوم' : formattedDate, daysLeft, badge };
}

export function getCreditStats(entry: CreditEntry): {
  totalPrincipal: number;
  totalPaid: number;
  remaining: number;
  progress: number;
} {
  let additions = 0;
  let paid = 0;
  for (const tx of entry.transactions) {
    if (tx.type === 'addition') additions += tx.amount;
    else paid += tx.amount;
  }
  const totalPrincipal = entry.initialAmount + additions;
  const remaining = entry.settled ? 0 : Math.max(0, Math.round((totalPrincipal - paid) * 100) / 100);
  const progress = totalPrincipal > 0 ? Math.min(100, (paid / totalPrincipal) * 100) : 100;
  return { totalPrincipal, totalPaid: paid, remaining, progress };
}

/**
 * Safe arithmetic evaluator for basic wallet calculations (+, -, *, /, %).
 * Never uses eval() or Function().
 */
export function evaluateExpression(raw: string): number | null {
  const cleaned = raw
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/,/g, '.')
    .replace(/\s+/g, '');

  if (!cleaned) return null;
  if (!/^[0-9+\-*/.%()]+$/.test(cleaned)) return null;

  // Tokenize
  const tokens: string[] = [];
  let i = 0;
  while (i < cleaned.length) {
    const ch = cleaned[i];
    if (/[0-9.]/.test(ch)) {
      let num = ch;
      i++;
      while (i < cleaned.length && /[0-9.]/.test(cleaned[i])) {
        num += cleaned[i++];
      }
      if ((num.match(/\./g) || []).length > 1) return null;
      tokens.push(num);
    } else if ('+-*/()%'.includes(ch)) {
      tokens.push(ch);
      i++;
    } else {
      return null;
    }
  }

  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseExpression(): number {
    let left = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number {
    let left = parseUnary();
    while (peek() === '*' || peek() === '/') {
      const op = consume();
      const right = parseUnary();
      if (op === '*') left *= right;
      else {
        if (right === 0) throw new Error('DIV_ZERO');
        left /= right;
      }
    }
    return left;
  }

  function parseUnary(): number {
    if (peek() === '+') {
      consume();
      return parseUnary();
    }
    if (peek() === '-') {
      consume();
      return -parseUnary();
    }
    let val = parsePrimary();
    while (peek() === '%') {
      consume();
      val /= 100;
    }
    return val;
  }

  function parsePrimary(): number {
    const tok = peek();
    if (tok === '(') {
      consume();
      const val = parseExpression();
      if (consume() !== ')') throw new Error('MISMATCH_PAREN');
      return val;
    }
    if (tok !== undefined && /^[0-9.]+$/.test(tok)) {
      consume();
      const n = Number(tok);
      if (!Number.isFinite(n)) throw new Error('NAN');
      return n;
    }
    throw new Error('UNEXPECTED');
  }

  try {
    const result = parseExpression();
    if (pos !== tokens.length || !Number.isFinite(result)) return null;
    return Math.round(result * 10000) / 10000;
  } catch {
    return null;
  }
}
