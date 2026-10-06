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
        title="Geofenced Visit Proofs & Audit"
        subtitle="Anti-fraud verification: GPS distance checks, ABDM identity validation, and live camera physical visit proofs"
      />

      <main className="main-content">
        <div style={{ marginBottom: '24px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-heading)' }}>
            Field Visit Audit Ledger
          </h2>
          <p style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
            Visits within 100 meters of registered households with verified ABDM ID and physical photo proof are eligible for instant incentive approval
          </p>
        </div>

        <VisitsClient initialVisits={visits} />
      </main>
    </>
  );
}
