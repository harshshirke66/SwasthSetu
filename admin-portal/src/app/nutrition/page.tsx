import React from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import { getNutritionCases, getPlatformStats } from '@/lib/data-service';
import {
  AlertTriangle,
  Apple,
  Baby,
  Clock,
  GitPullRequest,
} from 'lucide-react';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function NutritionPage() {
  const [cases, stats] = await Promise.all([getNutritionCases(), getPlatformStats()]);

  return (
    <>
      <Header
        title="Newborn & Child Nutrition Monitoring"
        subtitle="Unresolved nutrition risk, overdue check-ups, referrals and ASHA audit trail for under-5 children"
      />

      <main className="main-content">
        <div className="stats-grid" style={{ marginBottom: '24px' }}>
          <div className="stat-card">
            <div>
              <div className="stat-info-title">Open Cases</div>
              <div className="stat-info-value">{stats.nutritionCasesTotal}</div>
              <div className="stat-info-sub">Risk, overdue & referral queue</div>
            </div>
            <div className="stat-icon-wrapper" style={{ background: '#ECFDF5', color: '#047857' }}>
              <Apple size={24} />
            </div>
          </div>
          <div className="stat-card">
            <div>
              <div className="stat-info-title">Nutrition Risk</div>
              <div className="stat-info-value" style={{ color: '#DC2626' }}>
                {stats.nutritionRiskOpen}
              </div>
              <div className="stat-info-sub" style={{ color: '#DC2626', fontWeight: 600 }}>
                MUAC / feeding / worker flags
              </div>
            </div>
            <div className="stat-icon-wrapper" style={{ background: '#FEE2E2', color: '#DC2626' }}>
              <AlertTriangle size={24} />
            </div>
          </div>
          <div className="stat-card">
            <div>
              <div className="stat-info-title">Overdue Check-ups</div>
              <div className="stat-info-value" style={{ color: '#D97706' }}>
                {stats.nutritionOverdue}
              </div>
              <div className="stat-info-sub">Past nextCheckupDue</div>
            </div>
            <div className="stat-icon-wrapper" style={{ background: '#FEF3C7', color: '#D97706' }}>
              <Clock size={24} />
            </div>
          </div>
          <div className="stat-card">
            <div>
              <div className="stat-info-title">Pending Referrals</div>
              <div className="stat-info-value" style={{ color: '#7C3AED' }}>
                {stats.nutritionReferralsPending}
              </div>
              <div className="stat-info-sub">PENDING / REFERRED</div>
            </div>
            <div className="stat-icon-wrapper" style={{ background: '#EDE9FE', color: '#7C3AED' }}>
              <GitPullRequest size={24} />
            </div>
          </div>
        </div>

        <div className="card-container">
          <div className="card-header">
            <div>
              <h3 className="card-title">Child nutrition follow-up queue</h3>
              <p className="card-subtitle">
                Linked to family profiles via SwasthSetu child health cards (SS-CH-*) — not fake ABHA
              </p>
            </div>
            <Link href="/citizens" className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '12px' }}>
              Citizen roster →
            </Link>
          </div>

          {cases.length === 0 ? (
            <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
              <Baby size={32} color="#94A3B8" style={{ margin: '0 auto 10px auto' }} />
              <div style={{ fontWeight: 700, color: 'var(--text-heading)' }}>No open nutrition cases</div>
              <div style={{ fontSize: '12px', marginTop: '4px' }}>
                When parents register newborns or ASHA workers flag growth risk, cases appear here.
              </div>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr style={{ textAlign: 'left', color: 'var(--text-muted)', borderBottom: '1px solid var(--border)' }}>
                    <th style={{ padding: '10px 12px', fontWeight: 700 }}>Child</th>
                    <th style={{ padding: '10px 12px', fontWeight: 700 }}>Card / Category</th>
                    <th style={{ padding: '10px 12px', fontWeight: 700 }}>Household</th>
                    <th style={{ padding: '10px 12px', fontWeight: 700 }}>Growth</th>
                    <th style={{ padding: '10px 12px', fontWeight: 700 }}>Next due</th>
                    <th style={{ padding: '10px 12px', fontWeight: 700 }}>Status</th>
                    <th style={{ padding: '10px 12px', fontWeight: 700 }}>Audit</th>
                  </tr>
                </thead>
                <tbody>
                  {cases.map((c) => (
                    <tr key={c.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '12px' }}>
                        <div style={{ fontWeight: 700, color: 'var(--text-heading)' }}>{c.childName}</div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                          {c.age}
                          {c.guardianName ? ` · Guardian: ${c.guardianName}` : ''}
                        </div>
                      </td>
                      <td style={{ padding: '12px' }}>
                        <div style={{ fontFamily: 'monospace', fontSize: '12px' }}>
                          {c.childHealthCardId || '—'}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{c.memberCategory}</div>
                      </td>
                      <td style={{ padding: '12px' }}>
                        <div>{c.householdName}</div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                          {c.village || c.serviceArea} · {c.householdPhone}
                        </div>
                      </td>
                      <td style={{ padding: '12px' }}>
                        {c.lastWeightKg ? `${c.lastWeightKg} kg` : '—'}
                        {c.lastLengthCm ? ` / ${c.lastLengthCm} cm` : ''}
                      </td>
                      <td style={{ padding: '12px' }}>
                        <span
                          style={{
                            color: c.checkupOverdue ? '#DC2626' : 'inherit',
                            fontWeight: c.checkupOverdue ? 700 : 400,
                          }}
                        >
                          {c.nextCheckupDue || '—'}
                          {c.checkupOverdue ? ' (overdue)' : ''}
                        </span>
                      </td>
                      <td style={{ padding: '12px' }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                          {c.nutritionRisk ? (
                            <span className="badge" style={{ background: '#FEE2E2', color: '#991B1B' }}>
                              Risk
                            </span>
                          ) : null}
                          {c.referralStatus !== 'NONE' ? (
                            <span className="badge" style={{ background: '#EDE9FE', color: '#5B21B6' }}>
                              {c.referralStatus}
                            </span>
                          ) : null}
                          {!c.nutritionRisk && c.referralStatus === 'NONE' && c.checkupOverdue ? (
                            <span className="badge" style={{ background: '#FEF3C7', color: '#92400E' }}>
                              Follow-up
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td style={{ padding: '12px', fontSize: '11px', color: 'var(--text-muted)', maxWidth: 180 }}>
                        {c.nutritionRiskFlaggedBy ? `Flagged: ${c.nutritionRiskFlaggedBy}` : '—'}
                        {c.nutritionRiskReasons ? (
                          <div style={{ marginTop: 2 }}>{c.nutritionRiskReasons}</div>
                        ) : null}
                        {c.nutritionResolvedBy ? (
                          <div style={{ marginTop: 2 }}>Resolved: {c.nutritionResolvedBy}</div>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
