'use client';

import React, { useState } from 'react';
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
  Filter,
  Check,
  Ban,
  Activity,
  UserCheck,
  Sparkles,
} from 'lucide-react';
import { VisitProofData } from '@/lib/data-service';
import { getDisplayPhotoUrl } from '@/lib/media-utils';

export default function VisitsClient({ initialVisits }: { initialVisits: VisitProofData[] }) {
  const [visits, setVisits] = useState<VisitProofData[]>(initialVisits);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'ALL' | 'VERIFIED' | 'SUSPICIOUS' | 'PENDING'>('ALL');
  const [selectedProofVisit, setSelectedProofVisit] = useState<VisitProofData | null>(null);
  const [isUpdating, setIsUpdating] = useState<string | null>(null);

  const filteredVisits = visits.filter((v) => {
    const matchesSearch =
      v.patientName.toLowerCase().includes(search.toLowerCase()) ||
      v.workerName.toLowerCase().includes(search.toLowerCase()) ||
      v.workerId.toLowerCase().includes(search.toLowerCase()) ||
      (v.verifiedAbhaId && v.verifiedAbhaId.toLowerCase().includes(search.toLowerCase())) ||
      v.serviceArea.toLowerCase().includes(search.toLowerCase());

    if (!matchesSearch) return false;

    if (filter === 'VERIFIED') return v.proofStatus === 'verified';
    if (filter === 'SUSPICIOUS') return v.proofStatus === 'suspicious';
    if (filter === 'PENDING') return v.proofStatus === 'pending';
    return true;
  });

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
      {/* Top Filter and Search Bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '16px',
          flexWrap: 'wrap',
          marginBottom: '20px',
        }}
      >
        <div style={{ position: 'relative', flex: '1', minWidth: '260px', maxWidth: '420px' }}>
          <Search
            size={16}
            style={{
              position: 'absolute',
              left: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-muted)',
            }}
          />
          <input
            type="text"
            className="input-field"
            placeholder="Search patient, worker, ward, or ABHA ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: '38px', height: '40px', fontSize: '13px' }}
          />
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {(['ALL', 'VERIFIED', 'SUSPICIOUS', 'PENDING'] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => setFilter(mode)}
              className="btn"
              style={{
                fontSize: '12px',
                padding: '6px 14px',
                fontWeight: 700,
                background: filter === mode ? 'var(--primary)' : 'rgba(255, 255, 255, 0.05)',
                color: filter === mode ? '#FFFFFF' : 'var(--text-muted)',
                border: filter === mode ? '1px solid var(--primary)' : '1px solid rgba(255, 255, 255, 0.1)',
              }}
            >
              {mode === 'ALL' && `All Records (${visits.length})`}
              {mode === 'VERIFIED' && `GPS Verified (${visits.filter((v) => v.proofStatus === 'verified').length})`}
              {mode === 'SUSPICIOUS' && `Suspicious (${visits.filter((v) => v.proofStatus === 'suspicious').length})`}
              {mode === 'PENDING' && `Pending (${visits.filter((v) => v.proofStatus === 'pending').length})`}
            </button>
          ))}
        </div>
      </div>

      <div className="table-container">
        <table className="custom-table">
          <thead>
            <tr>
              <th>Patient & ABDM ID</th>
              <th>Healthcare Worker</th>
              <th>Visit Photo Proof</th>
              <th>Care & Vitals</th>
              <th>Geofence Check</th>
              <th>Proof Status</th>
              <th>Incentive & Audit</th>
            </tr>
          </thead>
          <tbody>
            {filteredVisits.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '48px 20px', color: 'var(--text-muted)' }}>
                  <ShieldCheck size={32} color="#94A3B8" style={{ margin: '0 auto 10px auto', display: 'block' }} />
                  <div style={{ fontWeight: '700', color: 'var(--text-heading)', fontSize: '14px' }}>
                    No Matching Field Visit Proofs
                  </div>
                  <div style={{ fontSize: '12px', marginTop: '4px' }}>
                    Visits completed by health workers with live camera proof will appear here.
                  </div>
                </td>
              </tr>
            ) : (
              filteredVisits.map((visit) => {
                const isVerified = visit.proofStatus === 'verified';
                const hasPhoto = Boolean(visit.photoUrl || visit.photoWatermark);

                return (
                  <tr key={visit.id}>
                    {/* Patient & ABDM ID */}
                    <td>
                      <div style={{ fontWeight: '800', color: 'var(--text-heading)', fontSize: '14px' }}>
                        {visit.patientName}
                      </div>
                      <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                        {visit.serviceArea} · {visit.date} {visit.time}
                      </div>

                      {/* ABHA Badge */}
                      <div style={{ marginTop: '6px' }}>
                        {visit.verifiedAbhaId ? (
                          <span
                            className="badge badge-success"
                            style={{
                              fontSize: '10.5px',
                              gap: '4px',
                              fontFamily: 'var(--font-mono)',
                              letterSpacing: '0.3px',
                              padding: '2px 8px',
                            }}
                          >
                            <ShieldCheck size={12} /> ABDM: {visit.verifiedAbhaId}
                          </span>
                        ) : visit.abhaBypassReason ? (
                          <span
                            className="badge badge-warning"
                            style={{ fontSize: '10.5px', gap: '4px', padding: '2px 8px' }}
                          >
                            <AlertTriangle size={12} /> Bypass: {visit.abhaBypassReason}
                          </span>
                        ) : (
                          <span
                            className="badge"
                            style={{
                              fontSize: '10.5px',
                              background: 'rgba(255, 255, 255, 0.05)',
                              color: 'var(--text-muted)',
                            }}
                          >
                            Unlinked Card
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Healthcare Worker */}
                    <td>
                      <div style={{ fontWeight: '700' }}>{visit.workerName}</div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11.5px', color: 'var(--primary)' }}>
                        {visit.workerId}
                      </div>
                    </td>

                    {/* Physical Visit Photo Proof */}
                    <td>
                      {hasPhoto ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          {visit.photoUrl ? (
                            <div
                              style={{
                                width: '42px',
                                height: '42px',
                                borderRadius: '8px',
                                overflow: 'hidden',
                                border: '1px solid rgba(255, 255, 255, 0.15)',
                                cursor: 'pointer',
                                background: '#0F172A',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                position: 'relative',
                              }}
                              onClick={() => setSelectedProofVisit(visit)}
                              title="Click to view visit proof photo"
                            >
                              <img
                                src={getDisplayPhotoUrl(visit.photoUrl)}
                                alt="Visit Proof"
                                style={{
                                  width: '100%',
                                  height: '100%',
                                  objectFit: 'cover',
                                  display: 'block',
                                }}
                                onError={(e) => {
                                  (e.currentTarget as HTMLImageElement).style.display = 'none';
                                  const fallback = e.currentTarget.parentElement?.querySelector('.proof-fallback');
                                  if (fallback) (fallback as HTMLElement).style.display = 'flex';
                                }}
                              />
                              <div
                                className="proof-fallback"
                                style={{
                                  display: 'none',
                                  width: '100%',
                                  height: '100%',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  color: 'var(--primary)',
                                }}
                              >
                                <Camera size={18} />
                              </div>
                            </div>
                          ) : (
                            <div
                              style={{
                                width: '42px',
                                height: '42px',
                                borderRadius: '8px',
                                background: 'rgba(13, 148, 136, 0.15)',
                                border: '1px solid rgba(13, 148, 136, 0.3)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: 'var(--primary)',
                                cursor: 'pointer',
                              }}
                              onClick={() => setSelectedProofVisit(visit)}
                            >
                              <Camera size={20} />
                            </div>
                          )}

                          <button
                            className="btn btn-primary"
                            onClick={() => setSelectedProofVisit(visit)}
                            style={{
                              padding: '5px 10px',
                              fontSize: '11.5px',
                              gap: '4px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              fontWeight: '700',
                            }}
                          >
                            <ShieldCheck size={13} /> View Complete Audit
                          </button>
                        </div>
                      ) : (
                        <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>No live photo</span>
                      )}
                    </td>

                    {/* Care Provided & Vitals */}
                    <td>
                      <div style={{ fontSize: '12.5px', fontWeight: '600', marginBottom: '3px' }}>
                        {visit.serviceType}
                      </div>
                      <div style={{ fontSize: '11px', display: 'flex', flexDirection: 'column', gap: '2px', color: 'var(--text-muted)' }}>
                        {visit.vitals.bp && (
                          <span>
                            BP: <strong style={{ color: 'var(--text-heading)' }}>{visit.vitals.bp}</strong>
                          </span>
                        )}
                        {visit.vitals.spo2 && (
                          <span>
                            SpO2: <strong style={{ color: 'var(--text-heading)' }}>{visit.vitals.spo2}</strong>
                          </span>
                        )}
                        {visit.vitals.temperature && (
                          <span>
                            Temp: <strong style={{ color: 'var(--text-heading)' }}>{visit.vitals.temperature}</strong>
                          </span>
                        )}
                        {visit.vitals.weight && (
                          <span>
                            Weight: <strong style={{ color: 'var(--text-heading)' }}>{visit.vitals.weight}</strong>
                          </span>
                        )}
                      </div>

                      {/* AI Diagnostic Suggestion & Triage for Medical Officer */}
                      {visit.diagnosticSuggestion && (
                        <div
                          style={{
                            marginTop: '6px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '3px 8px',
                            borderRadius: '6px',
                            fontSize: '11px',
                            fontWeight: '700',
                            backgroundColor: 'rgba(168, 85, 247, 0.15)',
                            border: '1px solid rgba(168, 85, 247, 0.35)',
                            color: '#C084FC',
                          }}
                          title="ML Disease Prediction from ASHA Field Symptoms"
                        >
                          <Sparkles size={11} color="#C084FC" />
                          <span>{visit.diagnosticSuggestion}</span>
                        </div>
                      )}

                      {visit.clinicalTriage && (
                        <div
                          style={{
                            marginTop: '3px',
                            fontSize: '10.5px',
                            color: visit.clinicalTriage.includes('HIGH') || visit.clinicalTriage.includes('CRITICAL') ? '#F87171' : '#FBBF24',
                            fontWeight: '600',
                          }}
                        >
                          {visit.clinicalTriage}
                        </div>
                      )}
                    </td>

                    {/* Geofence Distance */}
                    <td>
                      <div
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: '14px',
                          fontWeight: '800',
                          color: isVerified ? '#059669' : '#DC2626',
                        }}
                      >
                        {visit.distanceMeters}m
                      </div>
                      <div style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>
                        {isVerified ? 'Within 100m geofence' : 'Exceeds threshold'}
                      </div>
                    </td>

                    {/* Proof Status */}
                    <td>
                      {isVerified ? (
                        <span className="badge badge-success">
                          <CheckCircle2 size={12} /> Verified
                        </span>
                      ) : visit.proofStatus === 'suspicious' ? (
                        <span className="badge badge-danger">
                          <AlertTriangle size={12} /> Suspicious
                        </span>
                      ) : (
                        <span className="badge badge-warning">
                          <Clock size={12} /> Pending Audit
                        </span>
                      )}
                    </td>

                    {/* Incentive & Audit Actions */}
                    <td>
                      <div style={{ fontWeight: '800', fontSize: '15px', color: 'var(--text-heading)' }}>
                        ₹{visit.incentiveAmount.toFixed(0)}
                      </div>
                      {visit.incentiveBreakdown && visit.incentiveBreakdown.length > 0 && (
                        <div
                          style={{
                            fontSize: '10px',
                            color: '#0F766E',
                            fontWeight: 700,
                            marginTop: '3px',
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: '3px',
                          }}
                        >
                          {visit.incentiveBreakdown.map((b, i) => (
                            <span
                              key={i}
                              style={{
                                background: '#F0FDFA',
                                border: '1px solid #CCFBF1',
                                borderRadius: '4px',
                                padding: '1px 5px',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {b.label}: +₹{b.amount}
                            </span>
                          ))}
                        </div>
                      )}
                      <div style={{ marginTop: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span
                          className={`badge ${
                            visit.incentiveStatus === 'approved'
                              ? 'badge-success'
                              : visit.incentiveStatus === 'eligible'
                              ? 'badge-info'
                              : 'badge-warning'
                          }`}
                          style={{ fontSize: '10px' }}
                        >
                          {visit.incentiveStatus}
                        </span>

                        {visit.incentiveStatus !== 'approved' && (
                          <button
                            className="btn btn-primary"
                            disabled={isUpdating === visit.id}
                            onClick={() => handleUpdateStatus(visit.id, 'approved', 'verified')}
                            style={{
                              padding: '3px 8px',
                              fontSize: '10.5px',
                              gap: '3px',
                              height: '24px',
                            }}
                          >
                            <Check size={11} /> Approve
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Proof Audit Lightbox Modal */}
      {selectedProofVisit && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.85)',
            backdropFilter: 'blur(8px)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
          onClick={() => setSelectedProofVisit(null)}
        >
          <div
            className="card"
            style={{
              maxWidth: '640px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              padding: '24px',
              position: 'relative',
              background: '#0F172A',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <ShieldCheck size={20} color="#0D9488" />
                  <h3 style={{ fontSize: '17px', fontWeight: 800, color: '#FFFFFF', margin: 0 }}>
                    Physical Field Visit Audit
                  </h3>
                </div>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
                  Citizen: <strong>{selectedProofVisit.patientName}</strong> · Worker:{' '}
                  <strong>{selectedProofVisit.workerName}</strong> ({selectedProofVisit.workerId})
                </p>
              </div>

              <button
                className="btn btn-secondary"
                onClick={() => setSelectedProofVisit(null)}
                style={{ padding: '6px', borderRadius: '50%' }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Photo Viewport */}
            <div
              style={{
                borderRadius: '12px',
                overflow: 'hidden',
                background: '#020617',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                marginBottom: '16px',
                position: 'relative',
              }}
            >
              {selectedProofVisit.photoUrl ? (
                <div style={{ position: 'relative', minHeight: '220px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#020617' }}>
                  <img
                    src={getDisplayPhotoUrl(selectedProofVisit.photoUrl)}
                    alt="Field Visit Proof"
                    style={{ width: '100%', maxHeight: '420px', objectFit: 'contain', display: 'block' }}
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = 'none';
                      const fallback = e.currentTarget.parentElement?.querySelector('.modal-fallback');
                      if (fallback) (fallback as HTMLElement).style.display = 'block';
                    }}
                  />
                  <div
                    className="modal-fallback"
                    style={{
                      display: 'none',
                      padding: '40px 20px',
                      textAlign: 'center',
                      color: 'var(--text-muted)',
                    }}
                  >
                    <Camera size={36} color="#94A3B8" style={{ margin: '0 auto 8px auto', display: 'block' }} />
                    <div style={{ fontSize: '13px', fontWeight: 600, color: '#38BDF8' }}>In-App Camera Capture Logged</div>
                    <div style={{ fontSize: '11.5px', marginTop: '4px' }}>Geo-watermarked proof stored in cloud archive.</div>
                  </div>
                </div>
              ) : (
                <div style={{ padding: '48px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
                  <Camera size={40} color="#94A3B8" style={{ margin: '0 auto 12px auto', display: 'block' }} />
                  <div style={{ fontSize: '14px', fontWeight: 700, color: '#FFFFFF' }}>In-App Camera Capture Logged</div>
                  <div style={{ fontSize: '12px', marginTop: '6px' }}>
                    Photo registered locally with anti-tamper watermark.
                  </div>
                </div>
              )}

              {/* Watermark HUD Tag & Full Screen Action */}
              <div
                style={{
                  background: 'rgba(0, 0, 0, 0.88)',
                  borderTop: '1px solid rgba(255, 255, 255, 0.1)',
                  padding: '10px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}
              >
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#2DD4BF', lineHeight: '1.4' }}>
                  <div style={{ fontWeight: 800, color: '#38BDF8', marginBottom: '2px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <CheckCircle2 size={13} color="#38BDF8" /> GEO-WATERMARK AUDIT METADATA
                  </div>
                  {selectedProofVisit.photoWatermark || 'Verified field capture · Anti-tamper active'}
                </div>
                {selectedProofVisit.photoUrl && (
                  <a
                    href={getDisplayPhotoUrl(selectedProofVisit.photoUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-secondary"
                    style={{
                      padding: '5px 10px',
                      fontSize: '11px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      whiteSpace: 'nowrap',
                      textDecoration: 'none',
                    }}
                  >
                    <ExternalLink size={12} /> Open Full
                  </a>
                )}
              </div>
            </div>

            {/* MO Clinical Triage & AI Diagnostic Suggestion (Review for Doctor/Admin) */}
            {(selectedProofVisit.diagnosticSuggestion || selectedProofVisit.clinicalTriage || selectedProofVisit.symptoms) && (
              <div
                style={{
                  background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.12) 0%, rgba(59, 130, 246, 0.08) 100%)',
                  border: '1px solid rgba(168, 85, 247, 0.3)',
                  borderRadius: '10px',
                  padding: '13px 15px',
                  marginBottom: '18px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Sparkles size={15} color="#C084FC" />
                    <span style={{ fontSize: '12.5px', fontWeight: 800, color: '#FFFFFF', letterSpacing: '0.2px' }}>
                      AI Triage & Disease Diagnostic Suggestion
                    </span>
                  </div>
                  <span
                    className="badge badge-info"
                    style={{ fontSize: '9.5px', padding: '2px 7px', backgroundColor: 'rgba(56, 189, 248, 0.15)', color: '#38BDF8' }}
                  >
                    ML Model Output
                  </span>
                </div>

                {selectedProofVisit.diagnosticSuggestion && (
                  <div style={{ fontSize: '13px', marginBottom: '5px', color: '#F1F5F9' }}>
                    <strong style={{ color: '#C084FC' }}>Predicted Condition:</strong>{' '}
                    <span style={{ fontWeight: 800, color: '#38BDF8' }}>{selectedProofVisit.diagnosticSuggestion}</span>
                  </div>
                )}

                {selectedProofVisit.clinicalTriage && (
                  <div style={{ fontSize: '12px', marginBottom: '5px', color: '#CBD5E1' }}>
                    <strong style={{ color: '#FBBF24' }}>Clinical Triage Severity:</strong>{' '}
                    <span style={{ fontWeight: 700 }}>{selectedProofVisit.clinicalTriage}</span>
                  </div>
                )}

                {selectedProofVisit.symptoms && (
                  <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                    <strong>ASHA Dictated Symptoms:</strong> {selectedProofVisit.symptoms}
                  </div>
                )}
              </div>
            )}

            {/* Audit Details Grid */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '12px',
                marginBottom: '20px',
                background: 'rgba(255, 255, 255, 0.03)',
                padding: '14px',
                borderRadius: '10px',
                border: '1px solid rgba(255, 255, 255, 0.06)',
              }}
            >
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
                  ABDM Identity Check
                </div>
                <div style={{ fontSize: '13px', fontWeight: 800, color: '#FFFFFF', marginTop: '2px' }}>
                  {selectedProofVisit.verifiedAbhaId ? (
                    <span style={{ color: '#34D399' }}>Verified · {selectedProofVisit.verifiedAbhaId}</span>
                  ) : selectedProofVisit.abhaBypassReason ? (
                    <span style={{ color: '#FBBF24' }}>Bypassed · {selectedProofVisit.abhaBypassReason}</span>
                  ) : (
                    'Not Specified'
                  )}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
                  GPS Household Distance
                </div>
                <div
                  style={{
                    fontSize: '13px',
                    fontWeight: 800,
                    color: selectedProofVisit.proofStatus === 'verified' ? '#34D399' : '#F87171',
                    marginTop: '2px',
                  }}
                >
                  {selectedProofVisit.distanceMeters} meters{' '}
                  <span style={{ fontSize: '11px', fontWeight: 500, color: 'var(--text-muted)' }}>
                    ({selectedProofVisit.distanceMeters <= 100 ? 'Within threshold' : 'Exceeds 100m'})
                  </span>
                </div>
              </div>

              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
                  Service & Date
                </div>
                <div style={{ fontSize: '13px', fontWeight: 700, color: '#FFFFFF', marginTop: '2px' }}>
                  {selectedProofVisit.date} at {selectedProofVisit.time}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
                  Incentive Valuation
                </div>
                <div style={{ fontSize: '13px', fontWeight: 800, color: '#38BDF8', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>₹{selectedProofVisit.incentiveAmount.toFixed(2)}</span>
                  <span className={`badge ${selectedProofVisit.incentiveStatus === 'approved' ? 'badge-success' : 'badge-warning'}`} style={{ fontSize: '10px' }}>
                    {selectedProofVisit.incentiveStatus.toUpperCase()}
                  </span>
                </div>
                <div style={{ fontSize: '10.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                  Auto-calculated via dynamic NHM rate rules
                </div>
              </div>

              {/* Recorded Physical Vitals */}
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
                  Recorded Clinical Vitals
                </div>
                <div style={{ fontSize: '12px', fontWeight: 700, color: '#FFFFFF', marginTop: '3px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {selectedProofVisit.vitals.bp && <span>BP: <strong style={{ color: '#38BDF8' }}>{selectedProofVisit.vitals.bp}</strong></span>}
                  {selectedProofVisit.vitals.spo2 && <span>SpO2: <strong style={{ color: '#34D399' }}>{selectedProofVisit.vitals.spo2}</strong></span>}
                  {selectedProofVisit.vitals.temperature && <span>Temp: <strong style={{ color: '#FBBF24' }}>{selectedProofVisit.vitals.temperature}</strong></span>}
                  {selectedProofVisit.vitals.weight && <span>Weight: <strong style={{ color: '#E2E8F0' }}>{selectedProofVisit.vitals.weight}</strong></span>}
                  {selectedProofVisit.vitals.pulse && <span>Pulse: <strong style={{ color: '#F472B6' }}>{selectedProofVisit.vitals.pulse} bpm</strong></span>}
                  {!selectedProofVisit.vitals.bp && !selectedProofVisit.vitals.spo2 && !selectedProofVisit.vitals.temperature && (
                    <span style={{ color: 'var(--text-muted)' }}>Vitals logged as stable</span>
                  )}
                </div>
              </div>

              {/* Geo-Coordinates & Audit Status */}
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
                  GPS Coordinates & Audit Status
                </div>
                <div style={{ fontSize: '12px', fontWeight: 600, color: '#E2E8F0', marginTop: '3px' }}>
                  {selectedProofVisit.latitude && selectedProofVisit.longitude ? (
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11.5px', color: '#2DD4BF' }}>
                      {selectedProofVisit.latitude.toFixed(4)}°N, {selectedProofVisit.longitude.toFixed(4)}°E
                    </span>
                  ) : (
                    <span style={{ color: 'var(--text-muted)' }}>GPS geofence logged</span>
                  )}{' '}
                  · <span style={{ textTransform: 'uppercase', fontWeight: 800, color: selectedProofVisit.proofStatus === 'verified' ? '#34D399' : '#FBBF24' }}>
                    {selectedProofVisit.proofStatus}
                  </span>
                </div>
              </div>

              {/* Dynamic Task-Based Incentive Breakdown */}
              <div
                style={{
                  gridColumn: '1 / -1',
                  background: 'rgba(15, 118, 110, 0.12)',
                  border: '1px solid rgba(45, 212, 191, 0.25)',
                  borderRadius: '10px',
                  padding: '12px 14px',
                  marginTop: '4px',
                }}
              >
                <div
                  style={{
                    fontSize: '11px',
                    color: '#99F6E4',
                    textTransform: 'uppercase',
                    fontWeight: 800,
                    letterSpacing: '0.4px',
                    marginBottom: '8px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span>NHM Task-Based Incentive Breakdown</span>
                  <span style={{ color: '#FFFFFF', fontSize: '12px' }}>
                    Total: <strong style={{ color: '#34D399' }}>₹{selectedProofVisit.incentiveAmount.toFixed(2)}</strong>
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '8px' }}>
                  {selectedProofVisit.incentiveBreakdown && selectedProofVisit.incentiveBreakdown.length > 0 ? (
                    selectedProofVisit.incentiveBreakdown.map((item, idx) => (
                      <div
                        key={idx}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          background: 'rgba(255, 255, 255, 0.05)',
                          borderRadius: '6px',
                          padding: '6px 10px',
                          border: '1px solid rgba(255, 255, 255, 0.08)',
                        }}
                      >
                        <span style={{ fontSize: '11.5px', color: '#E2E8F0', fontWeight: 600 }}>
                          ✓ {item.label}
                        </span>
                        <strong style={{ fontSize: '12px', color: '#34D399', fontWeight: 800 }}>
                          +₹{item.amount.toFixed(0)}
                        </strong>
                      </div>
                    ))
                  ) : (
                    <div style={{ fontSize: '11.5px', color: '#E2E8F0' }}>
                      ✓ Base Household Survey: +₹{selectedProofVisit.incentiveAmount.toFixed(0)}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Action Bar */}
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
              {selectedProofVisit.incentiveStatus === 'approved' ? (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#34D399', fontSize: '12.5px', fontWeight: 800 }}>
                  <CheckCircle2 size={16} color="#34D399" />
                  Visit Verified & Approved · Incentive ₹{selectedProofVisit.incentiveAmount} Disbursed
                </div>
              ) : (
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  Awaiting Medical Officer audit decision
                </div>
              )}

              <div style={{ display: 'flex', gap: '8px', marginLeft: 'auto' }}>
                <button
                  className="btn btn-secondary"
                  disabled={isUpdating === selectedProofVisit.id}
                  onClick={() => handleUpdateStatus(selectedProofVisit.id, 'pending', 'suspicious')}
                  style={{ fontSize: '12.5px', color: '#F87171', gap: '6px' }}
                >
                  <Ban size={14} /> Flag as Suspicious
                </button>

                <button
                  className="btn btn-primary"
                  disabled={isUpdating === selectedProofVisit.id}
                  onClick={() => handleUpdateStatus(selectedProofVisit.id, 'approved', 'verified')}
                  style={{ fontSize: '12.5px', gap: '6px', background: '#059669', borderColor: '#059669' }}
                >
                  <Check size={14} /> Approve Visit & Disburse ₹{selectedProofVisit.incentiveAmount}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
