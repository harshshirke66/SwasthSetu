'use client';

import React, { useState } from 'react';
import { WorkerData } from '@/lib/data-service';
import {
  CheckCircle2,
  XCircle,
  UserCheck,
  Shield,
  Phone,
  MapPin,
  Briefcase,
  Calendar,
  Trash2,
  RotateCcw,
  Mail,
  AlertCircle,
  Send,
} from 'lucide-react';

function WorkerAvatar({
  photo,
  name,
  size = 48,
}: {
  photo?: string | null;
  name: string;
  size?: number;
}) {
  const [imgError, setImgError] = useState(false);
  const isValidPhoto = Boolean(photo && !photo.startsWith('file://') && !imgError);

  if (isValidPhoto) {
    return (
      <img
        src={photo!}
        alt={name}
        onError={() => setImgError(true)}
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          objectFit: 'cover',
          border: '2px solid #E2E8F0',
          boxShadow: '0 2px 4px rgba(0,0,0,0.06)',
          flexShrink: 0,
        }}
      />
    );
  }

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: '#E6F7F5',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#0F766E',
        fontWeight: 800,
        fontSize: Math.round(size * 0.38),
        border: '1.5px solid #CCFBF1',
        boxShadow: '0 2px 4px rgba(0,0,0,0.04)',
        flexShrink: 0,
      }}
    >
      {name ? name.charAt(0).toUpperCase() : 'W'}
    </div>
  );
}

