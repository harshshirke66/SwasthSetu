'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Camera,
  MapPin,
  X,
  ExternalLink,
  Search,
  Check,
  Ban,
  Activity,
  Sparkles,
  UserRound,
  IndianRupee,
  Stethoscope,
  Navigation,
  Loader2,
  ImageIcon,
} from 'lucide-react';
import { VisitProofData } from '@/lib/data-service';
import { getDisplayPhotoUrl } from '@/lib/media-utils';

function isWithinGeofence(meters: number) {
  return meters <= 100;
}

function formatDistance(meters: number) {
  if (meters >= 1000) return `${(meters / 1000).toFixed(1)} km`;
  return `${Math.round(meters)} m`;
}

function ProofBadge({ status }: { status: VisitProofData['proofStatus'] }) {
  if (status === 'verified') {
    return (
      <span style={chipStyle('#ECFDF5', '#A7F3D0', '#047857')}>
        <CheckCircle2 size={12} /> Verified
      </span>
    );
  }
  if (status === 'suspicious') {
    return (
      <span style={chipStyle('#FEF2F2', '#FECACA', '#B91C1C')}>
        <AlertTriangle size={12} /> Suspicious
      </span>
    );
  }
  return (
    <span style={chipStyle('#FFFBEB', '#FDE68A', '#B45309')}>
      <Clock size={12} /> Pending audit
    </span>
  );
}

function IncentiveBadge({ status }: { status: VisitProofData['incentiveStatus'] }) {
  if (status === 'approved' || status === 'paid') {
    return (
      <span style={chipStyle('#ECFDF5', '#A7F3D0', '#047857')}>
        {status === 'paid' ? 'Paid' : 'Approved'}
      </span>
    );
  }
  if (status === 'eligible') {
    return <span style={chipStyle('#EFF6FF', '#BFDBFE', '#1D4ED8')}>Eligible</span>;
  }
  return <span style={chipStyle('#FFFBEB', '#FDE68A', '#B45309')}>Pending</span>;
}

function chipStyle(bg: string, border: string, color: string): React.CSSProperties {
  return {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 5,
    padding: '4px 10px',
    borderRadius: 999,
    background: bg,
    border: `1px solid ${border}`,
    color,
    fontSize: 11,
    fontWeight: 800,
    letterSpacing: 0.2,
    textTransform: 'uppercase' as const,
    whiteSpace: 'nowrap' as const,
  };
}

function VitalPill({ label, value, tone = 'slate' }: { label: string; value: string; tone?: string }) {
  const tones: Record<string, { bg: string; color: string }> = {
    slate: { bg: '#F1F5F9', color: '#334155' },
    teal: { bg: '#F0FDFA', color: '#0F766E' },
    amber: { bg: '#FFFBEB', color: '#B45309' },
    rose: { bg: '#FFF1F2', color: '#BE123C' },
    blue: { bg: '#EFF6FF', color: '#1D4ED8' },
  };
  const t = tones[tone] || tones.slate;
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'baseline',
        gap: 4,
        padding: '5px 9px',
        borderRadius: 8,
        background: t.bg,
        color: t.color,
        fontSize: 12,
        fontWeight: 700,
      }}
    >
      <span style={{ opacity: 0.7, fontSize: 10, fontWeight: 800 }}>{label}</span>
      {value}
    </span>
  );
}

