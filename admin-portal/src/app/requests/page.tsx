import React from 'react';
import Header from '@/components/Header';
import { getCitizenRequests, getWorkers } from '@/lib/data-service';
import RequestsClient from './RequestsClient';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function RequestsPage() {
  const [requests, workers] = await Promise.all([
    getCitizenRequests(),
    getWorkers(),
  ]);

  return (
    <>
      <Header
        title="Citizen Doorstep Healthcare Requests"
        subtitle="Live dispatch queue for doorstep visits booked by citizens with real-time ASHA worker allocation"
      />

      <main className="main-content">
        <RequestsClient initialRequests={requests} workers={workers} />
      </main>
    </>
  );
}
