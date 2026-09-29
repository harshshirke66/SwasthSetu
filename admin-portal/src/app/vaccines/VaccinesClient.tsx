'use client';

import React, { useState } from 'react';
import {
  Syringe,
  ShieldCheck,
  Calendar,
  Clock,
  AlertCircle,
  Stethoscope,
  Info,
  DollarSign,
  Heart,
  Baby,
} from 'lucide-react';
import { VaccineItem } from '@/lib/data-service';

export default function VaccinesClient({ vaccines }: { vaccines: VaccineItem[] }) {
  const [tab, setTab] = useState<'GOVERNMENT' | 'PRIVATE'>('GOVERNMENT');

  const govtVaccines = vaccines.filter((v) => v.isGovernment);
  const privateVaccines = vaccines.filter((v) => !v.isGovernment);
  const currentList = tab === 'GOVERNMENT' ? govtVaccines : privateVaccines;

  return (
    <div>
      {/* KPI Stats Strip */}
      <div className="stats-grid" style={{ marginBottom: '28px' }}>
        <div className="stat-card">
          <div>
            <div className="stat-info-title">Universal Immunization (UIP)</div>
            <div className="stat-info-value" style={{ color: '#0F766E' }}>
              {govtVaccines.length}
            </div>
            <div className="stat-info-sub" style={{ color: '#0F766E', fontWeight: 600 }}>
              100% Free Doorstep & PHC
            </div>
          </div>
          <div className="stat-icon-wrapper" style={{ background: '#E6F7F5', color: '#0F766E' }}>
            <ShieldCheck size={24} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-info-title">Optional / Private Vaccines</div>
            <div className="stat-info-value" style={{ color: '#2563EB' }}>
              {privateVaccines.length}
            </div>
            <div className="stat-info-sub">Pediatrician recommended</div>
          </div>
          <div className="stat-icon-wrapper" style={{ background: '#EFF6FF', color: '#2563EB' }}>
            <Syringe size={24} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-info-title">Delivery Mechanism</div>
            <div className="stat-info-value" style={{ fontSize: '18px', fontWeight: '800' }}>
              Doorstep + PHC
            </div>
            <div className="stat-info-sub">ASHA / ANM health workers</div>
          </div>
          <div className="stat-icon-wrapper" style={{ background: '#FEF3C7', color: '#D97706' }}>
            <Baby size={24} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-info-title">National Target Schedule</div>
            <div className="stat-info-value" style={{ color: '#059669' }}>
              100%
            </div>
            <div className="stat-info-sub">Mandatory child coverage</div>
          </div>
          <div className="stat-icon-wrapper" style={{ background: '#D1FAE5', color: '#059669' }}>
            <Heart size={24} />
          </div>
        </div>
      </div>

      {/* Tabs Switcher */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '22px', flexWrap: 'wrap' }}>
        <button
          onClick={() => setTab('GOVERNMENT')}
          style={{
            padding: '10px 20px',
            borderRadius: 'var(--radius-pill)',
            fontSize: '13.5px',
            fontWeight: 700,
            border: tab === 'GOVERNMENT' ? '1px solid var(--primary)' : '1px solid var(--border-light)',
            background: tab === 'GOVERNMENT' ? 'var(--primary)' : '#FFFFFF',
            color: tab === 'GOVERNMENT' ? '#FFFFFF' : 'var(--text-body)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: tab === 'GOVERNMENT' ? 'var(--shadow-sm)' : 'none',
          }}
        >
          <ShieldCheck size={16} /> Government Universal Immunization (100% Free)
        </button>

        <button
          onClick={() => setTab('PRIVATE')}
          style={{
            padding: '10px 20px',
            borderRadius: 'var(--radius-pill)',
            fontSize: '13.5px',
            fontWeight: 700,
            border: tab === 'PRIVATE' ? '1px solid var(--primary)' : '1px solid var(--border-light)',
            background: tab === 'PRIVATE' ? 'var(--primary)' : '#FFFFFF',
            color: tab === 'PRIVATE' ? '#FFFFFF' : 'var(--text-body)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: tab === 'PRIVATE' ? 'var(--shadow-sm)' : 'none',
          }}
        >
          <Syringe size={16} /> Private / Optional Vaccines
        </button>
      </div>

      {/* Guidance Alert */}
      <div
        style={{
          background: tab === 'GOVERNMENT' ? '#F0FDFA' : '#EFF6FF',
          border: tab === 'GOVERNMENT' ? '1px solid #CCFBF1' : '1px solid #BFDBFE',
          borderRadius: 'var(--radius-md)',
          padding: '14px 18px',
          marginBottom: '24px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          fontSize: '13px',
          color: tab === 'GOVERNMENT' ? '#0F766E' : '#1D4ED8',
        }}
      >
        <Info size={20} style={{ flexShrink: 0 }} />
        <span>
          {tab === 'GOVERNMENT'
            ? 'Government Universal Immunization Programme (UIP) vaccines are 100% free of charge and administered by assigned ASHA/ANM health workers during doorstep visits or at community Primary Health Centres (PHC).'
            : 'Private vaccines are recommended by the Indian Academy of Pediatrics (IAP) as additional protection against common seasonal and infectious diseases. Costs are indicative averages across private hospitals and clinics.'}
        </span>
      </div>

      {/* Vaccines Cards Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
          gap: '18px',
        }}
      >
        {currentList.map((v) => (
          <div
            key={v.id}
            style={{
              background: '#FFFFFF',
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--border-light)',
              padding: '20px',
              boxShadow: 'var(--shadow-sm)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                <h3 style={{ fontSize: '15.5px', fontWeight: '800', color: 'var(--text-heading)' }}>
                  {v.name}
                </h3>
                <span
                  style={{
                    background: v.isGovernment ? '#D1FAE5' : '#FEF3C7',
                    color: v.isGovernment ? '#047857' : '#B45309',
                    fontSize: '11px',
                    fontWeight: 800,
                    padding: '3px 8px',
                    borderRadius: 'var(--radius-pill)',
                    flexShrink: 0,
                  }}
                >
                  {v.isGovernment ? 'FREE UIP' : v.cost}
                </span>
              </div>

              <div style={{ fontSize: '12.5px', color: 'var(--primary)', fontWeight: 600, marginTop: '4px' }}>
                Protects against: {v.targetDisease}
              </div>

              {/* Schedule Box */}
              <div
                style={{
                  background: '#F8FAFC',
                  borderRadius: 'var(--radius-md)',
                  padding: '10px 12px',
                  margin: '14px 0',
                  border: '1px solid #F1F5F9',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', fontWeight: 700 }}>
                  <Calendar size={13} color="var(--primary)" />
                  Timing: <span style={{ color: 'var(--text-heading)' }}>{v.recommendedAge}</span>
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                  Dosage: <span style={{ fontWeight: 600 }}>{v.doses}</span>
                </div>
              </div>

              {/* Clinical Importance */}
              <p style={{ fontSize: '12.5px', color: 'var(--text-body)', lineHeight: 1.5, marginBottom: '14px' }}>
                {v.importance}
              </p>
            </div>

            {/* Provider Footer */}
            <div
              style={{
                borderTop: '1px solid var(--border-light)',
                paddingTop: '12px',
                fontSize: '11.5px',
                color: 'var(--text-muted)',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <Stethoscope size={13} color="var(--primary)" />
              {v.providerInfo || 'Administered by official ASHA / ANM workers'}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