export default function VisitsClient({ initialVisits }: { initialVisits: VisitProofData[] }) {
  const [visits, setVisits] = useState<VisitProofData[]>(initialVisits);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'ALL' | 'VERIFIED' | 'SUSPICIOUS' | 'PENDING'>('ALL');
  const [selectedProofVisit, setSelectedProofVisit] = useState<VisitProofData | null>(null);
  const [isUpdating, setIsUpdating] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const counts = useMemo(
    () => ({
      all: visits.length,
      verified: visits.filter((v) => v.proofStatus === 'verified').length,
      suspicious: visits.filter((v) => v.proofStatus === 'suspicious').length,
      pending: visits.filter((v) => v.proofStatus === 'pending').length,
    }),
    [visits]
  );

  const filteredVisits = visits.filter((v) => {
    const q = search.toLowerCase().trim();
    const matchesSearch =
      !q ||
      v.patientName.toLowerCase().includes(q) ||
      v.workerName.toLowerCase().includes(q) ||
      v.workerId.toLowerCase().includes(q) ||
      (v.verifiedAbhaId && v.verifiedAbhaId.toLowerCase().includes(q)) ||
      v.serviceArea.toLowerCase().includes(q);

    if (!matchesSearch) return false;
    if (filter === 'VERIFIED') return v.proofStatus === 'verified';
    if (filter === 'SUSPICIOUS') return v.proofStatus === 'suspicious';
    if (filter === 'PENDING') return v.proofStatus === 'pending';
    return true;
  });

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(t);
  }, [notice]);

  useEffect(() => {
    if (!selectedProofVisit) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedProofVisit(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedProofVisit]);

  const handleUpdateStatus = async (
    visitId: string,
    incentiveStatus: 'approved' | 'eligible' | 'pending',
    proofStatus?: 'verified' | 'suspicious'
  ) => {
    try {
      setIsUpdating(visitId);
      const res = await fetch(`/api/admin/visits/${visitId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ incentiveStatus, proofStatus }),
      });
      const data = await res.json();
      if (data.success) {
        setVisits((prev) =>
          prev.map((v) =>
            v.id === visitId
              ? {
                  ...v,
                  incentiveStatus,
                  proofStatus: proofStatus || v.proofStatus,
                }
              : v
          )
        );
        if (selectedProofVisit?.id === visitId) {
          setSelectedProofVisit((prev) =>
            prev
              ? {
                  ...prev,
                  incentiveStatus,
                  proofStatus: proofStatus || prev.proofStatus,
                }
              : null
          );
        }
        setNotice(
          proofStatus === 'suspicious'
            ? 'Visit flagged as suspicious.'
            : 'Visit approved — incentive marked for disbursement.'
        );
      } else {
        alert(data.error || 'Failed to update visit status.');
      }
    } catch (err: any) {
      alert('Error updating visit: ' + err.message);
    } finally {
      setIsUpdating(null);
    }
  };

  return (
    <>
      {notice && (
        <div
          style={{
            marginBottom: 16,
            padding: '12px 16px',
            borderRadius: 12,
            background: '#ECFDF5',
            border: '1px solid #A7F3D0',
            color: '#047857',
            fontSize: 13.5,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <CheckCircle2 size={16} />
          {notice}
        </div>
      )}

      {/* Toolbar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 16,
          flexWrap: 'wrap',
          marginBottom: 20,
          padding: 14,
          background: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: 16,
          boxShadow: '0 2px 10px rgba(15,23,42,0.04)',
        }}
      >
        <div style={{ position: 'relative', flex: 1, minWidth: 240, maxWidth: 420 }}>
          <Search
            size={16}
            style={{
              position: 'absolute',
              left: 14,
              top: '50%',
              transform: 'translateY(-50%)',
              color: '#94A3B8',
            }}
          />
          <input
            type="text"
            placeholder="Search patient, worker, ward, or ABHA ID…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: '100%',
              height: 42,
              paddingLeft: 40,
              paddingRight: 14,
              borderRadius: 12,
              border: '1px solid #E2E8F0',
              background: '#F8FAFC',
              fontSize: 13.5,
              outline: 'none',
              color: '#0F172A',
            }}
          />
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {(
            [
              { key: 'ALL' as const, label: 'All', count: counts.all },
              { key: 'VERIFIED' as const, label: 'GPS Verified', count: counts.verified },
              { key: 'SUSPICIOUS' as const, label: 'Suspicious', count: counts.suspicious },
              { key: 'PENDING' as const, label: 'Pending', count: counts.pending },
            ]
          ).map((tab) => {
            const on = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 7,
                  padding: '8px 14px',
                  borderRadius: 999,
                  border: on ? '1px solid #0F766E' : '1px solid #E2E8F0',
                  background: on ? '#0F766E' : '#FFFFFF',
                  color: on ? '#FFFFFF' : '#475569',
                  fontWeight: 700,
                  fontSize: 12.5,
                  cursor: 'pointer',
                  boxShadow: on ? '0 4px 12px rgba(15,118,110,0.25)' : 'none',
                }}
              >
                {tab.label}
                <span
                  style={{
                    minWidth: 20,
                    height: 20,
                    padding: '0 6px',
                    borderRadius: 999,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 11,
                    fontWeight: 800,
                    background: on ? 'rgba(255,255,255,0.2)' : '#F1F5F9',
                    color: on ? '#FFFFFF' : '#64748B',
                  }}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Visit cards */}
      {filteredVisits.length === 0 ? (
        <div
          style={{
            textAlign: 'center',
            padding: '64px 24px',
            background: '#FFFFFF',
            border: '1px dashed #CBD5E1',
            borderRadius: 18,
          }}
        >
          <ShieldCheck size={36} color="#94A3B8" style={{ margin: '0 auto 12px', display: 'block' }} />
          <div style={{ fontWeight: 800, color: '#0F172A', fontSize: 16 }}>No matching field visits</div>
          <div style={{ fontSize: 13, color: '#64748B', marginTop: 6 }}>
            Completed visits with live camera proof will appear in this audit queue.
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {filteredVisits.map((visit) => {
            const within = isWithinGeofence(visit.distanceMeters);
            const hasPhoto = Boolean(visit.photoUrl || visit.photoWatermark);
            const busy = isUpdating === visit.id;
            const critical =
              visit.clinicalTriage?.includes('CRITICAL') || visit.clinicalTriage?.includes('HIGH');

            return (
              <article
                key={visit.id}
                style={{
                  background: '#FFFFFF',
                  borderRadius: 18,
                  border: '1px solid #E2E8F0',
                  boxShadow: '0 4px 18px -8px rgba(15,23,42,0.1)',
                  overflow: 'hidden',
                  opacity: busy ? 0.75 : 1,
                }}
              >
                <div
                  style={{
                    height: 3,
                    background: critical
                      ? 'linear-gradient(90deg, #EF4444, #F97316)'
                      : 'linear-gradient(90deg, #0D9488, #14B8A6)',
                  }}
                />

                <div
                  className="visit-card-grid"
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1.15fr 0.85fr 1.2fr 0.9fr',
                    gap: 0,
                  }}
                >
                  {/* Patient + worker */}
                  <div style={{ padding: '18px 20px', borderRight: '1px solid #F1F5F9' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start' }}>
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: 11,
                            fontWeight: 800,
                            color: '#94A3B8',
                            textTransform: 'uppercase',
                            letterSpacing: 0.4,
                            marginBottom: 4,
                          }}
                        >
                          Patient
                        </div>
                        <h3
                          style={{
                            fontSize: 17,
                            fontWeight: 800,
                            color: '#0F172A',
                            letterSpacing: -0.2,
                            lineHeight: 1.25,
                            margin: 0,
                          }}
                        >
                          {visit.patientName}
                        </h3>
                        <div
                          style={{
                            fontSize: 12.5,
                            color: '#64748B',
                            marginTop: 4,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 5,
                          }}
                        >
                          <MapPin size={12} />
                          {visit.serviceArea} · {visit.date} {visit.time}
                        </div>
                      </div>
                      <ProofBadge status={visit.proofStatus} />
                    </div>

                    <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {visit.verifiedAbhaId ? (
                        <span style={chipStyle('#ECFDF5', '#A7F3D0', '#047857')}>
                          <ShieldCheck size={11} /> ABDM {visit.verifiedAbhaId}
                        </span>
                      ) : visit.abhaBypassReason ? (
                        <span style={chipStyle('#FFFBEB', '#FDE68A', '#B45309')}>
                          <AlertTriangle size={11} /> Bypass: {visit.abhaBypassReason}
                        </span>
                      ) : (
                        <span style={chipStyle('#F8FAFC', '#E2E8F0', '#64748B')}>No ABHA linked</span>
                      )}
                    </div>

                    <div
                      style={{
                        marginTop: 14,
                        padding: '10px 12px',
                        borderRadius: 12,
                        background: '#F8FAFC',
                        border: '1px solid #F1F5F9',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                      }}
                    >
                      <div
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: 10,
                          background: '#CCFBF1',
                          color: '#0F766E',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <UserRound size={16} />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 800, color: '#0F172A' }}>{visit.workerName}</div>
                        <div
                          style={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: 11.5,
                            fontWeight: 700,
                            color: '#0F766E',
                          }}
                        >
                          {visit.workerId}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Proof + audit CTA — compact stacked panel */}
                  <div style={{ padding: '16px 16px', borderRight: '1px solid #F1F5F9' }}>
                    <div
                      style={{
                        fontSize: 11,
                        fontWeight: 800,
                        color: '#94A3B8',
                        textTransform: 'uppercase',
                        letterSpacing: 0.4,
                        marginBottom: 10,
                      }}
                    >
                      Visit proof
                    </div>

                    <div
                      style={{
                        borderRadius: 14,
                        border: '1px solid #E2E8F0',
                        background: '#F8FAFC',
                        overflow: 'hidden',
                      }}
                    >
                      {/* Clickable photo strip */}
                      <button
                        type="button"
                        onClick={() => setSelectedProofVisit(visit)}
                        style={{
                          width: '100%',
                          height: 110,
                          border: 'none',
                          padding: 0,
                          cursor: 'pointer',
                          position: 'relative',
                          background: '#0F172A',
                          display: 'block',
                        }}
                        title="Open complete audit"
                      >
                        {visit.photoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={getDisplayPhotoUrl(visit.photoUrl)}
                            alt="Visit proof"
                            style={{
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover',
                              display: 'block',
                            }}
                          />
                        ) : (
                          <div
                            style={{
                              width: '100%',
                              height: '100%',
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: 6,
                              color: '#5EEAD4',
                            }}
                          >
                            <Camera size={26} />
                            <span style={{ fontSize: 11, fontWeight: 700, color: '#94A3B8' }}>
                              No photo
                            </span>
                          </div>
                        )}

                        {/* Soft overlay label */}
                        <div
                          style={{
                            position: 'absolute',
                            left: 8,
                            bottom: 8,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            padding: '5px 9px',
                            borderRadius: 8,
                            background: 'rgba(15, 23, 42, 0.72)',
                            color: '#FFFFFF',
                            fontSize: 11,
                            fontWeight: 700,
                            backdropFilter: 'blur(4px)',
                          }}
                        >
                          <Camera size={11} />
                          {hasPhoto ? 'Live capture' : 'No capture'}
                        </div>
                      </button>

                      {/* Actions + geofence */}
                      <div style={{ padding: '10px 10px 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <button
                          type="button"
                          onClick={() => setSelectedProofVisit(visit)}
                          style={{
                            width: '100%',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 6,
                            height: 36,
                            padding: '0 12px',
                            borderRadius: 9,
                            border: '1px solid #0F766E',
                            background: '#0F766E',
                            color: '#FFFFFF',
                            fontWeight: 700,
                            fontSize: 12.5,
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          <ShieldCheck size={14} />
                          Open audit
                        </button>

                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 8,
                            padding: '7px 9px',
                            borderRadius: 9,
                            background: within ? '#ECFDF5' : '#FEF2F2',
                            border: `1px solid ${within ? '#A7F3D0' : '#FECACA'}`,
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                            <Navigation size={13} color={within ? '#059669' : '#DC2626'} />
                            <span
                              style={{
                                fontSize: 11.5,
                                fontWeight: 700,
                                color: within ? '#047857' : '#B91C1C',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {formatDistance(visit.distanceMeters)}
                            </span>
                          </div>
                          <span
                            style={{
                              fontSize: 10.5,
                              fontWeight: 700,
                              color: '#64748B',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {within ? 'OK · ≤100m' : 'Over 100m'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Care & vitals */}
                  <div style={{ padding: '18px 18px', borderRight: '1px solid #F1F5F9' }}>
                    <div
                      style={{
                        fontSize: 11,
                        fontWeight: 800,
                        color: '#94A3B8',
                        textTransform: 'uppercase',
                        letterSpacing: 0.4,
                        marginBottom: 8,
                      }}
                    >
                      Care & vitals
                    </div>
                    <div
                      style={{
                        fontSize: 13.5,
                        fontWeight: 800,
                        color: '#0F172A',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        marginBottom: 10,
                      }}
                    >
                      <Stethoscope size={14} color="#0F766E" />
                      {visit.serviceType}
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {visit.vitals.bp && <VitalPill label="BP" value={visit.vitals.bp} tone="blue" />}
                      {visit.vitals.spo2 && <VitalPill label="SpO2" value={visit.vitals.spo2} tone="teal" />}
                      {visit.vitals.temperature && (
                        <VitalPill label="Temp" value={visit.vitals.temperature} tone="amber" />
                      )}
                      {visit.vitals.weight && <VitalPill label="Wt" value={visit.vitals.weight} />}
                      {visit.vitals.pulse && <VitalPill label="Pulse" value={`${visit.vitals.pulse}`} tone="rose" />}
                    </div>

                    {visit.diagnosticSuggestion && (
                      <div
                        style={{
                          marginTop: 10,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          padding: '5px 9px',
                          borderRadius: 8,
                          background: '#F5F3FF',
                          border: '1px solid #DDD6FE',
                          color: '#6D28D9',
                          fontSize: 11.5,
                          fontWeight: 700,
                        }}
                      >
                        <Sparkles size={12} />
                        {visit.diagnosticSuggestion}
                      </div>
                    )}

                    {visit.clinicalTriage && (
                      <div
                        style={{
                          marginTop: 8,
                          fontSize: 12,
                          fontWeight: 700,
                          color: critical ? '#DC2626' : '#D97706',
                          lineHeight: 1.4,
                        }}
                      >
                        {visit.clinicalTriage}
                      </div>
                    )}
                  </div>

                  {/* Incentive + approve */}
                  <div style={{ padding: '18px 18px', background: '#FAFFFE' }}>
                    <div
                      style={{
                        fontSize: 11,
                        fontWeight: 800,
                        color: '#94A3B8',
                        textTransform: 'uppercase',
                        letterSpacing: 0.4,
                        marginBottom: 8,
                      }}
                    >
                      Incentive & audit
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                      <IndianRupee size={18} color="#0F766E" />
                      <span style={{ fontSize: 26, fontWeight: 800, color: '#0F172A', letterSpacing: -0.5 }}>
                        {visit.incentiveAmount.toFixed(0)}
                      </span>
                      <IncentiveBadge status={visit.incentiveStatus} />
                    </div>

                    {visit.incentiveBreakdown && visit.incentiveBreakdown.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 12 }}>
                        {visit.incentiveBreakdown.slice(0, 3).map((b, i) => (
                          <div
                            key={i}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              fontSize: 11.5,
                              color: '#475569',
                              fontWeight: 600,
                            }}
                          >
                            <span>{b.label}</span>
                            <span style={{ color: '#0F766E', fontWeight: 800 }}>+₹{b.amount}</span>
                          </div>
                        ))}
                        {visit.incentiveBreakdown.length > 3 && (
                          <div style={{ fontSize: 11, color: '#94A3B8' }}>
                            +{visit.incentiveBreakdown.length - 3} more in audit
                          </div>
                        )}
                      </div>
                    )}

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 'auto' }}>
                      {visit.incentiveStatus !== 'approved' && visit.incentiveStatus !== 'paid' ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleUpdateStatus(visit.id, 'approved', 'verified')}
                          style={{
                            width: '100%',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 7,
                            padding: '11px 12px',
                            borderRadius: 11,
                            border: 'none',
                            background: '#059669',
                            color: '#FFFFFF',
                            fontWeight: 800,
                            fontSize: 13,
                            cursor: busy ? 'wait' : 'pointer',
                            boxShadow: '0 6px 14px rgba(5,150,105,0.28)',
                          }}
                        >
                          {busy ? <Loader2 size={15} className="spin" /> : <Check size={15} />}
                          Approve incentive
                        </button>
                      ) : (
                        <div
                          style={{
                            width: '100%',
                            padding: '10px 12px',
                            borderRadius: 11,
                            background: '#ECFDF5',
                            border: '1px solid #A7F3D0',
                            color: '#047857',
                            fontWeight: 800,
                            fontSize: 12.5,
                            textAlign: 'center',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 6,
                          }}
                        >
                          <CheckCircle2 size={14} />
                          Incentive approved
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => setSelectedProofVisit(visit)}
                        style={{
                          width: '100%',
                          padding: '8px',
                          borderRadius: 10,
                          border: '1px solid #E2E8F0',
                          background: '#FFFFFF',
                          color: '#475569',
                          fontWeight: 700,
                          fontSize: 12,
                          cursor: 'pointer',
                        }}
                      >
                        Open full audit
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Complete Audit Modal */}
      {selectedProofVisit && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            backdropFilter: 'blur(6px)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
          onClick={() => setSelectedProofVisit(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 980,
              maxHeight: '92vh',
              background: '#FFFFFF',
              borderRadius: 22,
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 28px 64px rgba(0,0,0,0.28)',
            }}
          >
            {/* Modal header */}
            <div
              style={{
                padding: '16px 20px',
                borderBottom: '1px solid #E2E8F0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                background: 'linear-gradient(180deg, #F0FDFA 0%, #FFFFFF 100%)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 12,
                    background: '#0F766E',
                    color: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <ShieldCheck size={20} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <h3
                    style={{
                      margin: 0,
                      fontSize: 17,
                      fontWeight: 800,
                      color: '#0F172A',
                      letterSpacing: -0.2,
                    }}
                  >
                    Complete visit audit
                  </h3>
                  <p style={{ margin: '3px 0 0', fontSize: 12.5, color: '#64748B', fontWeight: 600 }}>
                    {selectedProofVisit.patientName} · {selectedProofVisit.workerName} (
                    {selectedProofVisit.workerId})
                  </p>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ProofBadge status={selectedProofVisit.proofStatus} />
                <button
                  type="button"
                  onClick={() => setSelectedProofVisit(null)}
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    border: '1px solid #E2E8F0',
                    background: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    color: '#64748B',
                  }}
                  aria-label="Close"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Body */}
            <div
              className="audit-body"
              style={{
                display: 'grid',
                gridTemplateColumns: '1.05fr 1fr',
                minHeight: 0,
                flex: 1,
                overflow: 'hidden',
              }}
            >
              {/* Photo column */}
              <div
                style={{
                  background: '#0B1220',
                  display: 'flex',
                  flexDirection: 'column',
                  minHeight: 0,
                  borderRight: '1px solid #1E293B',
                }}
              >
                <div
                  style={{
                    flex: 1,
                    minHeight: 280,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'relative',
                    overflow: 'auto',
                  }}
                >
                  {selectedProofVisit.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={getDisplayPhotoUrl(selectedProofVisit.photoUrl)}
                      alt="Field visit proof"
                      style={{
                        width: '100%',
                        maxHeight: '100%',
                        objectFit: 'contain',
                        display: 'block',
                      }}
                    />
                  ) : (
                    <div style={{ textAlign: 'center', color: '#94A3B8', padding: 32 }}>
                      <ImageIcon size={40} style={{ margin: '0 auto 10px', display: 'block' }} />
                      <div style={{ fontWeight: 700, color: '#E2E8F0' }}>No photo preview</div>
                      <div style={{ fontSize: 12.5, marginTop: 4 }}>
                        Capture was logged with geo-watermark metadata.
                      </div>
                    </div>
                  )}
                </div>

                <div
                  style={{
                    padding: '12px 16px',
                    background: 'rgba(0,0,0,0.55)',
                    borderTop: '1px solid rgba(255,255,255,0.08)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: 12,
                    alignItems: 'flex-start',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: 10.5,
                        fontWeight: 800,
                        color: '#38BDF8',
                        letterSpacing: 0.4,
                        textTransform: 'uppercase',
                        marginBottom: 4,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 5,
                      }}
                    >
                      <CheckCircle2 size={12} /> Geo-watermark metadata
                    </div>
                    <div
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: 11,
                        color: '#5EEAD4',
                        lineHeight: 1.45,
                        wordBreak: 'break-word',
                      }}
                    >
                      {selectedProofVisit.photoWatermark ||
                        'Verified field capture · Anti-tamper active'}
                    </div>
                  </div>
                  {selectedProofVisit.photoUrl && (
                    <a
                      href={getDisplayPhotoUrl(selectedProofVisit.photoUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        flexShrink: 0,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        padding: '7px 10px',
                        borderRadius: 8,
                        background: 'rgba(255,255,255,0.08)',
                        border: '1px solid rgba(255,255,255,0.15)',
                        color: '#E2E8F0',
                        fontSize: 11.5,
                        fontWeight: 700,
                        textDecoration: 'none',
                      }}
                    >
                      <ExternalLink size={12} /> Full size
                    </a>
                  )}
                </div>
              </div>

              {/* Details column */}
              <div
                style={{
                  overflowY: 'auto',
                  padding: 20,
                  background: '#FFFFFF',
                  minHeight: 0,
                }}
              >
                {(selectedProofVisit.diagnosticSuggestion ||
                  selectedProofVisit.clinicalTriage ||
                  selectedProofVisit.symptoms) && (
                  <div
                    style={{
                      background: criticalBox(selectedProofVisit.clinicalTriage).bg,
                      border: `1px solid ${criticalBox(selectedProofVisit.clinicalTriage).border}`,
                      borderRadius: 14,
                      padding: '14px 16px',
                      marginBottom: 16,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 7,
                        marginBottom: 8,
                        fontSize: 12,
                        fontWeight: 800,
                        color: criticalBox(selectedProofVisit.clinicalTriage).title,
                        textTransform: 'uppercase',
                        letterSpacing: 0.3,
                      }}
                    >
                      <Activity size={14} />
                      Clinical triage & AI suggestion
                    </div>
                    {selectedProofVisit.diagnosticSuggestion && (
                      <div style={{ fontSize: 14, fontWeight: 800, color: '#0F172A', marginBottom: 4 }}>
                        {selectedProofVisit.diagnosticSuggestion}
                      </div>
                    )}
                    {selectedProofVisit.clinicalTriage && (
                      <div
                        style={{
                          fontSize: 13,
                          fontWeight: 700,
                          color: criticalBox(selectedProofVisit.clinicalTriage).title,
                          marginBottom: 4,
                          lineHeight: 1.45,
                        }}
                      >
                        {selectedProofVisit.clinicalTriage}
                      </div>
                    )}
                    {selectedProofVisit.symptoms && (
                      <div style={{ fontSize: 12.5, color: '#64748B', marginTop: 4 }}>
                        <strong>Symptoms:</strong> {selectedProofVisit.symptoms}
                      </div>
                    )}
                  </div>
                )}

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 10,
                    marginBottom: 16,
                  }}
                >
                  <InfoTile
                    label="ABDM identity"
                    value={
                      selectedProofVisit.verifiedAbhaId
                        ? `Verified · ${selectedProofVisit.verifiedAbhaId}`
                        : selectedProofVisit.abhaBypassReason
                          ? `Bypassed · ${selectedProofVisit.abhaBypassReason}`
                          : 'Not specified'
                    }
                    tone={selectedProofVisit.verifiedAbhaId ? 'good' : 'warn'}
                  />
                  <InfoTile
                    label="Geofence distance"
                    value={`${formatDistance(selectedProofVisit.distanceMeters)} · ${
                      isWithinGeofence(selectedProofVisit.distanceMeters)
                        ? 'Within 100m'
                        : 'Over 100m limit'
                    }`}
                    tone={isWithinGeofence(selectedProofVisit.distanceMeters) ? 'good' : 'bad'}
                  />
                  <InfoTile
                    label="Service & time"
                    value={`${selectedProofVisit.serviceType} · ${selectedProofVisit.date} ${selectedProofVisit.time}`}
                  />
                  <InfoTile
                    label="GPS coordinates"
                    value={
                      selectedProofVisit.latitude != null && selectedProofVisit.longitude != null
                        ? `${selectedProofVisit.latitude.toFixed(4)}°N, ${selectedProofVisit.longitude.toFixed(4)}°E`
                        : 'GPS geofence logged'
                    }
                  />
                </div>

                <div style={{ marginBottom: 16 }}>
                  <div style={sectionLabel}>Recorded vitals</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {selectedProofVisit.vitals.bp && (
                      <VitalPill label="BP" value={selectedProofVisit.vitals.bp} tone="blue" />
                    )}
                    {selectedProofVisit.vitals.spo2 && (
                      <VitalPill label="SpO2" value={selectedProofVisit.vitals.spo2} tone="teal" />
                    )}
                    {selectedProofVisit.vitals.temperature && (
                      <VitalPill label="Temp" value={selectedProofVisit.vitals.temperature} tone="amber" />
                    )}
                    {selectedProofVisit.vitals.weight && (
                      <VitalPill label="Weight" value={selectedProofVisit.vitals.weight} />
                    )}
                    {selectedProofVisit.vitals.pulse && (
                      <VitalPill label="Pulse" value={`${selectedProofVisit.vitals.pulse} bpm`} tone="rose" />
                    )}
                    {!selectedProofVisit.vitals.bp &&
                      !selectedProofVisit.vitals.spo2 &&
                      !selectedProofVisit.vitals.temperature && (
                        <span style={{ fontSize: 13, color: '#94A3B8' }}>No vitals recorded</span>
                      )}
                  </div>
                </div>

                <div
                  style={{
                    background: '#F0FDFA',
                    border: '1px solid #99F6E4',
                    borderRadius: 14,
                    padding: 14,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 10,
                    }}
                  >
                    <div style={{ ...sectionLabel, marginBottom: 0, color: '#0F766E' }}>
                      NHM incentive breakdown
                    </div>
                    <div style={{ fontSize: 18, fontWeight: 800, color: '#0F172A' }}>
                      ₹{selectedProofVisit.incentiveAmount.toFixed(0)}
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {(selectedProofVisit.incentiveBreakdown &&
                    selectedProofVisit.incentiveBreakdown.length > 0
                      ? selectedProofVisit.incentiveBreakdown
                      : [{ label: 'Base Household Survey', amount: selectedProofVisit.incentiveAmount }]
                    ).map((item, idx) => (
                      <div
                        key={idx}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          background: '#FFFFFF',
                          borderRadius: 9,
                          padding: '8px 11px',
                          border: '1px solid #CCFBF1',
                          fontSize: 13,
                          fontWeight: 600,
                          color: '#334155',
                        }}
                      >
                        <span>✓ {item.label}</span>
                        <strong style={{ color: '#0F766E' }}>+₹{item.amount.toFixed(0)}</strong>
                      </div>
                    ))}
                  </div>
                  <div style={{ marginTop: 10 }}>
                    <IncentiveBadge status={selectedProofVisit.incentiveStatus} />
                  </div>
                </div>
              </div>
            </div>

            {/* Sticky action bar */}
            <div
              style={{
                padding: '14px 20px',
                borderTop: '1px solid #E2E8F0',
                background: '#F8FAFC',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              {selectedProofVisit.incentiveStatus === 'approved' ||
              selectedProofVisit.incentiveStatus === 'paid' ? (
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 7,
                    color: '#047857',
                    fontSize: 13,
                    fontWeight: 800,
                  }}
                >
                  <CheckCircle2 size={16} />
                  Visit verified · Incentive ₹{selectedProofVisit.incentiveAmount.toFixed(0)} approved
                </div>
              ) : (
                <div style={{ fontSize: 13, color: '#64748B', fontWeight: 600 }}>
                  Medical officer decision required before disbursement
                </div>
              )}

              <div style={{ display: 'flex', gap: 8, marginLeft: 'auto', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  disabled={isUpdating === selectedProofVisit.id}
                  onClick={() =>
                    handleUpdateStatus(selectedProofVisit.id, 'pending', 'suspicious')
                  }
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 7,
                    padding: '11px 14px',
                    borderRadius: 11,
                    border: '1.5px solid #FECACA',
                    background: '#FEF2F2',
                    color: '#B91C1C',
                    fontWeight: 800,
                    fontSize: 13,
                    cursor: 'pointer',
                  }}
                >
                  <Ban size={14} />
                  Flag suspicious
                </button>
                <button
                  type="button"
                  disabled={
                    isUpdating === selectedProofVisit.id ||
                    selectedProofVisit.incentiveStatus === 'approved' ||
                    selectedProofVisit.incentiveStatus === 'paid'
                  }
                  onClick={() =>
                    handleUpdateStatus(selectedProofVisit.id, 'approved', 'verified')
                  }
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 7,
                    padding: '11px 16px',
                    borderRadius: 11,
                    border: 'none',
                    background:
                      selectedProofVisit.incentiveStatus === 'approved' ||
                      selectedProofVisit.incentiveStatus === 'paid'
                        ? '#94A3B8'
                        : 'linear-gradient(180deg, #10B981 0%, #059669 100%)',
                    color: '#FFFFFF',
                    fontWeight: 800,
                    fontSize: 13,
                    cursor:
                      selectedProofVisit.incentiveStatus === 'approved' ||
                      selectedProofVisit.incentiveStatus === 'paid'
                        ? 'default'
                        : 'pointer',
                    boxShadow: '0 6px 16px rgba(5,150,105,0.3)',
                  }}
                >
                  {isUpdating === selectedProofVisit.id ? (
                    <Loader2 size={15} className="spin" />
                  ) : (
                    <Check size={15} />
                  )}
                  Approve & disburse ₹{selectedProofVisit.incentiveAmount.toFixed(0)}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes visit-spin { to { transform: rotate(360deg); } }
        .spin { animation: visit-spin 0.8s linear infinite; }
        @media (max-width: 1100px) {
          .visit-card-grid { grid-template-columns: 1fr 1fr !important; }
          .visit-card-grid > div { border-right: none !important; border-bottom: 1px solid #F1F5F9; }
        }
        @media (max-width: 720px) {
          .visit-card-grid { grid-template-columns: 1fr !important; }
          .audit-body { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </>
  );
}

const sectionLabel: React.CSSProperties = {
  fontSize: 11,
  fontWeight: 800,
  color: '#94A3B8',
  textTransform: 'uppercase',
  letterSpacing: 0.4,
  marginBottom: 8,
};

function criticalBox(triage?: string) {
  const bad = triage?.includes('CRITICAL') || triage?.includes('HIGH');
  if (bad) {
    return { bg: '#FEF2F2', border: '#FECACA', title: '#B91C1C' };
  }
  return { bg: '#FFFBEB', border: '#FDE68A', title: '#B45309' };
}

function InfoTile({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: 'good' | 'bad' | 'warn';
}) {
  const color =
    tone === 'good' ? '#047857' : tone === 'bad' ? '#B91C1C' : tone === 'warn' ? '#B45309' : '#0F172A';
  return (
    <div
      style={{
        background: '#F8FAFC',
        border: '1px solid #F1F5F9',
        borderRadius: 12,
        padding: '11px 12px',
      }}
    >
      <div style={{ ...sectionLabel, marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 13, fontWeight: 700, color, lineHeight: 1.35, wordBreak: 'break-word' }}>
        {value}
      </div>
    </div>
  );
}
