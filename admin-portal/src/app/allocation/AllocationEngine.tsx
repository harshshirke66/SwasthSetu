'use client';

import React, { useState } from 'react';
import { CaseData, WorkerData } from '@/lib/data-service';
import {
  GitPullRequest,
  CheckCircle2,
  MapPin,
  Briefcase,
  Activity,
  UserCheck,
  ChevronRight,
  AlertCircle,
} from 'lucide-react';

export default function AllocationEngine({
  initialCases,
  workers,
}: {
  initialCases: CaseData[];
  workers: WorkerData[];
}) {
  const [cases, setCases] = useState<CaseData[]>(initialCases);
  const [selectedCaseId, setSelectedCaseId] = useState<string>(
    initialCases[0]?.id || ''
  );
  const [allocatingWorkerId, setAllocatingWorkerId] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const selectedCase = cases.find((c) => c.id === selectedCaseId);
  const approvedWorkers = workers.filter((w) => w.status === 'APPROVED');

  // Compute transparent allocation score for each worker against selectedCase
  const rankedWorkers = approvedWorkers
    .map((worker) => {
      let locationScore = 15;
      let isSameWard = false;

      if (selectedCase && worker.serviceArea.toLowerCase() === selectedCase.serviceArea.toLowerCase()) {
        locationScore = 40;
        isSameWard = true;
      }

      const availabilityScore = worker.availability ? 25 : 5;
      const activeWorkload = worker.activeCasesCount ?? 0;
      const workloadScore = Math.max(0, 20 - activeWorkload * 3);
      const experienceScore = Math.min(15, (worker.experienceYears || 1) * 3);

      const totalScore = locationScore + availabilityScore + workloadScore + experienceScore;

      return {
        ...worker,
        totalScore,
        locationScore,
        availabilityScore,
        workloadScore,
        experienceScore,
        isSameWard,
      };
    })
    .sort((a, b) => b.totalScore - a.totalScore);

  const handleAssign = async (workerId: string) => {
    if (!selectedCaseId) return;

    setAllocatingWorkerId(workerId);
    setSuccessMessage(null);

    try {
      const res = await fetch('/api/admin/allocation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ caseId: selectedCaseId, workerId }),
      });

      if (res.ok) {
        const assignedWorker = workers.find((w) => w.id === workerId);
        setCases((prev) =>
          prev.map((c) =>
            c.id === selectedCaseId
              ? {
                  ...c,
                  status: 'ASSIGNED',
                  assignedWorkerId: workerId,
                  assignedWorkerName: assignedWorker?.fullName ?? 'Assigned',
                }
              : c
          )
        );
        setSuccessMessage(
          `Successfully allocated case to ${assignedWorker?.fullName || 'Worker'} (${assignedWorker?.workerId})!`
        );
      }
    } catch (err) {
      console.error(err);
    } finally {
      setAllocatingWorkerId(null);
    }
  };

  return (
    <div>
      {successMessage && (
        <div
          style={{
            background: 'var(--success-soft)',
            border: '1px solid #A7F3D0',
            color: 'var(--success-dark)',
            padding: '14px 20px',
            borderRadius: 'var(--radius-md)',
            marginBottom: '24px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            fontWeight: 600,
          }}
        >
          <CheckCircle2 size={18} />
          <span>{successMessage}</span>
        </div>
      )}

      <div className="grid-2" style={{ alignItems: 'flex-start' }}>
        {/* Left Column: Selectable Cases List */}
        <div className="card">
          <div style={{ marginBottom: '18px' }}>
            <h3 style={{ fontSize: '16.5px', fontWeight: '800', color: 'var(--text-heading)' }}>
              Select Healthcare Case
            </h3>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Choose an incoming household service request to evaluate candidate health workers
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {cases.length === 0 ? (
              <div style={{ padding: '36px 16px', textAlign: 'center', color: 'var(--text-muted)' }}>
                <AlertCircle size={32} color="#94A3B8" style={{ margin: '0 auto 10px auto', display: 'block' }} />
                <div style={{ fontWeight: '700', color: 'var(--text-heading)', fontSize: '14px' }}>No Cases Awaiting Allocation</div>
                <div style={{ fontSize: '12px', marginTop: '4px' }}>
                  When service requests are created from the community or field visits, they will appear here for automated worker allocation.
                </div>
              </div>
            ) : (
              cases.map((c) => {
                const isSelected = c.id === selectedCaseId;
                const isUnassigned = c.status === 'REQUESTED' || !c.assignedWorkerId;

                return (
                  <div
                    key={c.id}
                    onClick={() => {
                      setSelectedCaseId(c.id);
                      setSuccessMessage(null);
                    }}
                  style={{
                    padding: '16px',
                    borderRadius: 'var(--radius-md)',
                    border: isSelected ? '2px solid var(--primary)' : '1px solid var(--border-light)',
                    background: isSelected ? 'var(--primary-soft)' : '#FFFFFF',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontWeight: '800', fontSize: '14px', color: 'var(--text-heading)' }}>
                          {c.patientName}
                        </span>
                        {c.highRisk && <span className="badge badge-danger">High Risk</span>}
                        {c.pregnant && <span className="badge badge-info">Antenatal</span>}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                        {c.age} yrs · {c.gender} · {c.village} ({c.serviceArea})
                      </div>
                    </div>

                    {isUnassigned ? (
                      <span className="badge badge-warning">Unassigned</span>
                    ) : (
                      <span className="badge badge-success">Assigned</span>
                    )}
                  </div>

                  <div style={{ fontSize: '12.5px', color: 'var(--text-body)', marginTop: '8px', fontWeight: 600 }}>
                    {c.requestedServices.join(' · ')}
                  </div>

                  <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '4px' }}>
                    Preferred: {c.preferredDate} ({c.preferredTime})
                  </div>

                  {c.assignedWorkerName && (
                    <div style={{ marginTop: '8px', fontSize: '11.5px', color: 'var(--primary)', fontWeight: 700 }}>
                      Assigned to: {c.assignedWorkerName}
                    </div>
                  )}
                </div>
              );
            })
          )}
          </div>
        </div>

        {/* Right Column: Transparent Worker Allocation Recommendation */}
        <div className="card">
          <div style={{ marginBottom: '18px' }}>
            <h3 style={{ fontSize: '16.5px', fontWeight: '800', color: 'var(--text-heading)' }}>
              Transparent Worker Allocation Engine
            </h3>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Candidates ranked by location proximity, active workload balance, availability & clinical experience
            </p>
          </div>

          {selectedCase && (
            <div
              style={{
                padding: '12px 16px',
                background: '#F1F5F9',
                borderRadius: 'var(--radius-md)',
                marginBottom: '18px',
                fontSize: '12.5px',
              }}
            >
              Evaluating workers for: <strong>{selectedCase.patientName}</strong> in{' '}
              <span style={{ color: 'var(--primary)', fontWeight: 700 }}>{selectedCase.serviceArea}</span>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {rankedWorkers.map((candidate, idx) => {
              const isAssigned = selectedCase?.assignedWorkerId === candidate.id;
              const isTopChoice = idx === 0;

              return (
                <div
                  key={candidate.id}
                  style={{
                    padding: '16px',
                    borderRadius: 'var(--radius-md)',
                    border: isTopChoice ? '1.5px solid #14B8A6' : '1px solid var(--border-light)',
                    background: isTopChoice ? '#F0FDFA' : '#FFFFFF',
                    boxShadow: isTopChoice ? '0 4px 12px rgba(20, 184, 166, 0.1)' : 'none',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {isTopChoice && (
                          <span
                            style={{
                              background: '#0F766E',
                              color: '#FFFFFF',
                              fontSize: '10.5px',
                              fontWeight: 800,
                              padding: '2px 8px',
                              borderRadius: '999px',
                            }}
                          >
                            TOP MATCH
                          </span>
                        )}
                        <span style={{ fontWeight: '800', fontSize: '14.5px', color: 'var(--text-heading)' }}>
                          {candidate.fullName}
                        </span>
                        <span
                          style={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: '11px',
                            color: 'var(--text-muted)',
                            background: '#F1F5F9',
                            padding: '2px 6px',
                            borderRadius: '4px',
                          }}
                        >
                          {candidate.workerId}
                        </span>
                      </div>

                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                        {candidate.designation} · Ward: <strong>{candidate.serviceArea}</strong>
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '20px', fontWeight: '900', color: isTopChoice ? '#0F766E' : '#334155' }}>
                        {candidate.totalScore}
                        <span style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-muted)' }}>/100</span>
                      </div>
                      <div style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>Match Score</div>
                    </div>
                  </div>

                  {/* Score Breakdown Bar */}
                  <div
                    style={{
                      marginTop: '12px',
                      padding: '10px 12px',
                      background: isTopChoice ? '#CCFBF1' : '#F8FAFC',
                      borderRadius: '8px',
                      fontSize: '11px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      color: '#0F766E',
                      fontWeight: 600,
                    }}
                  >
                    <span>Ward Match: {candidate.locationScore}/40</span>
                    <span>Availability: {candidate.availabilityScore}/25</span>
                    <span>Workload: {candidate.workloadScore}/20</span>
                    <span>Experience: {candidate.experienceScore}/15</span>
                  </div>

                  <div style={{ marginTop: '14px', display: 'flex', justifyContent: 'flex-end' }}>
                    {isAssigned ? (
                      <span className="badge badge-success" style={{ padding: '8px 16px', fontSize: '12px' }}>
                        <CheckCircle2 size={14} /> Currently Assigned
                      </span>
                    ) : (
                      <button
                        onClick={() => handleAssign(candidate.id)}
                        disabled={allocatingWorkerId === candidate.id}
                        className="btn btn-primary"
                        style={{ padding: '8px 16px', fontSize: '12.5px' }}
                      >
                        <UserCheck size={15} />
                        {allocatingWorkerId === candidate.id ? 'Assigning...' : 'Assign to Case'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
