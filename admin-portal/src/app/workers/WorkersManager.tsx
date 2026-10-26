'use client';

import React, { useEffect, useState } from 'react';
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
  Clock3,
  BadgeCheck,
  X,
  Loader2,
  IdCard,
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
      // eslint-disable-next-line @next/next/no-img-element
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
        background: 'linear-gradient(145deg, #CCFBF1 0%, #99F6E4 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#0F766E',
        fontWeight: 800,
        fontSize: Math.round(size * 0.38),
        border: '1.5px solid #5EEAD4',
        boxShadow: '0 2px 8px rgba(15,118,110,0.12)',
        flexShrink: 0,
      }}
    >
      {name ? name.charAt(0).toUpperCase() : 'W'}
    </div>
  );
}

type ConfirmState = {
  worker: WorkerData;
  action: 'APPROVE' | 'REJECT' | 'DELETE';
} | null;

export default function WorkersManager({ initialWorkers }: { initialWorkers: WorkerData[] }) {
  const [workers, setWorkers] = useState<WorkerData[]>(initialWorkers);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [testLoading, setTestLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'pending' | 'active' | 'rejected'>('pending');
  const [notice, setNotice] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState>(null);

  const pendingWorkers = workers.filter((w) => w.status === 'PENDING');
  const activeWorkers = workers.filter((w) => w.status === 'APPROVED' || w.status === 'ACTIVE');
  const rejectedWorkers = workers.filter((w) => w.status === 'REJECTED');

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 7000);
    return () => clearTimeout(t);
  }, [notice]);

  const handleStatusChange = async (
    workerId: string,
    action: 'APPROVE' | 'REJECT' | 'DELETE'
  ) => {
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
              text: `Worker approved. ID ${data.worker?.workerId} — credentials emailed to ${data.worker?.email}.`,
            });
          } else {
            setNotice({
              type: 'error',
              text: `Worker approved (ID: ${data.worker?.workerId}), but email failed: ${data.emailError || 'Check SMTP credentials.'}`,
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
          setNotice({ type: 'info', text: 'Application declined. Worker moved to Rejected.' });
        }
        setConfirm(null);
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
          text: `Credentials re-sent to ${worker.email} (${worker.workerId}).`,
        });
      } else {
        setNotice({
          type: 'error',
          text: `Failed to email ${worker.email}: ${data.error || 'Check SMTP configuration'}`,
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
          text: `Gmail SMTP connected. Test email delivered to ${data.targetEmail}.`,
        });
      } else {
        setNotice({
          type: 'error',
          text: `SMTP check failed: ${data.error || 'Could not connect to Gmail SMTP.'}`,
        });
      }
    } catch (err: any) {
      setNotice({ type: 'error', text: `SMTP connection error: ${err.message}` });
    } finally {
      setTestLoading(false);
    }
  };

  const confirmCopy = confirm
    ? confirm.action === 'APPROVE'
      ? {
          title: 'Approve this worker?',
          body: `Issue an official Worker ID and email login credentials to ${confirm.worker.fullName}. They will appear in the Active Field Roster.`,
          confirmLabel: 'Approve & Send Credentials',
          tone: 'approve' as const,
        }
      : confirm.action === 'REJECT'
        ? {
            title: 'Decline this application?',
            body: `${confirm.worker.fullName} will be moved to Rejected. You can reconsider and approve them later if needed.`,
            confirmLabel: 'Decline Application',
            tone: 'decline' as const,
          }
        : {
            title: 'Delete worker record?',
            body: `Permanently remove ${confirm.worker.fullName} (${confirm.worker.workerId}). This cannot be undone.`,
            confirmLabel: 'Delete Permanently',
            tone: 'delete' as const,
          }
    : null;

  return (
    <div>
      {notice && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: 12,
            marginBottom: 20,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            background:
              notice.type === 'success' ? '#F0FDF4' : notice.type === 'error' ? '#FEF2F2' : '#EFF6FF',
            border: `1px solid ${
              notice.type === 'success' ? '#BBF7D0' : notice.type === 'error' ? '#FECACA' : '#BFDBFE'
            }`,
            color:
              notice.type === 'success' ? '#166534' : notice.type === 'error' ? '#991B1B' : '#1E40AF',
            fontSize: 13.5,
            fontWeight: 500,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {notice.type === 'success' ? (
              <CheckCircle2 size={18} color="#16A34A" />
            ) : (
              <AlertCircle size={18} color={notice.type === 'error' ? '#DC2626' : '#2563EB'} />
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
              display: 'flex',
              padding: 4,
            }}
            aria-label="Dismiss"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Segmented tabs */}
      <div
        style={{
          display: 'flex',
          gap: 8,
          marginBottom: 24,
          flexWrap: 'wrap',
          alignItems: 'center',
        }}
      >
        {(
          [
            { key: 'pending' as const, label: 'Pending Review', count: pendingWorkers.length },
            { key: 'active' as const, label: 'Active Roster', count: activeWorkers.length },
            { key: 'rejected' as const, label: 'Declined', count: rejectedWorkers.length },
          ]
        ).map((tab) => {
          const selected = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '10px 16px',
                borderRadius: 999,
                border: selected ? '1px solid #0F766E' : '1px solid #E2E8F0',
                background: selected ? '#0F766E' : '#FFFFFF',
                color: selected ? '#FFFFFF' : '#334155',
                fontWeight: 700,
                fontSize: 13,
                cursor: 'pointer',
                boxShadow: selected ? '0 4px 14px rgba(15,118,110,0.25)' : 'none',
                transition: 'all 0.15s ease',
              }}
            >
              {tab.label}
              <span
                style={{
                  minWidth: 22,
                  height: 22,
                  padding: '0 7px',
                  borderRadius: 999,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 11,
                  fontWeight: 800,
                  background: selected ? 'rgba(255,255,255,0.22)' : '#F1F5F9',
                  color: selected ? '#FFFFFF' : '#475569',
                }}
              >
                {tab.count}
              </span>
            </button>
          );
        })}

        <button
          onClick={handleTestSmtp}
          disabled={testLoading}
          style={{
            marginLeft: 'auto',
            fontSize: 12,
            padding: '8px 14px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            background: '#FFFFFF',
            border: '1px solid #CBD5E1',
            color: '#0F766E',
            fontWeight: 600,
            borderRadius: 10,
            cursor: testLoading ? 'wait' : 'pointer',
          }}
          title="Verify Gmail SMTP connection"
        >
          <Send size={13} />
          {testLoading ? 'Testing SMTP…' : 'Test Email'}
        </button>
      </div>

      {/* PENDING — Accept / Decline review queue */}
      {activeTab === 'pending' && (
        <div>
          {pendingWorkers.length === 0 ? (
            <div
              className="card"
              style={{ textAlign: 'center', padding: '56px 24px', border: '1px dashed #CBD5E1' }}
            >
              <div
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: '50%',
                  background: 'linear-gradient(145deg, #ECFDF5, #CCFBF1)',
                  color: '#059669',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 16px',
                }}
              >
                <BadgeCheck size={32} />
              </div>
              <h3 style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-heading)' }}>
                Queue is clear
              </h3>
              <p style={{ fontSize: 13.5, color: 'var(--text-muted)', marginTop: 6, maxWidth: 360, marginInline: 'auto' }}>
                No healthcare worker applications waiting for district verification.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '12px 16px',
                  borderRadius: 12,
                  background: 'linear-gradient(90deg, #FFFBEB 0%, #FEF3C7 100%)',
                  border: '1px solid #FDE68A',
                }}
              >
                <Clock3 size={18} color="#B45309" />
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 800, color: '#92400E' }}>
                    {pendingWorkers.length} application{pendingWorkers.length === 1 ? '' : 's'} awaiting decision
                  </div>
                  <div style={{ fontSize: 12, color: '#A16207', marginTop: 2 }}>
                    Approve to issue Worker ID + email credentials · Decline to archive
                  </div>
                </div>
              </div>

              {pendingWorkers.map((worker) => {
                const busy = actionLoading === worker.id;
                const appRef = worker.workerId.startsWith('APP-')
                  ? worker.workerId
                  : `APP · ${worker.workerId}`;
                const applied = new Date(worker.createdAt).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                });

                return (
                  <article
                    key={worker.id}
                    style={{
                      background: '#FFFFFF',
                      borderRadius: 18,
                      border: '1px solid #E2E8F0',
                      boxShadow: '0 4px 20px -6px rgba(15, 23, 42, 0.08)',
                      overflow: 'hidden',
                      opacity: busy ? 0.72 : 1,
                      transition: 'opacity 0.15s ease',
                    }}
                  >
                    {/* Accent strip */}
                    <div
                      style={{
                        height: 4,
                        background: 'linear-gradient(90deg, #F59E0B 0%, #FBBF24 50%, #0D9488 100%)',
                      }}
                    />

                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'minmax(0, 1fr) auto',
                        gap: 20,
                        padding: '20px 22px 18px',
                        alignItems: 'stretch',
                      }}
                      className="worker-review-row"
                    >
                      {/* Left: identity + meta */}
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
                          <WorkerAvatar photo={worker.profilePhoto} name={worker.fullName} size={64} />
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 5,
                                  padding: '4px 10px',
                                  borderRadius: 999,
                                  background: '#FFFBEB',
                                  border: '1px solid #FDE68A',
                                  color: '#B45309',
                                  fontSize: 11,
                                  fontWeight: 800,
                                  letterSpacing: 0.3,
                                  textTransform: 'uppercase',
                                }}
                              >
                                <Clock3 size={12} />
                                Pending review
                              </span>
                              <span
                                style={{
                                  fontFamily: 'var(--font-mono)',
                                  fontSize: 11.5,
                                  fontWeight: 700,
                                  color: '#0F766E',
                                  background: '#F0FDFA',
                                  border: '1px solid #99F6E4',
                                  padding: '3px 8px',
                                  borderRadius: 6,
                                }}
                              >
                                {appRef}
                              </span>
                            </div>

                            <h3
                              style={{
                                fontSize: 20,
                                fontWeight: 800,
                                color: 'var(--text-heading)',
                                marginTop: 8,
                                letterSpacing: -0.3,
                                lineHeight: 1.25,
                              }}
                            >
                              {worker.fullName}
                            </h3>
                            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4, fontWeight: 600 }}>
                              {worker.designation}
                              {worker.experienceYears > 0
                                ? ` · ${worker.experienceYears} yrs field experience`
                                : ' · Newly registered'}
                            </p>
                          </div>
                        </div>

                        <div
                          style={{
                            marginTop: 18,
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                            gap: 10,
                          }}
                        >
                          {[
                            {
                              icon: <MapPin size={14} color="#0F766E" />,
                              label: 'Target ward',
                              value: worker.serviceArea,
                            },
                            {
                              icon: <Phone size={14} color="#0F766E" />,
                              label: 'Phone',
                              value: `+91 ${worker.phone}`,
                            },
                            {
                              icon: <Mail size={14} color="#0F766E" />,
                              label: 'Email',
                              value: worker.email,
                            },
                            {
                              icon: <Calendar size={14} color="#0F766E" />,
                              label: 'Applied',
                              value: applied,
                            },
                          ].map((item) => (
                            <div
                              key={item.label}
                              style={{
                                background: '#F8FAFC',
                                border: '1px solid #F1F5F9',
                                borderRadius: 12,
                                padding: '10px 12px',
                              }}
                            >
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 6,
                                  fontSize: 10.5,
                                  fontWeight: 800,
                                  color: '#94A3B8',
                                  textTransform: 'uppercase',
                                  letterSpacing: 0.4,
                                  marginBottom: 4,
                                }}
                              >
                                {item.icon}
                                {item.label}
                              </div>
                              <div
                                style={{
                                  fontSize: 13,
                                  fontWeight: 700,
                                  color: '#0F172A',
                                  wordBreak: 'break-word',
                                }}
                              >
                                {item.value}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Right: decision panel */}
                      <div
                        style={{
                          width: 220,
                          flexShrink: 0,
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'center',
                          gap: 10,
                          padding: '4px 0 4px 20px',
                          borderLeft: '1px solid #F1F5F9',
                        }}
                        className="worker-decision-panel"
                      >
                        <div
                          style={{
                            fontSize: 11,
                            fontWeight: 800,
                            color: '#94A3B8',
                            textTransform: 'uppercase',
                            letterSpacing: 0.5,
                            marginBottom: 2,
                          }}
                        >
                          Decision
                        </div>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setConfirm({ worker, action: 'APPROVE' })}
                          style={{
                            width: '100%',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 8,
                            padding: '12px 14px',
                            borderRadius: 12,
                            border: 'none',
                            background: 'linear-gradient(180deg, #14B8A6 0%, #0F766E 100%)',
                            color: '#FFFFFF',
                            fontWeight: 800,
                            fontSize: 13.5,
                            cursor: busy ? 'wait' : 'pointer',
                            boxShadow: '0 6px 16px rgba(15,118,110,0.28)',
                          }}
                        >
                          {busy ? <Loader2 size={16} className="spin" /> : <UserCheck size={17} />}
                          Accept
                        </button>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setConfirm({ worker, action: 'REJECT' })}
                          style={{
                            width: '100%',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 8,
                            padding: '12px 14px',
                            borderRadius: 12,
                            border: '1.5px solid #FECACA',
                            background: '#FEF2F2',
                            color: '#B91C1C',
                            fontWeight: 800,
                            fontSize: 13.5,
                            cursor: busy ? 'wait' : 'pointer',
                          }}
                        >
                          <XCircle size={17} />
                          Decline
                        </button>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setConfirm({ worker, action: 'DELETE' })}
                          style={{
                            width: '100%',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 6,
                            padding: '8px',
                            borderRadius: 10,
                            border: 'none',
                            background: 'transparent',
                            color: '#94A3B8',
                            fontWeight: 600,
                            fontSize: 12,
                            cursor: busy ? 'wait' : 'pointer',
                          }}
                        >
                          <Trash2 size={13} />
                          Remove record
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ACTIVE */}
      {activeTab === 'active' &&
        (activeWorkers.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '48px 20px' }}>
            <Briefcase size={36} color="#94A3B8" style={{ margin: '0 auto 12px auto' }} />
            <h3 style={{ fontSize: 16.5, fontWeight: 800, color: 'var(--text-heading)' }}>
              No Active Health Workers
            </h3>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
              Approved workers from the pending queue will appear here.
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
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <WorkerAvatar photo={worker.profilePhoto} name={worker.fullName} size={36} />
                        <div>
                          <div style={{ fontWeight: 700, color: 'var(--text-heading)' }}>{worker.fullName}</div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>+91 {worker.phone}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontWeight: 700,
                          color: 'var(--primary)',
                          background: '#EDF9F7',
                          padding: '4px 8px',
                          borderRadius: 6,
                        }}
                      >
                        {worker.workerId}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{worker.serviceArea}</div>
                    </td>
                    <td>
                      <div>{worker.designation}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                        {worker.experienceYears > 0
                          ? `${worker.experienceYears} Years Exp.`
                          : 'Fresher / Newly Registered'}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{worker.activeCasesCount ?? 0} active cases</div>
                      <div style={{ fontSize: 11.5, color: '#059669' }}>
                        {worker.completedVisitsCount ?? 0} visits completed
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-success">
                        <Shield size={11} /> Active
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', alignItems: 'center' }}>
                        <button
                          onClick={() => handleResendCredentials(worker)}
                          disabled={actionLoading === `resend-${worker.id}`}
                          className="btn btn-secondary"
                          style={{
                            padding: '6px 12px',
                            fontSize: 11.5,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            color: '#0F766E',
                            borderColor: '#99F6E4',
                            background: '#F0FDFA',
                            fontWeight: 600,
                          }}
                        >
                          <Mail size={13} />
                          {actionLoading === `resend-${worker.id}` ? 'Sending…' : 'Resend Email'}
                        </button>
                        <button
                          onClick={() => setConfirm({ worker, action: 'DELETE' })}
                          disabled={actionLoading === worker.id}
                          className="btn btn-secondary"
                          style={{ padding: '6px 10px', color: '#EF4444', fontSize: 12 }}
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
        ))}

      {/* REJECTED */}
      {activeTab === 'rejected' &&
        (rejectedWorkers.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '48px 20px' }}>
            <CheckCircle2 size={36} color="#94A3B8" style={{ margin: '0 auto 12px auto' }} />
            <h3 style={{ fontSize: 16.5, fontWeight: 800, color: 'var(--text-heading)' }}>
              No Declined Applications
            </h3>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
              Declined applications will be listed here for reconsideration.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {rejectedWorkers.map((worker) => (
              <div
                key={worker.id}
                style={{
                  background: '#FFFFFF',
                  borderRadius: 16,
                  border: '1px solid #FECACA',
                  padding: '18px 20px',
                  display: 'grid',
                  gridTemplateColumns: 'minmax(0,1fr) auto',
                  gap: 16,
                  alignItems: 'center',
                }}
              >
                <div style={{ display: 'flex', gap: 14, alignItems: 'center', minWidth: 0 }}>
                  <WorkerAvatar photo={worker.profilePhoto} name={worker.fullName} size={48} />
                  <div style={{ minWidth: 0 }}>
                    <span className="badge badge-danger">Declined</span>
                    <h3
                      style={{
                        fontSize: 16,
                        fontWeight: 800,
                        color: 'var(--text-heading)',
                        marginTop: 4,
                      }}
                    >
                      {worker.fullName}
                    </h3>
                    <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>
                      {worker.designation} · {worker.serviceArea} · +91 {worker.phone}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                  <button
                    onClick={() => setConfirm({ worker, action: 'APPROVE' })}
                    disabled={actionLoading === worker.id}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '10px 14px',
                      borderRadius: 10,
                      border: '1px solid #99F6E4',
                      background: '#F0FDFA',
                      color: '#0F766E',
                      fontWeight: 700,
                      fontSize: 12.5,
                      cursor: 'pointer',
                    }}
                  >
                    <RotateCcw size={14} />
                    Reconsider
                  </button>
                  <button
                    onClick={() => setConfirm({ worker, action: 'DELETE' })}
                    disabled={actionLoading === worker.id}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '10px 14px',
                      borderRadius: 10,
                      border: '1px solid #FECACA',
                      background: '#FEF2F2',
                      color: '#B91C1C',
                      fontWeight: 700,
                      fontSize: 12.5,
                      cursor: 'pointer',
                    }}
                  >
                    <Trash2 size={14} />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        ))}

      {/* Confirm dialog */}
      {confirm && confirmCopy && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 80,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
            backdropFilter: 'blur(4px)',
          }}
          onClick={() => !actionLoading && setConfirm(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 440,
              background: '#FFFFFF',
              borderRadius: 20,
              boxShadow: '0 24px 48px rgba(0,0,0,0.2)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                padding: '22px 22px 0',
                display: 'flex',
                gap: 14,
                alignItems: 'flex-start',
              }}
            >
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 14,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  background:
                    confirmCopy.tone === 'approve'
                      ? '#ECFDF5'
                      : confirmCopy.tone === 'decline'
                        ? '#FEF2F2'
                        : '#FEF3C7',
                  color:
                    confirmCopy.tone === 'approve'
                      ? '#059669'
                      : confirmCopy.tone === 'decline'
                        ? '#DC2626'
                        : '#D97706',
                }}
              >
                {confirmCopy.tone === 'approve' ? (
                  <IdCard size={24} />
                ) : confirmCopy.tone === 'decline' ? (
                  <XCircle size={24} />
                ) : (
                  <Trash2 size={22} />
                )}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <h3 style={{ fontSize: 18, fontWeight: 800, color: '#0F172A', letterSpacing: -0.2 }}>
                  {confirmCopy.title}
                </h3>
                <p style={{ fontSize: 13.5, color: '#64748B', marginTop: 6, lineHeight: 1.55 }}>
                  {confirmCopy.body}
                </p>
              </div>
            </div>

            <div
              style={{
                margin: '18px 22px 0',
                padding: 14,
                borderRadius: 12,
                background: '#F8FAFC',
                border: '1px solid #E2E8F0',
                display: 'flex',
                gap: 12,
                alignItems: 'center',
              }}
            >
              <WorkerAvatar
                photo={confirm.worker.profilePhoto}
                name={confirm.worker.fullName}
                size={40}
              />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 800, color: '#0F172A', fontSize: 14 }}>
                  {confirm.worker.fullName}
                </div>
                <div style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>
                  {confirm.worker.serviceArea} · {confirm.worker.email}
                </div>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                gap: 10,
                padding: 22,
                justifyContent: 'flex-end',
              }}
            >
              <button
                type="button"
                disabled={!!actionLoading}
                onClick={() => setConfirm(null)}
                style={{
                  padding: '11px 16px',
                  borderRadius: 11,
                  border: '1px solid #E2E8F0',
                  background: '#FFFFFF',
                  color: '#475569',
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!!actionLoading}
                onClick={() => handleStatusChange(confirm.worker.id, confirm.action)}
                style={{
                  padding: '11px 18px',
                  borderRadius: 11,
                  border: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  fontWeight: 800,
                  fontSize: 13,
                  cursor: actionLoading ? 'wait' : 'pointer',
                  color: '#FFFFFF',
                  background:
                    confirmCopy.tone === 'approve'
                      ? 'linear-gradient(180deg, #14B8A6 0%, #0F766E 100%)'
                      : confirmCopy.tone === 'decline'
                        ? '#DC2626'
                        : '#D97706',
                  boxShadow:
                    confirmCopy.tone === 'approve'
                      ? '0 6px 16px rgba(15,118,110,0.3)'
                      : '0 6px 16px rgba(220,38,38,0.2)',
                }}
              >
                {actionLoading === confirm.worker.id ? (
                  <>
                    <Loader2 size={15} />
                    Working…
                  </>
                ) : (
                  confirmCopy.confirmLabel
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes worker-spin {
          to { transform: rotate(360deg); }
        }
        .spin {
          animation: worker-spin 0.8s linear infinite;
        }
        @media (max-width: 820px) {
          .worker-review-row {
            grid-template-columns: 1fr !important;
          }
          .worker-decision-panel {
            width: 100% !important;
            border-left: none !important;
            padding: 16px 0 0 0 !important;
            border-top: 1px solid #F1F5F9;
          }
        }
      `}</style>
    </div>
  );
}
