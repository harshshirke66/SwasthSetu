import React from 'react';
import Header from '@/components/Header';
import { getVaccinesCatalog } from '@/lib/data-service';
import VaccinesClient from './VaccinesClient';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function VaccinesPage() {
  const vaccines = await getVaccinesCatalog();

  return (
    <>
      <Header
        title="Universal Immunization & Vaccine Registry"
        subtitle="National UIP schedule surveillance, doorstep vaccination tracking, and recommended pediatric immunizations"
      />

      <main className="main-content">
        <VaccinesClient vaccines={vaccines} />
      </main>
    </>
  );
}
