import React from 'react';
import Header from '@/components/Header';
import { getVisitProofs } from '@/lib/data-service';
import VisitsClient from './VisitsClient';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function VisitsPage() {
  const visits = await getVisitProofs();

  return (
    <>
      <Header
        title="Completed Visits & Approval Engine"
        subtitle="Review field proofs, geofence compliance, clinical vitals, and approve NHM incentives"
      />

      <main className="main-content">
        <div style={{ marginBottom: 20 }}>
          <h2
            style={{
              fontSize: 20,
              fontWeight: 800,
              color: 'var(--text-heading)',
              letterSpacing: -0.3,
              margin: 0,
            }}
          >
            Medical audit queue
          </h2>
          <p style={{ fontSize: 13.5, color: 'var(--text-muted)', marginTop: 6, maxWidth: 640, lineHeight: 1.5 }}>
            Inspect live camera proofs, ABHA identity, GPS distance, and AI triage — then approve or flag each visit for incentive disbursement.
          </p>
        </div>

        <VisitsClient initialVisits={visits} />
      </main>
    </>
  );
}
