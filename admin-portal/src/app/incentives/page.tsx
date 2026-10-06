import React from 'react';
import Header from '@/components/Header';
import { getVisitProofs, getWorkers, getWorkerPayments } from '@/lib/data-service';
import IncentivesClient from './IncentivesClient';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function IncentivesPage() {
  const [visits, workers, payments] = await Promise.all([
    getVisitProofs(),
    getWorkers(),
    getWorkerPayments(),
  ]);

  return (
    <>
      <Header
        title="Direct Benefit Transfer (DBT) & Incentive Ledger"
        subtitle="Public Financial Management System (PFMS) task-based incentive auditing, batch bank disbursement, and official payment advice slips"
      />

      <main className="main-content">
        <IncentivesClient workers={workers} visits={visits} initialPayments={payments} />
      </main>
    </>
  );
}