export default function WorkersManager({ initialWorkers }: { initialWorkers: WorkerData[] }) {
  const [workers, setWorkers] = useState<WorkerData[]>(initialWorkers);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [testLoading, setTestLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'pending' | 'active' | 'rejected'>('pending');
  const [notice, setNotice] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  const pendingWorkers = workers.filter((w) => w.status === 'PENDING');
  const activeWorkers = workers.filter((w) => w.status === 'APPROVED' || w.status === 'ACTIVE');
  const rejectedWorkers = workers.filter((w) => w.status === 'REJECTED');

  const handleStatusChange = async (
    workerId: string,
    action: 'APPROVE' | 'REJECT' | 'DELETE'
  ) => {
    if (action === 'DELETE' && typeof window !== 'undefined' && !window.confirm('Are you sure you want to permanently delete this worker record?')) {
      return;
    }
    setActionLoading(workerId);
    try {
      const res = await fetch(`/api/admin/workers/${workerId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.success) {
        if (action === 'DELETE') {
          setWorkers((prev) => prev.filter((w) => w.id !== workerId));
          setNotice({ type: 'info', text: 'Worker record deleted successfully.' });
        } else if (action === 'APPROVE') {
          setWorkers((prev) =>
            prev.map((w) =>
              w.id === workerId
                ? {
                    ...w,
                    status: 'APPROVED',
                    workerId: data.worker?.workerId || w.workerId,
                  }
                : w
            )
          );

          if (data.emailSent) {
            setNotice({
              type: 'success',
              text: `🎉 Worker ${data.worker?.fullName || ''} approved! Official Worker ID: ${data.worker?.workerId}. Login credentials email dispatched to ${data.worker?.email}.`,
            });
          } else {
            setNotice({
              type: 'error',
              text: `⚠️ Worker ${data.worker?.fullName || ''} approved (ID: ${data.worker?.workerId}), but email notice: ${data.emailError || 'Failed to dispatch email. Check SMTP credentials.'}`,
            });
          }
        } else {
          setWorkers((prev) =>
            prev.map((w) =>
              w.id === workerId
                ? {
                    ...w,
                    status: 'REJECTED',
                  }
                : w
            )
          );
          setNotice({ type: 'info', text: 'Worker application rejected.' });
        }
      } else {
        setNotice({
          type: 'error',
          text: data.error || 'Failed to update worker status.',
        });
      }
    } catch (err: any) {
      console.error(err);
      setNotice({ type: 'error', text: err.message || 'Error updating worker status.' });
    } finally {
      setActionLoading(null);
    }
  };

  const handleResendCredentials = async (worker: WorkerData) => {
    setActionLoading(`resend-${worker.id}`);
    try {
      const res = await fetch(`/api/admin/workers/${worker.id}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'RESEND_EMAIL' }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        setNotice({
          type: 'success',
          text: `📧 Credentials email successfully re-sent to ${worker.email} for ${worker.fullName} (${worker.workerId})!`,
        });
      } else {
        setNotice({
          type: 'error',
          text: `Failed to dispatch email to ${worker.email}: ${data.error || 'Check SMTP configuration'}`,
        });
      }
    } catch (err: any) {
      setNotice({ type: 'error', text: `Email error: ${err.message}` });
    } finally {
      setActionLoading(null);
    }
  };

  const handleTestSmtp = async () => {
    setTestLoading(true);
    try {
      const res = await fetch('/api/admin/workers/test-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        setNotice({
          type: 'success',
          text: `✅ Gmail SMTP is connected and working! A test verification email was delivered to ${data.targetEmail}.`,
        });
      } else {
        setNotice({
          type: 'error',
          text: `❌ SMTP Check Failed: ${data.error || 'Could not connect to Gmail SMTP.'}`,
        });
      }
    } catch (err: any) {
      setNotice({ type: 'error', text: `SMTP connection error: ${err.message}` });
    } finally {
      setTestLoading(false);
    }
  };

  return (
    <div>
      {/* Dynamic Status / Email Delivery Notice Banner */}
      {notice && (
        <div
          style={{
            padding: '12px 18px',
            borderRadius: '10px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: notice.type === 'success' ? '#F0FDF4' : notice.type === 'error' ? '#FEF2F2' : '#EFF6FF',
            border: `1px solid ${notice.type === 'success' ? '#BBF7D0' : notice.type === 'error' ? '#FECACA' : '#BFDBFE'}`,
            color: notice.type === 'success' ? '#166534' : notice.type === 'error' ? '#991B1B' : '#1E40AF',
            fontSize: '13.5px',
            fontWeight: 500,
            boxShadow: '0 2px 6px rgba(0,0,0,0.04)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {notice.type === 'success' ? (
              <CheckCircle2 size={18} color="#16A34A" />
            ) : (
              <AlertCircle size={18} color="#DC2626" />
            )}
            <span>{notice.text}</span>
          </div>
          <button
            onClick={() => setNotice(null)}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'inherit',
              fontWeight: 800,
              fontSize: '15px',
              padding: '0 4px',
            }}
            title="Dismiss notice"
          >
            ×
          </button>
        </div>
      )}

      {/* Tabs & Diagnostic Actions */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '24px', flexWrap: 'wrap', alignItems: 'center' }}>
        <button
          onClick={() => setActiveTab('pending')}
          className={`btn ${activeTab === 'pending' ? 'btn-primary' : 'btn-secondary'}`}
        >
          <span>Pending Approvals</span>
          <span
            style={{
              padding: '2px 8px',
              borderRadius: '999px',
              fontSize: '11px',
              background: activeTab === 'pending' ? 'rgba(255,255,255,0.2)' : '#E2E8F0',
            }}
          >
            {pendingWorkers.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('active')}
          className={`btn ${activeTab === 'active' ? 'btn-primary' : 'btn-secondary'}`}
        >
          <span>Active Field Roster</span>
          <span
            style={{
              padding: '2px 8px',
              borderRadius: '999px',
              fontSize: '11px',
              background: activeTab === 'active' ? 'rgba(255,255,255,0.2)' : '#E2E8F0',
            }}
          >
            {activeWorkers.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('rejected')}
          className={`btn ${activeTab === 'rejected' ? 'btn-primary' : 'btn-secondary'}`}
        >
          <span>Rejected / Inactive</span>
          <span
            style={{
              padding: '2px 8px',
              borderRadius: '999px',
              fontSize: '11px',
              background: activeTab === 'rejected' ? 'rgba(255,255,255,0.2)' : '#E2E8F0',
            }}
          >
            {rejectedWorkers.length}
          </span>
        </button>

        {/* Diagnostic Test Email Button */}
        <button
          onClick={handleTestSmtp}
          disabled={testLoading}
          className="btn btn-secondary"
          style={{
            marginLeft: 'auto',
            fontSize: '12px',
            padding: '7px 14px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: '#FFFFFF',
            border: '1px solid #CBD5E1',
            color: '#0F766E',
            fontWeight: 600,
          }}
          title="Verify Gmail SMTP connection and send a test credentials email"
        >
          <Send size={13} color="#0F766E" />
          {testLoading ? 'Testing SMTP...' : 'Test Email Dispatch'}
        </button>
      </div>

      {activeTab === 'pending' && (
        <div>
          {pendingWorkers.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '48px 20px' }}>
              <div
                style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '50%',
                  background: '#ECFDF5',
                  color: '#059669',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 16px auto',
                }}
              >
                <CheckCircle2 size={32} />
              </div>
              <h3 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-heading)' }}>
                All Worker Applications Reviewed
              </h3>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '6px' }}>
                There are currently no healthcare worker onboarding requests waiting for verification.
              </p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
              {pendingWorkers.map((worker) => (
                <div key={worker.id} className="card" style={{ borderTop: '4px solid #F59E0B' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
                      <WorkerAvatar photo={worker.profilePhoto} name={worker.fullName} size={48} />
                      <div>
                        <span className="badge badge-warning">Pending Admin Review</span>
                        <h3 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-heading)', marginTop: '4px' }}>
                          {worker.fullName}
                        </h3>
                        <div style={{ fontSize: '12px', color: 'var(--primary)', fontWeight: '700', fontFamily: 'var(--font-mono)' }}>
                          {worker.workerId.startsWith('APP-') ? `Application Ref: ${worker.workerId}` : `Assigned ID: ${worker.workerId}`}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12.5px', color: 'var(--text-body)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Briefcase size={15} color="#64748B" />
                      <span>
                        {worker.designation} {worker.experienceYears > 0 ? `(${worker.experienceYears} yrs experience)` : '(Fresher / Newly Registered)'}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <MapPin size={15} color="#64748B" />
                      <span>Target Ward: <strong>{worker.serviceArea}</strong></span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Phone size={15} color="#64748B" />
                      <span>+91 {worker.phone} · {worker.email}</span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Calendar size={15} color="#64748B" />
                      <span>Applied on {new Date(worker.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                    </div>
                  </div>

                  <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid var(--border-light)', display: 'flex', gap: '10px' }}>
                    <button
                      onClick={() => handleStatusChange(worker.id, 'APPROVE')}
                      disabled={actionLoading === worker.id}
                      className="btn btn-success"
                      style={{ flex: 1 }}
                    >
                      <UserCheck size={16} />
                      {actionLoading === worker.id ? 'Approving & Sending Email...' : 'Approve & Assign ID'}
                    </button>

                    <button
                      onClick={() => handleStatusChange(worker.id, 'REJECT')}
                      disabled={actionLoading === worker.id}
                      className="btn btn-danger"
                      style={{ padding: '10px 14px' }}
                      title="Reject Application"
                    >
                      <XCircle size={16} />
                      Reject
                    </button>

                    <button
                      onClick={() => handleStatusChange(worker.id, 'DELETE')}
                      disabled={actionLoading === worker.id}
                      className="btn btn-secondary"
                      style={{ padding: '10px 12px', color: '#EF4444' }}
                      title="Delete Record"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'active' && (
        activeWorkers.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '48px 20px' }}>
            <Briefcase size={36} color="#94A3B8" style={{ margin: '0 auto 12px auto' }} />
            <h3 style={{ fontSize: '16.5px', fontWeight: '800', color: 'var(--text-heading)' }}>
              No Active Health Workers
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '4px' }}>
              When you approve worker applications from the pending queue, they will appear in this active roster.
            </p>
          </div>
        ) : (
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Worker Details</th>
                  <th>Worker ID</th>
                  <th>Service Ward</th>
                  <th>Experience & Role</th>
                  <th>Active Workload</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {activeWorkers.map((worker) => (
                  <tr key={worker.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <WorkerAvatar photo={worker.profilePhoto} name={worker.fullName} size={36} />
                        <div>
                          <div style={{ fontWeight: '700', color: 'var(--text-heading)' }}>{worker.fullName}</div>
                          <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>+91 {worker.phone}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span style={{ fontFamily: 'var(--font-mono)', fontWeight: '700', color: 'var(--primary)', background: '#EDF9F7', padding: '4px 8px', borderRadius: '6px' }}>
                        {worker.workerId}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontWeight: '600' }}>{worker.serviceArea}</div>
                    </td>
                    <td>
                      <div>{worker.designation}</div>
                      <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                        {worker.experienceYears > 0 ? `${worker.experienceYears} Years Exp.` : 'Fresher / Newly Registered'}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: '700' }}>{worker.activeCasesCount ?? 0} active cases</div>
                      <div style={{ fontSize: '11.5px', color: '#059669' }}>{worker.completedVisitsCount ?? 0} visits completed</div>
                    </td>
                    <td>
                      <span className="badge badge-success">
                        <Shield size={11} /> Active
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', alignItems: 'center' }}>
                        <button
                          onClick={() => handleResendCredentials(worker)}
                          disabled={actionLoading === `resend-${worker.id}`}
                          className="btn btn-secondary"
                          style={{
                            padding: '6px 12px',
                            fontSize: '11.5px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            color: '#0F766E',
                            borderColor: '#99F6E4',
                            background: '#F0FDFA',
                            fontWeight: 600,
                          }}
                          title="Resend official credentials email to this worker"
                        >
                          <Mail size={13} />
                          {actionLoading === `resend-${worker.id}` ? 'Sending...' : 'Resend Email'}
                        </button>

                        <button
                          onClick={() => handleStatusChange(worker.id, 'DELETE')}
                          disabled={actionLoading === worker.id}
                          className="btn btn-secondary"
                          style={{ padding: '6px 10px', color: '#EF4444', fontSize: '12px' }}
                          title="Delete Worker"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {activeTab === 'rejected' && (
        rejectedWorkers.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '48px 20px' }}>
            <CheckCircle2 size={36} color="#94A3B8" style={{ margin: '0 auto 12px auto' }} />
            <h3 style={{ fontSize: '16.5px', fontWeight: '800', color: 'var(--text-heading)' }}>
              No Rejected Applications
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '4px' }}>
              Applications that are rejected or archived will be listed here.
            </p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
            {rejectedWorkers.map((worker) => (
              <div key={worker.id} className="card" style={{ borderTop: '4px solid #EF4444', opacity: 0.9 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
                    <WorkerAvatar photo={worker.profilePhoto} name={worker.fullName} size={48} />
                    <div>
                      <span className="badge badge-danger">Rejected</span>
                      <h3 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-heading)', marginTop: '4px' }}>
                        {worker.fullName}
                      </h3>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: '600', fontFamily: 'var(--font-mono)' }}>
                        Ref: {worker.workerId}
                      </div>
                    </div>
                  </div>
                </div>

                <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12.5px', color: 'var(--text-body)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Briefcase size={15} color="#64748B" />
                    <span>{worker.designation}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <MapPin size={15} color="#64748B" />
                    <span>Area: <strong>{worker.serviceArea}</strong></span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Phone size={15} color="#64748B" />
                    <span>+91 {worker.phone} · {worker.email}</span>
                  </div>
                </div>

                <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid var(--border-light)', display: 'flex', gap: '10px' }}>
                  <button
                    onClick={() => handleStatusChange(worker.id, 'APPROVE')}
                    disabled={actionLoading === worker.id}
                    className="btn btn-secondary"
                    style={{ flex: 1 }}
                  >
                    <RotateCcw size={15} />
                    Reconsider & Approve
                  </button>

                  <button
                    onClick={() => handleStatusChange(worker.id, 'DELETE')}
                    disabled={actionLoading === worker.id}
                    className="btn btn-danger"
                    style={{ padding: '10px 14px' }}
                    title="Permanently Delete"
                  >
                    <Trash2 size={16} />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
}
