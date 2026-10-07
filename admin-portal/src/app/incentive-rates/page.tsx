import React from 'react';
import Header from '@/components/Header';
import { getIncentiveRules } from '@/lib/incentive-rules';
import IncentiveRatesClient from './IncentiveRatesClient';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function IncentiveRatesPage() {
  const rules = await getIncentiveRules();

  return (
    <>
      <Header
        title="Worker Income & Incentive Rates Engine"
        subtitle="Configure National Health Mission (NHM) task-based pricing rules. Rates update dynamically across all worker apps and visit audits"
      />

      <main className="main-content">
        <div style={{ marginBottom: '24px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-heading)' }}>
            ASHA Worker Incentive Rate Card
          </h2>
          <p style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
            Adjust reimbursement pricing for routine household visits, high-risk maternal triage, child immunization, and malnutrition screening. Changes reflect instantly in Step 3 Completed Visits Audit and Step 4 Incentive Ledger.
          </p>
        </div>

        <IncentiveRatesClient initialRules={rules} />
      </main>
    </>
  );
}
