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
        title="3. Completed Visits & Approval Engine"
        subtitle="Step 3 in Field Workflow: Verify submitted visits with live photo proof, GPS geofencing, ABDM ABHA ID, AI clinical diagnosis, and approve incentives"
      />

      <main className="main-content">
        <div style={{ marginBottom: '24px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-heading)' }}>
            Completed Field Visits & Medical Audit
          </h2>
          <p style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
            Review completed visits submitted by ASHA workers: Inspect anti-tamper camera proofs, ABDM verified health records, GPS geofence compliance, and AI clinical triage before approving incentives.
          </p>
        </div>

        <VisitsClient initialVisits={visits} />
      </main>
    </>
  );
}
