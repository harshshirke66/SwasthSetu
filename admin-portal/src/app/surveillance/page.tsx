import React from 'react';
import Header from '@/components/Header';
import { getSurveillanceCases } from '@/lib/data-service';
import SurveillanceMapClient from './SurveillanceMapClient';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function SurveillancePage() {
  const points = await getSurveillanceCases();

  return (
    <>
      <Header
        title="Disease Outbreak & GIS Epidemic Radar"
        subtitle="Live geo-spatial surveillance of household clinical vitals, febrile clusters, high-risk maternal hotspots, and ASHA field coverage"
      />

      <main className="main-content">
        <SurveillanceMapClient initialPoints={points} />
      </main>
    </>
  );
}
