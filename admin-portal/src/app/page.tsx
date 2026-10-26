import React from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import {
  getPlatformStats,
  getVisitProofs,
  getCitizenRequests,
  getCitizens,
  getNutritionCases,
} from '@/lib/data-service';
import {
  Users,
  AlertTriangle,
  MapPin,
  ShieldCheck,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  TrendingUp,
  Stethoscope,
  HeartPulse,
  Baby,
  CalendarCheck2,
  Syringe,
  Home,
  UserCheck,
  GitPullRequest,
  Wallet,
  Activity,
  Apple,
} from 'lucide-react';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function DashboardPage() {
  const [stats, recentVisits, citizenRequests, citizens, nutritionCases] = await Promise.all([
    getPlatformStats(),
    getVisitProofs(),
    getCitizenRequests(),
    getCitizens(),
    getNutritionCases(),
  ]);

  const pendingRequests = citizenRequests.filter((r) => r.status === 'REQUESTED');
  const activeRequests = citizenRequests.slice(0, 5);
  const latestVisits = recentVisits.slice(0, 5);
  const openNutritionCases = nutritionCases.slice(0, 8);

  return (
    <>
      <Header
        title="District Healthcare Command Center"
        subtitle="Unified surveillance of citizen households, doorstep healthcare requests & ASHA field operations"
      />

      <main className="main-content">
        {/* Outbreak GIS Radar Live Access Banner */}
        <div
          style={{
            background: 'linear-gradient(135deg, #072E2D 0%, #0F172A 100%)',
            border: '1px solid rgba(45, 212, 191, 0.25)',
            borderRadius: '16px',
            padding: '18px 24px',
            marginBottom: '24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '16px',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.25)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '12px',
                background: 'rgba(20, 184, 166, 0.15)',
                border: '1px solid rgba(20, 184, 166, 0.35)',
                color: '#2DD4BF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Activity size={24} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#FFFFFF', margin: 0 }}>
                  Disease Outbreak & GIS Epidemic Radar
                </h3>
                <span
                  className="badge badge-success"
                  style={{ fontSize: '10px', padding: '2px 8px', letterSpacing: '0.4px' }}
                >
                  LIVE SURVEILLANCE
                </span>
              </div>
              <p style={{ fontSize: '12.5px', color: '#99F6E4', margin: '4px 0 0 0' }}>
                Real-time geo-spatial tracking of household vitals, febrile clusters, high-risk maternal hotspots & ASHA field radar.
              </p>
            </div>
          </div>

          <Link
            href="/surveillance"
            className="btn btn-primary"
            style={{ fontSize: '13px', padding: '10px 20px', gap: '8px' }}
          >
            Launch GIS Outbreak Radar →
          </Link>
        </div>

        {/* Metric Section 1: Citizen Health Surveillance */}
        <div style={{ marginBottom: '14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h3 style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-heading)' }}>
              Citizen & Household Health Surveillance
            </h3>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Live registration data from the citizen mobile app and community rosters
            </p>
          </div>
          <Link
            href="/citizens"
            style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--primary)', textDecoration: 'none' }}
          >
            View Full Citizen Roster →
          </Link>
        </div>

        <div className="stats-grid" style={{ marginBottom: '24px' }}>
          <div className="stat-card">
            <div>
              <div className="stat-info-title">Registered Households</div>
              <div className="stat-info-value">{stats.totalCitizens}</div>
              <div className="stat-info-sub" style={{ color: '#0F766E', fontWeight: 600 }}>
                Primary Citizen Accounts
              </div>
            </div>
            <div className="stat-icon-wrapper" style={{ background: '#E6F7F5', color: '#0F766E' }}>
              <Home size={24} />
            </div>
          </div>

          <div className="stat-card">
            <div>
              <div className="stat-info-title">Family Members Tracked</div>
              <div className="stat-info-value">{stats.totalFamilyMembers}</div>
              <div className="stat-info-sub">Children, Mothers & Elders</div>
            </div>
            <div className="stat-icon-wrapper" style={{ background: '#EFF6FF', color: '#2563EB' }}>
              <Users size={24} />
            </div>
          </div>

          <div className="stat-card">
            <div>
              <div className="stat-info-title">Expecting Mothers (ANC)</div>
              <div className="stat-info-value" style={{ color: '#EC4899' }}>
                {stats.totalPregnant}
              </div>
              <div className="stat-info-sub" style={{ color: '#DB2777', fontWeight: 600 }}>
                Maternal health surveillance
              </div>
            </div>
            <div className="stat-icon-wrapper" style={{ background: '#FCE7F3', color: '#DB2777' }}>
              <Baby size={24} />
            </div>
          </div>

          <div className="stat-card">
            <div>
              <div className="stat-info-title">High-Risk Profiles</div>
              <div className="stat-info-value" style={{ color: '#EF4444' }}>
                {stats.totalHighRiskMembers}
              </div>
              <div className="stat-info-sub" style={{ color: '#DC2626', fontWeight: 600 }}>
                Priority clinical monitoring
              </div>
            </div>
            <div className="stat-icon-wrapper" style={{ background: '#FEE2E2', color: '#DC2626' }}>
              <AlertTriangle size={24} />
            </div>
          </div>
        </div>

        {/* Metric Section 2: Field Healthcare Operations */}
        <div style={{ marginBottom: '14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h3 style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-heading)' }}>
              Field Healthcare Workforce & Operations
            </h3>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              ASHA health workers, doorstep checkup requests, and GPS geofence tracking
            </p>
          </div>
          <Link
            href="/requests"
            style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--primary)', textDecoration: 'none' }}
          >
            Manage Doorstep Requests →
          </Link>
        </div>

        <div className="stats-grid" style={{ marginBottom: '28px' }}>
          <div className="stat-card">
            <div>
              <div className="stat-info-title">Active Field Workers</div>
              <div className="stat-info-value">{stats.activeWorkers}</div>
              <div
                className="stat-info-sub"
                style={{ color: stats.pendingApprovals > 0 ? '#F59E0B' : '#64748B', fontWeight: 600 }}
              >
                {stats.pendingApprovals} pending review
              </div>
            </div>
            <div className="stat-icon-wrapper" style={{ background: '#E6F7F5', color: '#0F766E' }}>
              <UserCheck size={24} />
            </div>
          </div>

          <div className="stat-card">
            <div>
              <div className="stat-info-title">Doorstep Visit Requests</div>
              <div className="stat-info-value">{stats.totalRequests}</div>
              <div
                className="stat-info-sub"
                style={{ color: stats.pendingRequests > 0 ? '#D97706' : '#64748B', fontWeight: 600 }}
              >
                {stats.pendingRequests} awaiting worker allocation
              </div>
            </div>
            <div className="stat-icon-wrapper" style={{ background: '#FEF3C7', color: '#D97706' }}>
              <CalendarCheck2 size={24} />
            </div>
          </div>

          <div className="stat-card">
            <div>
              <div className="stat-info-title">Completed Checkups</div>
              <div className="stat-info-value" style={{ color: '#10B981' }}>
                {stats.completedRequests}
              </div>
              <div className="stat-info-sub">GPS verified doorstep visits</div>
            </div>
            <div className="stat-icon-wrapper" style={{ background: '#D1FAE5', color: '#059669' }}>
              <CheckCircle2 size={24} />
            </div>
          </div>

          <div className="stat-card">
            <div>
              <div className="stat-info-title">Geofenced GPS Accuracy</div>
              <div className="stat-info-value" style={{ color: '#059669' }}>
                {stats.gpsVerificationRate}%
              </div>
              <div className="stat-info-sub">
                {stats.verifiedVisits} verified · {stats.suspiciousVisits} flagged
              </div>
            </div>
            <div className="stat-icon-wrapper" style={{ background: '#D1FAE5', color: '#059669' }}>
              <ShieldCheck size={24} />
            </div>
          </div>
        </div>

        {/* Newborn / Child Nutrition Monitoring */}
        <div style={{ marginBottom: '14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h3 style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-heading)' }}>
              Newborn & Child Nutrition Monitoring
            </h3>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Unresolved nutrition risk, overdue check-ups, and pending referrals from family profiles
            </p>
          </div>
          <Link
            href="/nutrition"
            style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--primary)', textDecoration: 'none' }}
          >
            Open full nutrition board →
          </Link>
        </div>

        <div className="stats-grid" style={{ marginBottom: '16px' }}>
          <div className="stat-card">
            <div>
              <div className="stat-info-title">Open Nutrition Cases</div>
              <div className="stat-info-value">{stats.nutritionCasesTotal}</div>
              <div className="stat-info-sub">Risk, overdue & referral queue</div>
            </div>
            <div className="stat-icon-wrapper" style={{ background: '#ECFDF5', color: '#047857' }}>
              <Apple size={24} />
            </div>
          </div>
          <div className="stat-card">
            <div>
              <div className="stat-info-title">Nutrition Risk Flags</div>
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
              <div className="stat-info-sub">Past nextCheckupDue date</div>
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
              <div className="stat-info-sub">PENDING / REFERRED status</div>
            </div>
            <div className="stat-icon-wrapper" style={{ background: '#EDE9FE', color: '#7C3AED' }}>
              <GitPullRequest size={24} />
            </div>
          </div>
        </div>

        <div className="card-container" style={{ marginBottom: '28px' }}>
          <div className="card-header">
            <div>
              <h3 className="card-title">Unresolved Nutrition Follow-ups</h3>
              <p className="card-subtitle">
                Children with nutrition risk, overdue visits, or open referrals
              </p>
            </div>
          </div>

          {openNutritionCases.length === 0 ? (
            <div style={{ padding: '28px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
              <Baby size={28} color="#94A3B8" style={{ margin: '0 auto 8px auto' }} />
              <div style={{ fontWeight: 700, color: 'var(--text-heading)' }}>No open nutrition cases</div>
              <div style={{ fontSize: '12px', marginTop: '4px' }}>
                Newborn registrations and ASHA nutrition flags will appear here.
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
                  {openNutritionCases.map((c) => (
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
                        <span style={{ color: c.checkupOverdue ? '#DC2626' : 'inherit', fontWeight: c.checkupOverdue ? 700 : 400 }}>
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
                      <td style={{ padding: '12px', fontSize: '11px', color: 'var(--text-muted)', maxWidth: 160 }}>
                        {c.nutritionRiskFlaggedBy
                          ? `Flagged: ${c.nutritionRiskFlaggedBy}`
                          : '—'}
                        {c.nutritionRiskReasons ? (
                          <div style={{ marginTop: 2 }}>{c.nutritionRiskReasons}</div>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Action Prompt Banner if pending citizen requests or worker approvals exist */}
        {(stats.pendingRequests > 0 || stats.pendingApprovals > 0 || stats.nutritionRiskOpen > 0 || stats.nutritionOverdue > 0) && (
          <div
            style={{
              background: 'linear-gradient(90deg, #FEF3C7 0%, #FFFBEB 100%)',
              border: '1px solid #FDE68A',
              borderRadius: 'var(--radius-lg)',
              padding: '16px 24px',
              marginBottom: '28px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  background: '#F59E0B',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#FFFFFF',
                  flexShrink: 0,
                }}
              >
                <AlertTriangle size={20} />
              </div>
              <div>
                <div style={{ fontWeight: '800', color: '#78350F', fontSize: '14.5px' }}>
                  Action Required: {stats.pendingRequests} requests · {stats.pendingApprovals} workers ·{' '}
                  {stats.nutritionRiskOpen + stats.nutritionOverdue} nutrition follow-ups
                </div>
                <div style={{ color: '#92400E', fontSize: '12.5px', marginTop: '2px' }}>
                  Dispatch ASHA workers, review credentials, and escalate unresolved newborn / nutrition cases.
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              {stats.pendingRequests > 0 && (
                <Link href="/requests" className="btn btn-primary" style={{ padding: '8px 16px', fontSize: '12.5px' }}>
                  Dispatch Requests ({stats.pendingRequests})
                </Link>
              )}
              {stats.pendingApprovals > 0 && (
                <Link href="/workers" className="btn btn-secondary" style={{ padding: '8px 16px', fontSize: '12.5px' }}>
                  Review Workers ({stats.pendingApprovals})
                </Link>
              )}
            </div>
          </div>
        )}

        {/* Two-Column Operational Command Center */}
        <div className="dashboard-split-grid">
          {/* Left Column: Live Citizen Healthcare Requests Queue */}
          <div className="card-container" style={{ margin: 0 }}>
            <div className="card-header">
              <div>
                <h3 className="card-title">Live Citizen Doorstep Requests</h3>
                <p className="card-subtitle">Recent visit bookings submitted through the user mobile app</p>
              </div>
              <Link href="/requests" className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '12px' }}>
                View All ({stats.totalRequests})
              </Link>
            </div>

            {activeRequests.length === 0 ? (
              <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
                <CalendarCheck2 size={32} color="#94A3B8" style={{ margin: '0 auto 10px auto' }} />
                <div style={{ fontWeight: '700', color: 'var(--text-heading)' }}>No Active Requests</div>
                <div style={{ fontSize: '12px', marginTop: '4px' }}>
                  Doorstep checkups booked by citizens will stream into this live queue.
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {activeRequests.map((req) => (
                  <div
                    key={req.id}
                    className="request-queue-item"
                  >
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontWeight: '800', color: 'var(--text-heading)', fontSize: '14px' }}>
                          {req.patientName}
                        </span>
                        <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                          ({req.patientRelationship} · {req.patientAge} yrs)
                        </span>

                        {req.patientPregnant && (
                          <span
                            className="badge badge-info"
                            style={{ background: '#FCE7F3', color: '#BE185D', padding: '2px 6px' }}
                          >
                            <Baby size={10} /> Maternal
                          </span>
                        )}

                        {req.priority === 'CRITICAL' ? (
                          <span className="badge badge-danger">Critical</span>
                        ) : req.status === 'REQUESTED' ? (
                          <span
                            className="badge badge-warning"
                            style={{ background: '#FEF3C7', color: '#B45309', padding: '2px 6px' }}
                          >
                            Pending
                          </span>
                        ) : (
                          <span className="badge badge-success" style={{ padding: '2px 6px' }}>
                            {req.status}
                          </span>
                        )}
                      </div>

                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                        📍 {req.householdAddress}, {req.village} ({req.serviceArea})
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '6px' }}>
                        {req.requestedServices.map((s) => (
                          <span
                            key={s}
                            style={{
                              background: '#FFFFFF',
                              border: '1px solid #E2E8F0',
                              padding: '2px 6px',
                              borderRadius: '4px',
                              fontSize: '11px',
                              fontWeight: 600,
                              color: 'var(--text-body)',
                            }}
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="request-queue-actions" style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--primary)' }}>
                        {req.preferredDate}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                        {req.preferredTime}
                      </div>

                      <Link
                        href="/requests"
                        className="btn btn-secondary"
                        style={{ padding: '4px 10px', fontSize: '11px', marginTop: '8px' }}
                      >
                        {req.workerName ? 'Reassign' : 'Allocate'}
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Live Field Visit Stream */}
          <div className="card-container" style={{ margin: 0 }}>
            <div className="card-header">
              <div>
                <h3 className="card-title">Live Geofenced Field Visits</h3>
                <p className="card-subtitle">Real-time GPS proofs from mobile ASHA visits</p>
              </div>
              <Link href="/visits" className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '12px' }}>
                View All ({stats.totalVisitsRecorded})
              </Link>
            </div>

            {latestVisits.length === 0 ? (
              <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
                <ShieldCheck size={32} color="#94A3B8" style={{ margin: '0 auto 10px auto' }} />
                <div style={{ fontWeight: '700', color: 'var(--text-heading)' }}>No Visits Recorded Yet</div>
                <div style={{ fontSize: '12px', marginTop: '4px' }}>
                  Completed field visits will stream here with GPS geofence distance verification.
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {latestVisits.map((visit) => (
                  <div
                    key={visit.id}
                    style={{
                      background: '#F8FAFC',
                      border: '1px solid var(--border-light)',
                      borderRadius: 'var(--radius-md)',
                      padding: '12px 14px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: '700', color: 'var(--text-heading)', fontSize: '13.5px' }}>
                        {visit.patientName}
                      </span>
                      {visit.proofStatus === 'verified' ? (
                        <span className="badge badge-success" style={{ padding: '2px 8px' }}>
                          <ShieldCheck size={11} /> Verified ({visit.distanceMeters}m)
                        </span>
                      ) : (
                        <span className="badge badge-warning" style={{ padding: '2px 8px' }}>
                          {visit.proofStatus} ({visit.distanceMeters}m)
                        </span>
                      )}
                    </div>

                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                      Worker: <span style={{ fontWeight: 600, color: 'var(--primary)' }}>{visit.workerName}</span> (
                      {visit.workerId}) · {visit.serviceArea}
                    </div>

                    {visit.vitals && (visit.vitals.bp || visit.vitals.spo2 || visit.vitals.temperature) && (
                      <div
                        style={{
                          display: 'flex',
                          gap: '8px',
                          marginTop: '6px',
                          fontSize: '11px',
                          color: 'var(--text-body)',
                          background: '#FFFFFF',
                          padding: '4px 8px',
                          borderRadius: '4px',
                          border: '1px solid #E2E8F0',
                        }}
                      >
                        {visit.vitals.bp && <span>BP: <strong>{visit.vitals.bp}</strong></span>}
                        {visit.vitals.spo2 && <span>SpO2: <strong>{visit.vitals.spo2}%</strong></span>}
                        {visit.vitals.temperature && <span>Temp: <strong>{visit.vitals.temperature}°F</strong></span>}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Command Center Quick Action Strip */}
        <div className="card-container" style={{ marginTop: '28px' }}>
          <div className="card-header">
            <div>
              <h3 className="card-title">District Health Command Quick Launcher</h3>
              <p className="card-subtitle">Direct shortcuts to district health operational modules</p>
            </div>
          </div>
          <div className="quick-launcher-grid">
            <Link href="/citizens" className="quick-launcher-item">
              <div
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: 'var(--radius-md)',
                  background: '#E6F7F5',
                  color: '#0F766E',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Home size={20} />
              </div>
              <div>
                <div style={{ fontSize: '13.5px', fontWeight: 800, color: 'var(--text-heading)' }}>
                  Citizens & Families
                </div>
                <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>{stats.totalCitizens} households</div>
              </div>
            </Link>

            <Link href="/requests" className="quick-launcher-item">
              <div
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: 'var(--radius-md)',
                  background: '#FEF3C7',
                  color: '#D97706',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <CalendarCheck2 size={20} />
              </div>
              <div>
                <div style={{ fontSize: '13.5px', fontWeight: 800, color: 'var(--text-heading)' }}>
                  Doorstep Bookings
                </div>
                <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>{stats.pendingRequests} pending</div>
              </div>
            </Link>

            <Link href="/vaccines" className="quick-launcher-item">
              <div
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: 'var(--radius-md)',
                  background: '#EFF6FF',
                  color: '#2563EB',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Syringe size={20} />
              </div>
              <div>
                <div style={{ fontSize: '13.5px', fontWeight: 800, color: 'var(--text-heading)' }}>
                  Universal Vaccines
                </div>
                <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>UIP Free Registry</div>
              </div>
            </Link>

            <Link href="/workers" className="quick-launcher-item">
              <div
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: 'var(--radius-md)',
                  background: '#D1FAE5',
                  color: '#059669',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <UserCheck size={20} />
              </div>
              <div>
                <div style={{ fontSize: '13.5px', fontWeight: 800, color: 'var(--text-heading)' }}>
                  ASHA Workers
                </div>
                <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>{stats.activeWorkers} active</div>
              </div>
            </Link>

            <Link href="/allocation" className="quick-launcher-item">
              <div
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: 'var(--radius-md)',
                  background: '#F1F5F9',
                  color: 'var(--text-body)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <GitPullRequest size={20} />
              </div>
              <div>
                <div style={{ fontSize: '13.5px', fontWeight: 800, color: 'var(--text-heading)' }}>
                  Smart Allocation
                </div>
                <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>Auto-assign engine</div>
              </div>
            </Link>

            <Link href="/incentives" className="quick-launcher-item">
              <div
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: 'var(--radius-md)',
                  background: '#ECFDF5',
                  color: '#047857',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Wallet size={20} />
              </div>
              <div>
                <div style={{ fontSize: '13.5px', fontWeight: 800, color: 'var(--text-heading)' }}>
                  Incentives Ledger
                </div>
                <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>ASHA payout tracker</div>
              </div>
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}
