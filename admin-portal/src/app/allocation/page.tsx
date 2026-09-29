import React from 'react';
import Header from '@/components/Header';
import { getCases, getWorkers } from '@/lib/data-service';
import AllocationEngine from './AllocationEngine';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function AllocationPage() {
  const [cases, workers] = await Promise.all([getCases(), getWorkers()]);

  return (
    <>
      <Header
        title="Smart Worker Allocation Engine"
        subtitle="Transparent algorithmic matching based on proximity, workload balance, availability, and clinical skills"
      />

      <main className="main-content">
        <AllocationEngine initialCases={cases} workers={workers} />
      </main>
    </>
  );
}
