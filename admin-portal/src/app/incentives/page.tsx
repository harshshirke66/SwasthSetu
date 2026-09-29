import React from 'react';
import Header from '@/components/Header';
import { getVisitProofs, getWorkers } from '@/lib/data-service';
import { Wallet, CheckCircle2, Clock, ArrowUpRight, DollarSign, ShieldAlert } from 'lucide-react';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function IncentivesPage() {
  const [visits, workers] = await Promise.all([getVisitProofs(), getWorkers()]);

  const verifiedVisits = visits.filter((v) => v.proofStatus === 'verified');
  const pendingVisits = visits.filter((v) => v.proofStatus !== 'verified');

  const eligibleTotal = verifiedVisits.reduce((sum, v) => sum + v.incentiveAmount, 0);
  const pendingTotal = pendingVisits.reduce((sum, v) => sum + v.incentiveAmount, 0);

  return (
    <>
      <Header
        title="Digital Incentive Ledger & Disbursements"
        subtitle="Task-based community healthcare incentives, proof auditing, and batch bank disbursement"
      />

      <main className="main-content">
        <div className="stats-grid">
          <div className="stat-card">
            <div>
              <div className="stat-info-title">Eligible for Approval</div>
              <div className="stat-info-value" style={{ color: '#059669' }}>
                ₹{eligibleTotal.toLocaleString('en-IN')}
              </div>
              <div className="stat-info-sub">{verifiedVisits.length} GPS-verified household visits</div>
            </div>
            <div className="stat-icon-wrapper" style={{ background: '#D1FAE5', color: '#059669' }}>
              <CheckCircle2 size={24} />
            </div>
          </div>

          <div className="stat-card">
            <div>
              <div className="stat-info-title">Pending / Flagged Verification</div>
              <div className="stat-info-value" style={{ color: '#D97706' }}>
                ₹{pendingTotal.toLocaleString('en-IN')}
              </div>
              <div className="stat-info-sub">{pendingVisits.length} visits under review</div>
            </div>
            <div className="stat-icon-wrapper" style={{ background: '#FEF3C7', color: '#D97706' }}>
              <Clock size={24} />
            </div>
          </div>

          <div className="stat-card">
            <div>
              <div className="stat-info-title">Active Field Workers</div>
              <div className="stat-info-value">{workers.filter((w) => w.status === 'APPROVED').length}</div>
              <div className="stat-info-sub">Eligible for monthly disbursements</div>
            </div>
            <div className="stat-icon-wrapper" style={{ background: '#E6F7F5', color: '#0F766E' }}>
              <Wallet size={24} />
            </div>
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '14px' }}>
            <div>
              <h3 style={{ fontSize: '16.5px', fontWeight: '800', color: 'var(--text-heading)' }}>
                Worker Incentive Ledger Summary
              </h3>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                Transparent aggregation of task-based incentives earned per health worker
              </p>
            </div>

            <button className="btn btn-primary" style={{ fontSize: '13px' }}>
              <ArrowUpRight size={16} />
              Approve Payment Batch
            </button>
          </div>

          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Healthcare Worker</th>
                  <th>Worker ID</th>
                  <th>Service Ward</th>
                  <th>Verified Visits</th>
                  <th>Eligible Balance</th>
                  <th>Audit Status</th>
                </tr>
              </thead>
              <tbody>
                {workers.filter((w) => w.status === 'APPROVED').length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: '48px 20px', color: 'var(--text-muted)' }}>
                      <Wallet size={32} color="#94A3B8" style={{ margin: '0 auto 10px auto', display: 'block' }} />
                      <div style={{ fontWeight: '700', color: 'var(--text-heading)', fontSize: '14px' }}>No Active Worker Ledgers</div>
                      <div style={{ fontSize: '12px', marginTop: '4px' }}>
                        Incentive balances will accrue here as approved field workers complete GPS-verified visits.
                      </div>
                    </td>
                  </tr>
                ) : (
                  workers
                    .filter((w) => w.status === 'APPROVED')
                    .map((worker) => {
                    const workerVisits = visits.filter((v) => v.workerId === worker.workerId);
                    const verifiedCount = workerVisits.filter((v) => v.proofStatus === 'verified').length;
                    const balance = workerVisits
                      .filter((v) => v.proofStatus === 'verified')
                      .reduce((sum, v) => sum + v.incentiveAmount, 0);

                    return (
                      <tr key={worker.id}>
                        <td>
                          <div style={{ fontWeight: '800', color: 'var(--text-heading)' }}>{worker.fullName}</div>
                          <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>{worker.designation}</div>
                        </td>
                        <td>
                          <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--primary)' }}>
                            {worker.workerId}
                          </span>
                        </td>
                        <td>
                          <div style={{ fontWeight: '600' }}>{worker.serviceArea}</div>
                        </td>
                        <td>
                          <div style={{ fontWeight: '700' }}>{verifiedCount} visits</div>
                          <div style={{ fontSize: '11px', color: '#059669' }}>100% Geofenced</div>
                        </td>
                        <td>
                          <div style={{ fontWeight: '900', fontSize: '15px', color: 'var(--text-heading)' }}>
                            ₹{balance.toLocaleString('en-IN')}
                          </div>
                        </td>
                        <td>
                          <span className="badge badge-success">Audit Cleared</span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </>
  );
}
