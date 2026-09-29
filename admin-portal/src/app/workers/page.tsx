import React from 'react';
import Header from '@/components/Header';
import { getWorkers } from '@/lib/data-service';
import WorkersManager from './WorkersManager';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function WorkersPage() {
  const workers = await getWorkers();

  return (
    <>
      <Header
        title="Healthcare Worker Roster & Approvals"
        subtitle="Review new worker applications, generate official Worker IDs, and monitor active staff"
      />

      <main className="main-content">
        <WorkersManager initialWorkers={workers} />
      </main>
    </>
  );
}
