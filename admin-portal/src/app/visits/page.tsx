import React from 'react';
import Header from '@/components/Header';
import { getVisitProofs } from '@/lib/data-service';
import { ShieldCheck, AlertTriangle, CheckCircle2, Clock, MapPin, Activity } from 'lucide-react';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function VisitsPage() {
  const visits = await getVisitProofs();

  return (
    <>
      <Header
        title="Geofenced Visit Proofs & Audit"
        subtitle="Anti-fraud verification: GPS distance checks between worker check-in and patient household coordinates"
      />

      <main className="main-content">
        <div style={{ marginBottom: '24px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-heading)' }}>
            Field Visit Audit Ledger
          </h2>
          <p style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
            Visits within 100 meters of the registered household are verified for incentive approval
          </p>
        </div>

        <div className="table-container">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Patient / Ward</th>
                <th>Worker</th>
                <th>Care Provided</th>
                <th>Captured Vitals</th>
                <th>Geofence Distance</th>
                <th>Proof Status</th>
                <th>Incentive</th>
              </tr>
            </thead>
            <tbody>
              {visits.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '48px 20px', color: 'var(--text-muted)' }}>
                    <ShieldCheck size={32} color="#94A3B8" style={{ margin: '0 auto 10px auto', display: 'block' }} />
                    <div style={{ fontWeight: '700', color: 'var(--text-heading)', fontSize: '14px' }}>No Field Visit Proofs Recorded</div>
                    <div style={{ fontSize: '12px', marginTop: '4px' }}>
                      Completed field visits will stream here with live GPS geofence calculations.
                    </div>
                  </td>
                </tr>
              ) : (
                visits.map((visit) => {
                const isVerified = visit.proofStatus === 'verified';

                return (
                  <tr key={visit.id}>
                    <td>
                      <div style={{ fontWeight: '800', color: 'var(--text-heading)' }}>{visit.patientName}</div>
                      <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                        {visit.serviceArea} · {visit.date} {visit.time}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: '700' }}>{visit.workerName}</div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11.5px', color: 'var(--primary)' }}>
                        {visit.workerId}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontSize: '13px', fontWeight: '600' }}>{visit.serviceType}</div>
                    </td>
                    <td>
                      <div style={{ fontSize: '11.5px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                        {visit.vitals.bp && <span>BP: <strong>{visit.vitals.bp}</strong></span>}
                        {visit.vitals.spo2 && <span>SpO2: <strong>{visit.vitals.spo2}</strong></span>}
                        {visit.vitals.weight && <span>Weight: <strong>{visit.vitals.weight}</strong></span>}
                        {visit.vitals.temperature && <span>Temp: <strong>{visit.vitals.temperature}</strong></span>}
                      </div>
                    </td>
                    <td>
                      <div
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: '14px',
                          fontWeight: '800',
                          color: isVerified ? '#059669' : '#DC2626',
                        }}
                      >
                        {visit.distanceMeters}m
                      </div>
                      <div style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>
                        {isVerified ? 'Within 100m threshold' : 'Exceeds threshold'}
                      </div>
                    </td>
                    <td>
                      {isVerified ? (
                        <span className="badge badge-success">
                          <CheckCircle2 size={12} /> Verified
                        </span>
                      ) : (
                        <span className="badge badge-danger">
                          <AlertTriangle size={12} /> Suspicious
                        </span>
                      )}
                    </td>
                    <td>
                      <div style={{ fontWeight: '800', fontSize: '14px', color: 'var(--text-heading)' }}>
                        ₹{visit.incentiveAmount}
                      </div>
                      <span
                        className={`badge ${
                          visit.incentiveStatus === 'approved'
                            ? 'badge-success'
                            : visit.incentiveStatus === 'eligible'
                            ? 'badge-info'
                            : 'badge-warning'
                        }`}
                        style={{ fontSize: '10px', marginTop: '4px' }}
                      >
                        {visit.incentiveStatus}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
          </table>
        </div>
      </main>
    </>
  );
}
