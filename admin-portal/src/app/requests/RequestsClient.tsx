'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  CalendarCheck2,
  Search,
  Filter,
  User,
  Phone,
  MapPin,
  Clock,
  Calendar,
  AlertTriangle,
  Baby,
  CheckCircle2,
  XCircle,
  Stethoscope,
  ChevronRight,
  ShieldCheck,
  UserPlus,
  RefreshCw,
} from 'lucide-react';
import { CitizenRequestData, WorkerData } from '@/lib/data-service';

export default function RequestsClient({
  initialRequests,
  workers,
}: {
  initialRequests: CitizenRequestData[];
  workers: WorkerData[];
}) {
  const [requests, setRequests] = useState<CitizenRequestData[]>(initialRequests);
  const [workersList, setWorkersList] = useState<WorkerData[]>(workers);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedRequest, setSelectedRequest] = useState<CitizenRequestData | null>(null);
  const [selectedWorkerId, setSelectedWorkerId] = useState<string>('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const approvedWorkers = workersList.filter((w) => w.status === 'APPROVED' || w.status === 'ACTIVE');

  const fetchLiveRequests = async (manual = false) => {
    try {
      if (manual) setIsRefreshing(true);
      const res = await fetch('/api/admin/requests', { cache: 'no-store' });
      const data = await res.json();
      if (data.success && Array.isArray(data.requests)) {
        setRequests(data.requests);
      }
      if (data.success && Array.isArray(data.workers)) {
        setWorkersList(data.workers);
      }
    } catch (err) {
      console.error('Failed to sync live requests:', err);
    } finally {
      if (manual) {
        setTimeout(() => setIsRefreshing(false), 400);
      }
    }
  };

  useEffect(() => {
    // Immediate fetch to avoid stale build-time cached data
    fetchLiveRequests();

    // Auto-poll every 8 seconds so requests booked on the user-app appear in real-time
    const interval = setInterval(() => {
      fetchLiveRequests();
    }, 8000);

    return () => clearInterval(interval);
  }, []);

  const handleUpdateStatus = async (
    requestId: string,
    newStatus: string,
    workerId?: string
  ) => {
    setIsUpdating(true);
    setActionSuccess(null);
    try {
      const res = await fetch(`/api/admin/appointments/${requestId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus, workerId }),
      });
      const data = await res.json();
      if (data.success) {
        setRequests((prev) =>
          prev.map((r) => {
            if (r.id === requestId) {
              const assignedWorker = workers.find((w) => w.id === workerId);
              return {
                ...r,
                status: newStatus as CitizenRequestData['status'],
                workerId: workerId || r.workerId,
                workerName: assignedWorker ? assignedWorker.fullName : r.workerName,
                workerOfficialId: assignedWorker ? assignedWorker.workerId : r.workerOfficialId,
                workerPhone: assignedWorker ? assignedWorker.phone : r.workerPhone,
              };
            }
            return r;
          })
        );
        setActionSuccess(`Request updated to ${newStatus} successfully.`);
        setSelectedRequest(null);
      } else {
        alert(data.error || 'Failed to update request status.');
      }
    } catch (e: any) {
      alert('Error updating status: ' + e.message);
    } finally {
      setIsUpdating(false);
    }
  };

  const filteredRequests = requests.filter((r) => {
    const matchesSearch =
      r.patientName.toLowerCase().includes(search.toLowerCase()) ||
      r.citizenName.toLowerCase().includes(search.toLowerCase()) ||
      r.citizenPhone.includes(search) ||
      r.village.toLowerCase().includes(search.toLowerCase()) ||
      r.serviceArea.toLowerCase().includes(search.toLowerCase());

    if (!matchesSearch) return false;
    if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
    return true;
  });

  const totalCount = requests.length;
  const pendingCount = requests.filter((r) => r.status === 'REQUESTED').length;
  const assignedCount = requests.filter((r) => r.status === 'ASSIGNED' || r.status === 'WORKER_CONFIRMED').length;
  const completedCount = requests.filter((r) => r.status === 'COMPLETED').length;
  const cancelledCount = requests.filter((r) => r.status === 'CANCELLED').length;

  return (
    <div>
      {/* KPI Stats Strip */}
      <div className="stats-grid" style={{ marginBottom: '28px' }}>
        <div className="stat-card">
          <div>
            <div className="stat-info-title">Total Visit Requests</div>
            <div className="stat-info-value">{totalCount}</div>
            <div className="stat-info-sub">All household bookings</div>
          </div>
          <div className="stat-icon-wrapper" style={{ background: '#EFF6FF', color: '#2563EB' }}>
            <CalendarCheck2 size={24} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-info-title">Pending Allocation</div>
            <div className="stat-info-value" style={{ color: pendingCount > 0 ? '#F59E0B' : '#64748B' }}>
              {pendingCount}
            </div>
            <div className="stat-info-sub" style={{ color: '#D97706', fontWeight: 600 }}>
              Needs ASHA worker assigned
            </div>
          </div>
          <div className="stat-icon-wrapper" style={{ background: '#FEF3C7', color: '#D97706' }}>
            <Clock size={24} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-info-title">Assigned / In Progress</div>
            <div className="stat-info-value" style={{ color: '#0F766E' }}>
              {assignedCount}
            </div>
            <div className="stat-info-sub" style={{ color: '#0F766E', fontWeight: 600 }}>
              Scheduled for doorstep visit
            </div>
          </div>
          <div className="stat-icon-wrapper" style={{ background: '#E6F7F5', color: '#0F766E' }}>
            <Stethoscope size={24} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-info-title">Completed Checkups</div>
            <div className="stat-info-value" style={{ color: '#10B981' }}>
              {completedCount}
            </div>
            <div className="stat-info-sub">GPS verified visits</div>
          </div>
          <div className="stat-icon-wrapper" style={{ background: '#D1FAE5', color: '#059669' }}>
            <CheckCircle2 size={24} />
          </div>
        </div>
      </div>

      {/* Success Notification Alert */}
      {actionSuccess && (
        <div
          style={{
            background: '#ECFDF5',
            border: '1px solid #A7F3D0',
            borderRadius: 'var(--radius-md)',
            padding: '12px 18px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '13px',
            color: '#065F46',
            fontWeight: 600,
          }}
        >
          <span>✓ {actionSuccess}</span>
          <button
            onClick={() => setActionSuccess(null)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#065F46' }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Control Bar: Search & Status Filters */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px',
          marginBottom: '20px',
        }}
      >
        <div style={{ position: 'relative', width: '100%', maxWidth: '340px' }}>
          <Search
            size={16}
            color="#94A3B8"
            style={{ position: 'absolute', left: '12px', top: '12px' }}
          />
          <input
            type="text"
            placeholder="Search by patient, citizen, locality..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: '100%',
              padding: '10px 14px 10px 36px',
              border: '1px solid var(--border-light)',
              borderRadius: 'var(--radius-md)',
              fontSize: '13px',
              outline: 'none',
              background: '#FFFFFF',
            }}
          />
        </div>

        {/* Status Filter Tabs & Live Sync */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          {[
            { id: 'ALL', label: `All (${totalCount})` },
            { id: 'REQUESTED', label: `Pending (${pendingCount})` },
            { id: 'ASSIGNED', label: `Assigned (${assignedCount})` },
            { id: 'COMPLETED', label: `Completed (${completedCount})` },
            { id: 'CANCELLED', label: `Cancelled (${cancelledCount})` },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setStatusFilter(t.id)}
              style={{
                padding: '7px 14px',
                borderRadius: 'var(--radius-pill)',
                fontSize: '12.5px',
                fontWeight: 600,
                border: statusFilter === t.id ? '1px solid var(--primary)' : '1px solid var(--border-light)',
                background: statusFilter === t.id ? 'var(--primary)' : '#FFFFFF',
                color: statusFilter === t.id ? '#FFFFFF' : 'var(--text-body)',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              {t.label}
            </button>
          ))}

          <button
            onClick={() => fetchLiveRequests(true)}
            disabled={isRefreshing}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 13px',
              borderRadius: 'var(--radius-pill)',
              fontSize: '12px',
              fontWeight: 600,
              border: '1px solid #0F766E',
              background: isRefreshing ? '#F0FDFA' : '#FFFFFF',
              color: '#0F766E',
              cursor: isRefreshing ? 'wait' : 'pointer',
              transition: 'all 0.15s ease',
            }}
            title="Refresh requests queue directly from live database"
          >
            <RefreshCw
              size={13}
              style={{
                transform: isRefreshing ? 'rotate(180deg)' : 'none',
                transition: 'transform 0.4s ease',
              }}
            />
            <span>{isRefreshing ? 'Syncing...' : 'Sync Live'}</span>
          </button>
        </div>
      </div>

      {/* Requests Table */}
      <div className="table-container">
        <table className="custom-table">
          <thead>
            <tr>
              <th>Patient / Household</th>
              <th>Locality & Address</th>
              <th>Services Requested</th>
              <th>Schedule Window</th>
              <th>Priority</th>
              <th>Assigned ASHA Worker</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredRequests.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: '48px 20px', color: 'var(--text-muted)' }}>
                  <CalendarCheck2 size={32} color="#94A3B8" style={{ margin: '0 auto 10px auto', display: 'block' }} />
                  <div style={{ fontWeight: '700', color: 'var(--text-heading)', fontSize: '14px' }}>
                    No Doorstep Requests Found
                  </div>
                  <div style={{ fontSize: '12px', marginTop: '4px' }}>
                    Doorstep healthcare bookings submitted by citizens through the user app will appear here.
                  </div>
                </td>
              </tr>
            ) : (
              filteredRequests.map((req) => (
                <tr key={req.id}>
                  {/* Patient & Household */}
                  <td>
                    <div style={{ fontWeight: '800', color: 'var(--text-heading)', fontSize: '13.5px' }}>
                      {req.patientName}
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                      {req.patientAge} yrs · {req.patientGender} ({req.patientRelationship})
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--primary)', marginTop: '2px', fontWeight: 600 }}>
                      Head: {req.citizenName} · {req.citizenPhone}
                    </div>
                  </td>

                  {/* Address & Locality */}
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <MapPin size={12} color="var(--primary)" />
                      <span style={{ fontWeight: '700', fontSize: '12.5px' }}>{req.serviceArea}</span>
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                      {req.village}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-faint)' }}>{req.householdAddress}</div>
                  </td>

                  {/* Services Requested */}
                  <td>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                      {req.requestedServices.map((srv) => (
                        <span
                          key={srv}
                          style={{
                            background: '#F1F5F9',
                            padding: '3px 8px',
                            borderRadius: '4px',
                            fontSize: '11px',
                            fontWeight: 600,
                            color: 'var(--text-body)',
                          }}
                        >
                          {srv}
                        </span>
                      ))}
                    </div>
                    {req.patientPregnant && (
                      <span
                        className="badge badge-info"
                        style={{ background: '#FCE7F3', color: '#BE185D', marginTop: '4px' }}
                      >
                        <Baby size={10} /> Expecting Mother
                      </span>
                    )}
                  </td>

                  {/* Schedule */}
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', fontWeight: 600 }}>
                      <Calendar size={12} color="var(--text-muted)" />
                      {req.preferredDate}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                      <Clock size={11} />
                      {req.preferredTime}
                    </div>
                  </td>

                  {/* Priority */}
                  <td>
                    {req.priority === 'CRITICAL' ? (
                      <span className="badge badge-danger">
                        <AlertTriangle size={11} /> Critical
                      </span>
                    ) : req.priority === 'HIGH' || req.patientHighRisk ? (
                      <span className="badge badge-warning" style={{ background: '#FEF3C7', color: '#B45309' }}>
                        <AlertTriangle size={11} /> High Risk
                      </span>
                    ) : (
                      <span className="badge badge-success">Normal</span>
                    )}
                  </td>

                  {/* Assigned Worker */}
                  <td>
                    {req.workerName ? (
                      <div>
                        <div style={{ fontWeight: '700', color: 'var(--text-heading)', fontSize: '12.5px' }}>
                          {req.workerName}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--primary)', fontFamily: 'var(--font-mono)' }}>
                          {req.workerOfficialId}
                        </div>
                        {req.workerPhone && (
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{req.workerPhone}</div>
                        )}
                      </div>
                    ) : (
                      <span style={{ fontSize: '12px', color: '#F59E0B', fontWeight: 600 }}>
                        Unassigned
                      </span>
                    )}
                  </td>

                  {/* Status */}
                  <td>
                    {req.status === 'COMPLETED' ? (
                      <span className="badge badge-success" style={{ gap: '4px', display: 'inline-flex', alignItems: 'center' }}>
                        <CheckCircle2 size={12} /> Completed
                      </span>
                    ) : req.status === 'WORKER_CONFIRMED' ? (
                      <span
                        className="badge badge-success"
                        style={{
                          background: 'rgba(16, 185, 129, 0.15)',
                          color: '#10B981',
                          border: '1px solid rgba(16, 185, 129, 0.35)',
                          gap: '4px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          fontWeight: 700,
                        }}
                      >
                        <CheckCircle2 size={12} /> Worker Confirmed
                      </span>
                    ) : req.status === 'ASSIGNED' ? (
                      <span className="badge badge-info" style={{ gap: '4px', display: 'inline-flex', alignItems: 'center' }}>
                        <Clock size={12} /> Assigned (Pending Worker)
                      </span>
                    ) : req.status === 'CANCELLED' ? (
                      <span className="badge badge-danger" style={{ background: '#FEE2E2', color: '#B91C1C' }}>
                        Cancelled
                      </span>
                    ) : (
                      <span className="badge badge-warning" style={{ background: '#FEF3C7', color: '#B45309' }}>
                        Pending Allocation
                      </span>
                    )}
                  </td>

                  {/* Action Buttons */}
                  <td>
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      {req.status === 'COMPLETED' ? (
                        <Link
                          href="/visits"
                          className="btn btn-secondary"
                          style={{
                            padding: '5px 10px',
                            fontSize: '11.5px',
                            color: '#38BDF8',
                            textDecoration: 'none',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          <ShieldCheck size={12} /> Audit Proofs ➔
                        </Link>
                      ) : (
                        <button
                          className="btn btn-secondary"
                          style={{ padding: '5px 10px', fontSize: '11.5px' }}
                          onClick={() => {
                            setSelectedRequest(req);
                            setSelectedWorkerId(req.workerId || '');
                          }}
                        >
                          <UserPlus size={12} />
                          {req.workerId ? 'Reassign' : 'Allocate'}
                        </button>
                      )}

                      {req.status !== 'CANCELLED' && req.status !== 'COMPLETED' && (
                        <button
                          className="btn btn-secondary"
                          style={{ padding: '5px 8px', fontSize: '11.5px', color: '#DC2626' }}
                          title="Cancel Request"
                          onClick={() => {
                            if (confirm('Are you sure you want to cancel this doorstep visit request?')) {
                              handleUpdateStatus(req.id, 'CANCELLED');
                            }
                          }}
                        >
                          <XCircle size={13} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Worker Allocation Modal */}
      {selectedRequest && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '20px',
          }}
        >
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: 'var(--radius-lg)',
              maxWidth: '480px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              padding: '24px',
              boxShadow: 'var(--shadow-lg)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h3 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-heading)' }}>
                  Allocate ASHA Worker
                </h3>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                  Assign field health worker for doorstep checkup
                </p>
              </div>
              <button
                onClick={() => setSelectedRequest(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '18px', color: '#94A3B8' }}
              >
                ✕
              </button>
            </div>

            {/* Request Summary */}
            <div
              style={{
                background: '#F8FAFC',
                borderRadius: 'var(--radius-md)',
                padding: '12px 16px',
                marginBottom: '18px',
                border: '1px solid var(--border-light)',
              }}
            >
              <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-heading)' }}>
                {selectedRequest.patientName} ({selectedRequest.patientRelationship})
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                📍 {selectedRequest.householdAddress}, {selectedRequest.village} ({selectedRequest.serviceArea})
              </div>
              <div style={{ fontSize: '12px', color: 'var(--primary)', marginTop: '4px', fontWeight: 600 }}>
                📅 {selectedRequest.preferredDate} · {selectedRequest.preferredTime}
              </div>
            </div>

            {/* Worker Selection Dropdown */}
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                Select Approved Health Worker:
              </label>
              <select
                value={selectedWorkerId}
                onChange={(e) => setSelectedWorkerId(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-light)',
                  fontSize: '13px',
                  outline: 'none',
                  background: '#FFFFFF',
                }}
              >
                <option value="">-- Choose ASHA / ANM Worker --</option>
                {approvedWorkers.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.fullName} ({w.workerId}) · {w.serviceArea} · {w.phone}
                  </option>
                ))}
              </select>
            </div>

            {/* Modal Actions */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                className="btn btn-secondary"
                onClick={() => setSelectedRequest(null)}
                disabled={isUpdating}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                disabled={!selectedWorkerId || isUpdating}
                onClick={() => handleUpdateStatus(selectedRequest.id, 'ASSIGNED', selectedWorkerId)}
              >
                {isUpdating ? 'Assigning...' : 'Confirm Allocation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
