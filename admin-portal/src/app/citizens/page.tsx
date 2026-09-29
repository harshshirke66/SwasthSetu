import React from 'react';
import Header from '@/components/Header';
import { getCitizens } from '@/lib/data-service';
import CitizensClient from './CitizensClient';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function CitizensPage() {
  const citizens = await getCitizens();

  return (
    <>
      <Header
        title="Registered Citizens & Family Health Roster"
        subtitle="Live registry of citizen accounts, verified doorstep locations, family health profiles, and maternal surveillance"
      />

      <main className="main-content">
        <CitizensClient initialCitizens={citizens} />
      </main>
    </>
  );
}
