import { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, CheckCircle2, Plus, PlusCircle, Users } from 'lucide-react';
import type { CreditDirection, CreditEntry } from '../types';
import { formatDateArabic, formatMoney, formatPeopleCount, getCreditStats } from '../utils/format';

interface CreditsViewProps {
  credits: CreditEntry[];
  currency: string;
  direction: CreditDirection;
  onChangeDirection: (dir: CreditDirection) => void;
  onAddCredit: (direction: CreditDirection) => void;
  onOpenCreditDetail: (credit: CreditEntry) => void;
  onQuickSettle: (creditId: string) => void;
}

export function CreditsView({
  credits,
  currency,
  direction,
  onChangeDirection,
  onAddCredit,
  onOpenCreditDetail,
  onQuickSettle,
}: CreditsViewProps) {
  const [statusFilter, setStatusFilter] = useState<'active' | 'settled'>('active');

  let totalOweThem = 0;
  let countOweThem = 0;
  let totalOwedToMe = 0;
  let countOwedToMe = 0;

  for (const c of credits) {
    if (c.settled) continue;
    const { remaining } = getCreditStats(c);
    if (remaining <= 0) continue;
    if (c.direction === 'owe_them') {
      totalOweThem += remaining;
      countOweThem++;
    } else {
      totalOwedToMe += remaining;
      countOwedToMe++;
    }
  }

  const netCredits = totalOwedToMe - totalOweThem;

  const dirCredits = credits.filter((c) => c.direction === direction);
  const activeCount = dirCredits.filter((c) => !c.settled).length;
  const settledCount = dirCredits.filter((c) => c.settled).length;

  const visibleCredits = dirCredits
    .filter((c) => (statusFilter === 'active' ? !c.settled : c.settled))
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));

  return (
    <>
      {/* Dual Split Summary */}
      <div className="split-grid">
        <button
          type="button"
          className={`mini-stat-card ${direction === 'owe_them' ? 'active-border' : ''}`}
          onClick={() => onChangeDirection('owe_them')}
        >
          <div className="mini-stat-head">
            <span>يتسالوني (عليّ)</span>
            <ArrowDownLeft size={16} />
          </div>
          <div className="mini-stat-val num">{formatMoney(totalOweThem, currency)}</div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            {countOweThem === 0 ? 'لا يوجد' : formatPeopleCount(countOweThem)}
          </div>
        </button>

        <button
          type="button"
          className={`mini-stat-card ${direction === 'owed_to_me' ? 'active-border' : ''}`}
          onClick={() => onChangeDirection('owed_to_me')}
        >
          <div className="mini-stat-head">
            <span>تسلفتهم (لي)</span>
            <ArrowUpRight size={16} />
          </div>
          <div className="mini-stat-val num">{formatMoney(totalOwedToMe, currency)}</div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            {countOwedToMe === 0 ? 'لا يوجد' : formatPeopleCount(countOwedToMe)}
          </div>
        </button>
      </div>

      {/* Net strip */}
      <div
        className="card"
        style={{
          padding: '12px 16px',
          borderRadius: 16,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>صافي الكريديات (لي − عليّ)</span>
        <span className="num" style={{ fontSize: 14, fontWeight: 700 }}>
          {netCredits > 0 ? `+${formatMoney(netCredits, currency)}` : formatMoney(netCredits, currency)}
        </span>
      </div>

      {/* Direction Segmented Control */}
      <div className="segmented" role="tablist" aria-label="نوع الكريدي">
        <button
          type="button"
          role="tab"
          aria-selected={direction === 'owe_them'}
          className={`seg-btn ${direction === 'owe_them' ? 'active-solid' : ''}`}
          onClick={() => onChangeDirection('owe_them')}
        >
          <ArrowDownLeft size={15} />
          <span>يتسالوني</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={direction === 'owed_to_me'}
          className={`seg-btn ${direction === 'owed_to_me' ? 'active-solid' : ''}`}
          onClick={() => onChangeDirection('owed_to_me')}
        >
          <ArrowUpRight size={15} />
          <span>تسلفتهم</span>
        </button>
      </div>

      {/* Add Credit CTA */}
      <button type="button" className="btn-primary" onClick={() => onAddCredit(direction)}>
        <Plus size={18} strokeWidth={2.4} />
        <span>
          {direction === 'owe_them' ? 'إضافة شخص يتسالني' : 'إضافة شخص تسلفتو'}
        </span>
      </button>

      {/* Active vs Settled Filter */}
      <div className="segmented" style={{ background: 'transparent', border: 'none', padding: 0, gap: 8 }}>
        <button
          type="button"
          className={`pill-tab ${statusFilter === 'active' ? 'active' : ''}`}
          style={{ justifyContent: 'center' }}
          onClick={() => setStatusFilter('active')}
        >
          جارية ({activeCount})
        </button>
        <button
          type="button"
          className={`pill-tab ${statusFilter === 'settled' ? 'active' : ''}`}
          style={{ justifyContent: 'center' }}
          onClick={() => setStatusFilter('settled')}
        >
          مخلّصة ({settledCount})
        </button>
      </div>

      {/* Credits List */}
      {visibleCredits.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            <Users size={22} />
          </div>
          <div className="empty-title">
            {statusFilter === 'settled'
              ? 'لا توجد كريديات مخلّصة بعد'
              : direction === 'owe_them'
                ? 'ما كاين حتى واحد كيتسالك'
                : 'ما تسلفتي لحتى واحد حالياً'}
          </div>
          <div className="empty-desc">
            {direction === 'owe_them'
              ? 'أي شخص يتسالك مبلغ سجّله هنا مع التاريخ والسبب، وتقدر تنقّص منه بالدفعات.'
              : 'أي شخص تسلفتيه مبلغ سجّله هنا باش يبقى باين عندك حتى يرجّع لك.'}
          </div>
        </div>
      ) : (
        <div className="stack-list">
          {visibleCredits.map((entry) => {
            const stats = getCreditStats(entry);
            const initial = entry.personName.trim().charAt(0) || '؟';
            return (
              <div
                key={entry.id}
                className="card"
                style={{
                  padding: 15,
                  borderRadius: 18,
                  opacity: entry.settled ? 0.65 : 1,
                }}
              >
                <div
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, cursor: 'pointer' }}
                  role="button"
                  tabIndex={0}
                  onClick={() => onOpenCreditDetail(entry)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onOpenCreditDetail(entry);
                    }
                  }}
                >
                  <div className="row-main">
                    <div className="row-icon avatar">{initial}</div>
                    <div className="row-info">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span className="row-title">{entry.personName}</span>
                        {entry.settled && <span className="badge">مخلّص</span>}
                      </div>
                      <div className="row-meta">
                        <span>{formatDateArabic(entry.date)}</span>
                        {entry.note && (
                          <>
                            <span>•</span>
                            <span>{entry.note}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="row-end">
                    <div className="row-amount num">
                      {entry.settled
                        ? formatMoney(stats.totalPrincipal, currency)
                        : formatMoney(stats.remaining, currency)}
                    </div>
                    {!entry.settled && stats.totalPaid > 0 && (
                      <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        من أصل <span className="num">{formatMoney(stats.totalPrincipal, currency)}</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Partial Payment Progress */}
                {!entry.settled && stats.totalPaid > 0 && (
                  <div style={{ marginTop: 12 }}>
                    <div className="progress-track thin">
                      <div className="progress-seg" style={{ width: `${stats.progress}%`, background: '#d4d4d8' }} />
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        marginTop: 5,
                        fontSize: 11,
                        color: 'var(--text-muted)',
                      }}
                    >
                      <span>
                        مدفوع: <span className="num">{formatMoney(stats.totalPaid, currency)}</span>
                      </span>
                      <span className="num">{Math.round(stats.progress)}%</span>
                    </div>
                  </div>
                )}

                {/* Quick Action Bar for Active Credits */}
                {!entry.settled && (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: 8,
                      marginTop: 12,
                      paddingTop: 12,
                      borderTop: '1px solid var(--border-hairline)',
                    }}
                  >
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ minHeight: 38, padding: '7px 10px', fontSize: 12, borderRadius: 11 }}
                      onClick={() => onOpenCreditDetail(entry)}
                    >
                      <PlusCircle size={14} />
                      <span>دفعة / تفاصيل</span>
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{
                        minHeight: 38,
                        padding: '7px 10px',
                        fontSize: 12,
                        borderRadius: 11,
                        background: 'rgba(255,255,255,0.09)',
                      }}
                      onClick={() => onQuickSettle(entry.id)}
                    >
                      <CheckCircle2 size={14} />
                      <span>تخلّص بالكامل</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
