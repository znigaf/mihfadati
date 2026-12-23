import { useState } from 'react';
import { ArrowDownLeft, Delete, PlusCircle } from 'lucide-react';
import { BottomSheet } from './BottomSheet';
import { evaluateExpression, formatMoney, formatNumber, formatPercent } from '../utils/format';

interface CalculatorSheetProps {
  open: boolean;
  onClose: () => void;
  monthlyIncome: number;
  currency: string;
  onSaveAsExpense: (amount: number) => void;
  onSaveAsCredit: (amount: number) => void;
}

const OPERATORS = ['+', '−', '×', '÷'];

export function CalculatorSheet({
  open,
  onClose,
  monthlyIncome,
  currency,
  onSaveAsExpense,
  onSaveAsCredit,
}: CalculatorSheetProps) {
  const [expr, setExpr] = useState('');
  const [evaluated, setEvaluated] = useState(false);

  const liveValue = evaluateExpression(expr);
  const displayValue = liveValue !== null ? formatNumber(liveValue, 2) : expr || '0';
  const positiveResult = liveValue !== null && liveValue > 0 ? Math.round(liveValue * 100) / 100 : null;

  const appendChar = (ch: string) => {
    const isOp = OPERATORS.includes(ch);
    if (evaluated) {
      if (isOp && liveValue !== null) {
        setExpr(`${liveValue}${ch}`);
        setEvaluated(false);
        return;
      }
      if (!isOp && ch !== '%') {
        setExpr(ch === '.' ? '0.' : ch);
        setEvaluated(false);
        return;
      }
      setEvaluated(false);
    }

    setExpr((prev) => {
      if (!prev) {
        if (ch === '.') return '0.';
        if (isOp && ch !== '−') return '';
        if (ch === '%') return '';
        return ch;
      }
      const last = prev[prev.length - 1];
      if (isOp && OPERATORS.includes(last)) {
        return prev.slice(0, -1) + ch;
      }
      if (ch === '.') {
        const lastSegment = prev.split(/[+−×÷]/).pop() ?? '';
        if (lastSegment.includes('.')) return prev;
        if (!lastSegment) return `${prev}0.`;
      }
      return prev + ch;
    });
  };

  const handleEquals = () => {
    if (liveValue === null) return;
    setExpr(String(Math.round(liveValue * 100) / 100));
    setEvaluated(true);
  };

  const handleClear = () => {
    setExpr('');
    setEvaluated(false);
  };

  const handleBackspace = () => {
    setEvaluated(false);
    setExpr((prev) => prev.slice(0, -1));
  };

  return (
    <BottomSheet open={open} title="حاسبة المحفظة" onClose={onClose}>
      <div className="calc-display">
        <div className="calc-expr">{expr || '0'}</div>
        <div className="calc-result">{displayValue}</div>
        <div className="calc-pct-hint">
          <span>
            {positiveResult !== null
              ? formatMoney(positiveResult, currency)
              : `أدخل عملية حسابية (${currency})`}
          </span>
          {positiveResult !== null && monthlyIncome > 0 && (
            <span className="badge bright">
              <span className="ltr-num">{formatPercent(positiveResult, monthlyIncome)}</span> من الشهرية
            </span>
          )}
        </div>
      </div>

      <div className="calc-grid">
        <button type="button" className="calc-key fn" onClick={handleClear}>
          C
        </button>
        <button type="button" className="calc-key fn" onClick={handleBackspace} aria-label="مسح رقم">
          <Delete size={19} />
        </button>
        <button type="button" className="calc-key fn" onClick={() => appendChar('%')}>
          %
        </button>
        <button type="button" className="calc-key op" onClick={() => appendChar('÷')}>
          ÷
        </button>

        <button type="button" className="calc-key" onClick={() => appendChar('7')}>
          7
        </button>
        <button type="button" className="calc-key" onClick={() => appendChar('8')}>
          8
        </button>
        <button type="button" className="calc-key" onClick={() => appendChar('9')}>
          9
        </button>
        <button type="button" className="calc-key op" onClick={() => appendChar('×')}>
          ×
        </button>

        <button type="button" className="calc-key" onClick={() => appendChar('4')}>
          4
        </button>
        <button type="button" className="calc-key" onClick={() => appendChar('5')}>
          5
        </button>
        <button type="button" className="calc-key" onClick={() => appendChar('6')}>
          6
        </button>
        <button type="button" className="calc-key op" onClick={() => appendChar('−')}>
          −
        </button>

        <button type="button" className="calc-key" onClick={() => appendChar('1')}>
          1
        </button>
        <button type="button" className="calc-key" onClick={() => appendChar('2')}>
          2
        </button>
        <button type="button" className="calc-key" onClick={() => appendChar('3')}>
          3
        </button>
        <button type="button" className="calc-key op" onClick={() => appendChar('+')}>
          +
        </button>

        <button type="button" className="calc-key" style={{ gridColumn: 'span 2' }} onClick={() => appendChar('0')}>
          0
        </button>
        <button type="button" className="calc-key" onClick={() => appendChar('.')}>
          .
        </button>
        <button type="button" className="calc-key eq" onClick={handleEquals}>
          =
        </button>
      </div>

      {positiveResult !== null && (
        <div className="quick-actions-row" style={{ marginTop: 14 }}>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              onClose();
              onSaveAsExpense(positiveResult);
            }}
          >
            <PlusCircle size={17} />
            <span>حفظ كمصروف</span>
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              onClose();
              onSaveAsCredit(positiveResult);
            }}
          >
            <ArrowDownLeft size={17} />
            <span>حفظ ككريدي</span>
          </button>
        </div>
      )}
    </BottomSheet>
  );
}
