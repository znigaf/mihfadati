import { useState } from 'react';
import { Calendar, PauseCircle, Plus, Repeat } from 'lucide-react';
import type { Subscription, SubscriptionCycle } from '../types';
import {
  formatMoney,
  formatPercent,
  getNextRenewalInfo,
  getSubscriptionMonthlyCost,
  getSubscriptionYearlyCost,
} from '../utils/format';

interface SubscriptionsViewProps {
  subscriptions: Subscription[];
  monthlyIncome: number;
  currency: string;
  onAddSubscription: () => void;
  onEditSubscription: (sub: Subscription) => void;
}

export function SubscriptionsView({
  subscriptions,
  monthlyIncome,
  currency,
  onAddSubscription,
  onEditSubscription,
}: SubscriptionsViewProps) {
  const [filter, setFilter] = useState<'all' | SubscriptionCycle>('all');

  const activeSubs = subscriptions.filter((s) => s.active);
  const monthlyTotal = activeSubs.reduce((sum, s) => sum + getSubscriptionMonthlyCost(s), 0);
  const yearlyTotal = activeSubs.reduce((sum, s) => sum + getSubscriptionYearlyCost(s), 0);

  const activeMonthlyCount = activeSubs.filter((s) => s.cycle === 'monthly').length;
  const activeYearlyCount = activeSubs.filter((s) => s.cycle === 'yearly').length;

  const filtered = subscriptions
    .filter((s) => (filter === 'all' ? true : s.cycle === filter))
    .map((sub) => ({
      sub,
      renewal: getNextRenewalInfo(sub.startDate, sub.cycle),
    }))
    .sort((a, b) => {
      if (a.sub.active !== b.sub.active) return a.sub.active ? -1 : 1;
      return a.renewal.daysLeft - b.renewal.daysLeft;
    });

  return (
    <>
      {/* Summary Hero */}
      <section className="hero-card">
        <div className="hero-top">
          <div>
            <div className="hero-caption">المعدل الشهري للاشتراكات</div>
            <div className="hero-amount num" style={{ fontSize: 30 }}>
              {formatMoney(monthlyTotal, currency)}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
            <span className="badge bright num" style={{ fontSize: 13, padding: '5px 11px' }}>
              {monthlyIncome > 0 ? formatPercent(monthlyTotal, monthlyIncome) : `${activeSubs.length} نشط`}
            </span>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              {monthlyIncome > 0 ? 'من الشهرية' : 'اشتراك نشط'}
            </span>
          </div>
        </div>

        <div className="hero-metrics" style={{ gridTemplateColumns: '1fr 1fr' }}>
          <div className="metric-box">
            <span className="metric-label">التكلفة السنوية الإجمالية</span>
            <span className="metric-val num">{formatMoney(yearlyTotal, currency)}</span>
          </div>
          <div className="metric-box">
            <span className="metric-label">تفصيل النشطة</span>
            <span className="metric-val muted">
              {activeMonthlyCount} شهري • {activeYearlyCount} سنوي
            </span>
          </div>
        </div>
      </section>

      {/* Add CTA */}
      <button type="button" className="btn-primary" onClick={onAddSubscription}>
        <Plus size={18} strokeWidth={2.4} />
        <span>إضافة اشتراك جديد</span>
      </button>

      {/* Filter Bar */}
      <div className="segmented cols-3" role="tablist" aria-label="تصفية الاشتراكات">
        <button
          type="button"
          className={`seg-btn ${filter === 'all' ? 'active' : ''}`}
          onClick={() => setFilter('all')}
        >
          الكل ({subscriptions.length})
        </button>
        <button
          type="button"
          className={`seg-btn ${filter === 'monthly' ? 'active' : ''}`}
          onClick={() => setFilter('monthly')}
        >
          شهري ({subscriptions.filter((s) => s.cycle === 'monthly').length})
        </button>
        <button
          type="button"
          className={`seg-btn ${filter === 'yearly' ? 'active' : ''}`}
          onClick={() => setFilter('yearly')}
        >
          سنوي ({subscriptions.filter((s) => s.cycle === 'yearly').length})
        </button>
      </div>

      {/* Subscriptions List */}
      {filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            <Repeat size={22} />
          </div>
          <div className="empty-title">لا توجد اشتراكات مسجلة</div>
          <div className="empty-desc">
            أضف اشتراكاتك الشهرية أو السنوية مع تاريخ التجديد لحساب حصتها تلقائياً من شهريتك.
          </div>
        </div>
      ) : (
        <div className="stack-list">
          {filtered.map(({ sub, renewal }) => {
            const monthlyEq = getSubscriptionMonthlyCost(sub);
            return (
              <div
                key={sub.id}
                className="row-card clickable"
                style={{ opacity: sub.active ? 1 : 0.52 }}
                role="button"
                tabIndex={0}
                onClick={() => onEditSubscription(sub)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onEditSubscription(sub);
                  }
                }}
              >
                <div className="row-main">
                  <div className="row-icon">
                    {sub.active ? <Repeat size={17} /> : <PauseCircle size={17} />}
                  </div>
                  <div className="row-info">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span className="row-title">{sub.name}</span>
                      <span className={`badge ${sub.cycle === 'monthly' ? 'bright' : 'outline'}`}>
                        {sub.cycle === 'monthly' ? 'شهري' : 'سنوي'}
                      </span>
                      {!sub.active && <span className="badge">متوقف</span>}
                    </div>
                    <div className="row-meta">
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Calendar size={12} />
                        <span>يتجدد {renewal.formattedDate}</span>
                      </span>
                      {sub.active && (
                        <>
                          <span>•</span>
                          <span style={{ color: renewal.daysLeft <= 3 ? '#ffffff' : 'var(--text-secondary)' }}>
                            {renewal.badge}
                          </span>
                        </>
                      )}
                    </div>
                    {sub.note && (
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 3 }}>{sub.note}</div>
                    )}
                  </div>
                </div>

                <div className="row-end">
                  <div className="row-amount num">{formatMoney(sub.amount, currency)}</div>
                  {sub.cycle === 'yearly' ? (
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }} className="num">
                      ≈ {formatMoney(monthlyEq, currency)}/شهر
                    </span>
                  ) : (
                    monthlyIncome > 0 &&
                    sub.active && (
                      <span style={{ fontSize: 11, color: 'var(--text-muted)' }} className="num">
                        {formatPercent(monthlyEq, monthlyIncome)}
                      </span>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
