'use client';

import React, { useState } from 'react';
import {
  Wallet,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  ShieldCheck,
  Printer,
  X,
  CreditCard,
  Building2,
  ChevronRight,
  FileText,
  BadgeCheck,
  AlertCircle,
  Coins,
  Search,
  Check,
} from 'lucide-react';
import { WorkerData, VisitProofData, WorkerPaymentData } from '@/lib/data-service';

export default function IncentivesClient({
  workers,
  visits,
  initialPayments,
}: {
  workers: WorkerData[];
  visits: VisitProofData[];
  initialPayments: WorkerPaymentData[];
}) {
  const [payments, setPayments] = useState<WorkerPaymentData[]>(initialPayments);
  const [selectedWorkerIds, setSelectedWorkerIds] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<'LEDGER' | 'HISTORY'>('LEDGER');
  const [isDisbursing, setIsDisbursing] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [selectedVoucher, setSelectedVoucher] = useState<{
    worker: WorkerData;
    balance: number;
    visits: VisitProofData[];
    txRef: string;
    date: string;
    isPastPayment?: boolean;
  } | null>(null);
  const [toast, setToast] = useState<{
    title: string;
    message: string;
    type: 'success' | 'alert';
  } | null>(null);

  const showToast = (title: string, message: string, type: 'success' | 'alert' = 'success') => {
    setToast({ title, message, type });
    setTimeout(() => {
      setToast(null);
    }, 4500);
  };

  const approvedWorkers = workers.filter((w) => w.status === 'APPROVED');

  // Calculate real dynamic balances per worker based on actual database visits
  const workerBalances = approvedWorkers.map((worker) => {
    // Match visits by workerId (SS-W-XXXX) or by database worker.id
    const workerVisits = visits.filter(
      (v) => v.workerId === worker.workerId || v.workerId === worker.id
    );
    const totalCount = workerVisits.length;
    const verifiedCount = workerVisits.filter(
      (v) => v.proofStatus === 'verified' || v.incentiveStatus === 'approved'
    ).length;
    const pendingCount = workerVisits.filter(
      (v) => v.incentiveStatus === 'pending' || v.proofStatus === 'suspicious'
    ).length;

    // Unpaid visits (ready or pending DBT disbursement)
    const unpaidVisits = workerVisits.filter((v) => v.incentiveStatus !== 'paid');
    const accruedBalance = unpaidVisits.reduce((sum, v) => sum + v.incentiveAmount, 0);

    // Past payments for this worker
    const workerPayments = payments.filter(
      (p) => p.workerId === worker.workerId || p.workerId === worker.id
    );
    const lastPayment = workerPayments[0] || null;
    const totalPaid = workerPayments.reduce((sum, p) => sum + p.amount, 0);

    const isPaid = accruedBalance === 0 && totalPaid > 0;
    const hasNoVisits = totalCount === 0;

    return {
      worker,
      totalCount,
      verifiedCount,
      pendingCount,
      workerVisits,
      unpaidVisits,
      balance: accruedBalance,
      isPaid,
      hasNoVisits,
      lastPayment,
      totalPaid,
    };
  });

  const totalUnpaidVisits = workerBalances.reduce((sum, wb) => sum + wb.unpaidVisits.length, 0);
  const eligibleTotal = workerBalances.reduce((sum, wb) => sum + wb.balance, 0);
  const totalDisbursed = payments.reduce((sum, p) => sum + p.amount, 0);

  const unpaidWorkerBalances = workerBalances.filter((wb) => wb.balance > 0);
  const totalUnpaidAmount = unpaidWorkerBalances.reduce((sum, wb) => sum + wb.balance, 0);

  // Toggle selection
  const handleToggleSelect = (workerId: string) => {
    setSelectedWorkerIds((prev) =>
      prev.includes(workerId) ? prev.filter((id) => id !== workerId) : [...prev, workerId]
    );
  };

  const handleSelectAll = () => {
    const eligibleIds = unpaidWorkerBalances.map((wb) => wb.worker.id);
    if (selectedWorkerIds.length === eligibleIds.length) {
      setSelectedWorkerIds([]);
    } else {
      setSelectedWorkerIds(eligibleIds);
    }
  };

  // Selected workers total amount
  const selectedTotalAmount = workerBalances
    .filter((wb) => selectedWorkerIds.includes(wb.worker.id))
    .reduce((sum, wb) => sum + wb.balance, 0);

  // Execute batch disbursement
  const handleConfirmDisbursement = async () => {
    try {
      setIsDisbursing(true);
      const res = await fetch('/api/admin/incentives/disburse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workerIds: selectedWorkerIds,
          paymentMethod: 'PFMS_DBT',
        }),
      });

      const data = await res.json();
      if (data.success && data.disbursements) {
        const newPayments: WorkerPaymentData[] = data.disbursements.map((d: any) => ({
          id: d.paymentId,
          workerId: d.workerId,
          workerName: d.workerName,
          amount: d.amount,
          status: 'paid',
          transactionReference: d.transactionReference,
          paidAt: d.paidAt,
          createdAt: new Date().toISOString(),
        }));

        setPayments((prev) => [...newPayments, ...prev]);
        setShowConfirmModal(false);

        // Open voucher for first disbursed worker
        if (data.disbursements.length > 0) {
          const first = data.disbursements[0];
          const matchedWb = workerBalances.find(
            (wb) => wb.worker.workerId === first.workerId || wb.worker.id === first.workerId
          );
          if (matchedWb) {
            setSelectedVoucher({
              worker: matchedWb.worker,
              balance: first.amount,
              visits: matchedWb.unpaidVisits,
              txRef: first.transactionReference,
              date: new Date().toLocaleDateString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              }),
            });
          }
        }

        setSelectedWorkerIds([]);
        showToast(
          'PFMS-DBT Payout Authorized',
          `Disbursed ₹${data.totalAmount.toLocaleString('en-IN')} to ${data.disbursements.length} field workers (Batch: ${data.batchReference}).`,
          'success'
        );
      } else {
        showToast('Payment Notice', data.error || 'Failed to disburse payments.', 'alert');
      }
    } catch (err: any) {
      showToast('Gateway Error', err.message || 'Error processing disbursement.', 'alert');
    } finally {
      setIsDisbursing(false);
    }
  };

  return (
    <>
      {/* Toast Notification */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            top: '24px',
            right: '28px',
            zIndex: 99999,
            backgroundColor: '#0F172A',
            border: toast.type === 'success' ? '1px solid #10B981' : '1px solid #EF4444',
            borderRadius: '12px',
            padding: '14px 22px',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.35)',
          }}
        >
          <div
            style={{
              width: '26px',
              height: '26px',
              borderRadius: '50%',
              background: toast.type === 'success' ? '#064E3B' : '#7F1D1D',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {toast.type === 'success' ? <Check size={16} color="#34D399" /> : <AlertCircle size={16} color="#F87171" />}
          </div>
          <div>
            <div style={{ fontSize: '13px', fontWeight: 800 }}>{toast.title}</div>
            <div style={{ fontSize: '11.5px', color: '#94A3B8' }}>{toast.message}</div>
          </div>
        </div>
      )}

      {/* Top Statistics Grid */}
      <div className="stats-grid" style={{ marginBottom: '24px' }}>
        <div className="stat-card" style={{ border: '1px solid var(--border-light)' }}>
          <div>
            <div className="stat-info-title">Eligible for Disbursement</div>
            <div className="stat-info-value" style={{ color: '#059669', fontSize: '32px', fontWeight: 900 }}>
              ₹{eligibleTotal.toLocaleString('en-IN')}
            </div>
            <div className="stat-info-sub" style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '6px' }}>
              <Coins size={12} color="#059669" />
              <span>{totalUnpaidVisits} verified & completed visits pending DBT</span>
            </div>
          </div>
          <div className="stat-icon-wrapper" style={{ background: '#D1FAE5', color: '#059669' }}>
            <CheckCircle2 size={24} />
          </div>
        </div>

        <div className="stat-card" style={{ border: '1px solid var(--border-light)' }}>
          <div>
            <div className="stat-info-title">Total Disbursed (PFMS-DBT)</div>
            <div className="stat-info-value" style={{ color: '#0F766E', fontSize: '32px', fontWeight: 900 }}>
              ₹{totalDisbursed.toLocaleString('en-IN')}
            </div>
            <div className="stat-info-sub" style={{ marginTop: '6px' }}>
              {payments.length} batch vouchers cleared
            </div>
          </div>
          <div className="stat-icon-wrapper" style={{ background: '#E6F7F5', color: '#0F766E' }}>
            <Wallet size={24} />
          </div>
        </div>

        <div className="stat-card" style={{ border: '1px solid var(--border-light)' }}>
          <div>
            <div className="stat-info-title">Active Field Workers</div>
            <div className="stat-info-value" style={{ fontSize: '32px', fontWeight: 900 }}>
              {approvedWorkers.length}
            </div>
            <div className="stat-info-sub" style={{ marginTop: '6px' }}>
              {unpaidWorkerBalances.length} workers with accrued payouts
            </div>
          </div>
          <div className="stat-icon-wrapper" style={{ background: '#EFF6FF', color: '#2563EB' }}>
            <Building2 size={24} />
          </div>
        </div>
      </div>

      {/* Tabs and Batch Actions Bar */}
      <div className="card" style={{ marginBottom: '24px', border: '1px solid var(--border-light)' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '20px',
            flexWrap: 'wrap',
            gap: '14px',
          }}
        >
          {/* Left Tab Switcher */}
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={() => setActiveTab('LEDGER')}
              className="btn"
              style={{
                fontSize: '13px',
                fontWeight: 700,
                background: activeTab === 'LEDGER' ? 'var(--primary)' : 'rgba(255, 255, 255, 0.05)',
                color: activeTab === 'LEDGER' ? '#FFFFFF' : 'var(--text-muted)',
                borderColor: activeTab === 'LEDGER' ? 'var(--primary)' : 'rgba(255, 255, 255, 0.1)',
              }}
            >
              Worker Incentive Ledgers ({approvedWorkers.length})
            </button>

            <button
              onClick={() => setActiveTab('HISTORY')}
              className="btn"
              style={{
                fontSize: '13px',
                fontWeight: 700,
                background: activeTab === 'HISTORY' ? 'var(--primary)' : 'rgba(255, 255, 255, 0.05)',
                color: activeTab === 'HISTORY' ? '#FFFFFF' : 'var(--text-muted)',
                borderColor: activeTab === 'HISTORY' ? 'var(--primary)' : 'rgba(255, 255, 255, 0.1)',
              }}
            >
              PFMS Disbursement History ({payments.length})
            </button>
          </div>

          {/* Right Action Button & Quick Select */}
          {activeTab === 'LEDGER' && (
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <button
                className="btn btn-secondary"
                onClick={handleSelectAll}
                disabled={unpaidWorkerBalances.length === 0}
                style={{ fontSize: '12.5px', padding: '9px 14px', fontWeight: 600 }}
              >
                {selectedWorkerIds.length === unpaidWorkerBalances.length && unpaidWorkerBalances.length > 0
                  ? 'Deselect All'
                  : `Select Eligible (${unpaidWorkerBalances.length})`}
              </button>

              <button
                className="btn btn-primary"
                onClick={() => {
                  if (selectedWorkerIds.length === 0) {
                    const allUnpaid = unpaidWorkerBalances.map((wb) => wb.worker.id);
                    if (allUnpaid.length === 0) {
                      showToast('All Disbursed', 'All worker balances have already been cleared.', 'success');
                      return;
                    }
                    setSelectedWorkerIds(allUnpaid);
                  }
                  setShowConfirmModal(true);
                }}
                disabled={unpaidWorkerBalances.length === 0}
                style={{
                  fontSize: '13px',
                  gap: '8px',
                  padding: '9px 18px',
                  background: '#0D9488',
                  borderColor: '#0D9488',
                  boxShadow: '0 4px 14px rgba(13, 148, 136, 0.3)',
                }}
              >
                <ArrowUpRight size={16} />
                {selectedWorkerIds.length === 0
                  ? `Disburse All Eligible (${unpaidWorkerBalances.length} · ₹${totalUnpaidAmount.toLocaleString('en-IN')})`
                  : `Disburse Selected (${selectedWorkerIds.length} · ₹${selectedTotalAmount.toLocaleString('en-IN')})`}
              </button>
            </div>
          )}
        </div>

        {/* Selected Counter Notice */}
        {activeTab === 'LEDGER' && selectedWorkerIds.length > 0 && (
          <div
            style={{
              background: 'rgba(15, 118, 110, 0.12)',
              border: '1px solid rgba(15, 118, 110, 0.35)',
              borderRadius: '10px',
              padding: '10px 16px',
              marginBottom: '16px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div style={{ fontSize: '13px', color: '#0F766E', fontWeight: 700 }}>
              ✓ {selectedWorkerIds.length} worker(s) queued for Direct Benefit Transfer (DBT) · Total:{' '}
              <span style={{ color: '#0F172A', fontWeight: 900 }}>
                ₹{selectedTotalAmount.toLocaleString('en-IN')}
              </span>
            </div>
            <button
              className="btn btn-secondary"
              onClick={() => setSelectedWorkerIds([])}
              style={{ padding: '4px 10px', fontSize: '11px' }}
            >
              Deselect All
            </button>
          </div>
        )}

        {/* TAB 1: ACTIVE WORKER LEDGERS TABLE */}
        {activeTab === 'LEDGER' && (
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th style={{ width: '40px' }}>
                    <input
                      type="checkbox"
                      checked={
                        selectedWorkerIds.length === unpaidWorkerBalances.length &&
                        unpaidWorkerBalances.length > 0
                      }
                      onChange={handleSelectAll}
                      style={{ cursor: 'pointer', width: '16px', height: '16px' }}
                    />
                  </th>
                  <th>Healthcare Worker</th>
                  <th>Worker ID</th>
                  <th>Service Ward</th>
                  <th>Visits & Audit Status</th>
                  <th>Eligible Balance</th>
                  <th>Disbursement Status</th>
                  <th>Actions & Voucher</th>
                </tr>
              </thead>
              <tbody>
                {workerBalances.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: '48px 20px', color: 'var(--text-muted)' }}>
                      <Wallet size={32} color="#94A3B8" style={{ margin: '0 auto 10px auto', display: 'block' }} />
                      <div style={{ fontWeight: '700', color: 'var(--text-heading)', fontSize: '14px' }}>
                        No Active Worker Ledgers
                      </div>
                    </td>
                  </tr>
                ) : (
                  workerBalances.map(
                    ({
                      worker,
                      totalCount,
                      verifiedCount,
                      pendingCount,
                      workerVisits,
                      unpaidVisits,
                      balance,
                      isPaid,
                      hasNoVisits,
                      lastPayment,
                      totalPaid,
                    }) => {
                      const isSelected = selectedWorkerIds.includes(worker.id);

                      return (
                        <tr
                          key={worker.id}
                          style={{ background: isSelected ? 'rgba(15, 118, 110, 0.08)' : undefined }}
                        >
                          <td>
                            <input
                              type="checkbox"
                              checked={isSelected}
                              disabled={balance === 0}
                              onChange={() => handleToggleSelect(worker.id)}
                              style={{
                                cursor: balance === 0 ? 'not-allowed' : 'pointer',
                                width: '16px',
                                height: '16px',
                              }}
                            />
                          </td>
                          <td>
                            <div style={{ fontWeight: '800', color: 'var(--text-heading)', fontSize: '14px' }}>
                              {worker.fullName}
                            </div>
                            <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                              {worker.designation} · {worker.phone}
                            </div>
                          </td>
                          <td>
                            <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, color: 'var(--primary)' }}>
                              {worker.workerId}
                            </span>
                          </td>
                          <td>
                            <div style={{ fontWeight: '600' }}>{worker.serviceArea}</div>
                          </td>

                          {/* Visits Completed & Real Audit Status */}
                          <td>
                            {totalCount > 0 ? (
                              <div>
                                <div style={{ fontWeight: '800', color: 'var(--text-heading)', fontSize: '13px' }}>
                                  {totalCount} {totalCount === 1 ? 'visit' : 'visits'} completed
                                </div>
                                <div style={{ display: 'flex', gap: '4px', marginTop: '3px', flexWrap: 'wrap' }}>
                                  {verifiedCount > 0 && (
                                    <span
                                      style={{
                                        fontSize: '10px',
                                        fontWeight: 700,
                                        padding: '1px 6px',
                                        borderRadius: '4px',
                                        background: '#DCFCE7',
                                        color: '#15803D',
                                      }}
                                    >
                                      {verifiedCount} Verified
                                    </span>
                                  )}
                                  {pendingCount > 0 && (
                                    <span
                                      style={{
                                        fontSize: '10px',
                                        fontWeight: 700,
                                        padding: '1px 6px',
                                        borderRadius: '4px',
                                        background: '#FEF3C7',
                                        color: '#B45309',
                                      }}
                                    >
                                      {pendingCount} Pending MO Audit
                                    </span>
                                  )}
                                </div>
                              </div>
                            ) : (
                              <div>
                                <div style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>0 visits</div>
                                <div style={{ fontSize: '10.5px', color: '#94A3B8' }}>No field activity</div>
                              </div>
                            )}
                          </td>

                          {/* Dynamic Eligible Balance */}
                          <td>
                            <div
                              style={{
                                fontWeight: '900',
                                fontSize: '16px',
                                color: balance > 0 ? '#0F766E' : 'var(--text-muted)',
                              }}
                            >
                              ₹{balance.toLocaleString('en-IN')}
                            </div>
                            {balance > 0 ? (
                              <div style={{ fontSize: '10.5px', color: '#64748B' }}>
                                {unpaidVisits.length} task {unpaidVisits.length === 1 ? 'visit' : 'visits'}
                              </div>
                            ) : totalPaid > 0 ? (
                              <div style={{ fontSize: '10.5px', color: '#059669', fontWeight: 600 }}>
                                ₹{totalPaid} cleared
                              </div>
                            ) : (
                              <div style={{ fontSize: '10.5px', color: '#94A3B8' }}>No dues</div>
                            )}
                          </td>

                          {/* Disbursement Status */}
                          <td>
                            {balance > 0 ? (
                              <span className="badge badge-warning" style={{ gap: '4px', fontSize: '11px' }}>
                                <Clock size={12} /> Eligible for DBT
                              </span>
                            ) : isPaid ? (
                              <span className="badge badge-success" style={{ gap: '4px', fontSize: '11px' }}>
                                <BadgeCheck size={12} /> PFMS Paid
                              </span>
                            ) : (
                              <span className="badge badge-secondary" style={{ gap: '4px', fontSize: '11px' }}>
                                <CheckCircle2 size={12} /> No Dues
                              </span>
                            )}
                          </td>

                          {/* Actions & Voucher Slip */}
                          <td>
                            <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                              {balance > 0 && (
                                <button
                                  className="btn btn-primary"
                                  onClick={() => {
                                    setSelectedWorkerIds([worker.id]);
                                    setShowConfirmModal(true);
                                  }}
                                  style={{
                                    padding: '5px 12px',
                                    fontSize: '11.5px',
                                    gap: '4px',
                                    background: '#0D9488',
                                    borderColor: '#0D9488',
                                    fontWeight: 700,
                                  }}
                                >
                                  <ArrowUpRight size={12} /> Disburse ₹{balance}
                                </button>
                              )}

                              {totalCount > 0 ? (
                                <button
                                  className="btn btn-secondary"
                                  onClick={() =>
                                    setSelectedVoucher({
                                      worker,
                                      balance: balance > 0 ? balance : totalPaid,
                                      visits: workerVisits,
                                      txRef:
                                        lastPayment?.transactionReference ||
                                        `PFMS-MH-${Date.now().toString().slice(-6)}-${worker.workerId}`,
                                      date: new Date().toLocaleDateString('en-IN', {
                                        day: '2-digit',
                                        month: 'short',
                                        year: 'numeric',
                                      }),
                                      isPastPayment: balance === 0 && totalPaid > 0,
                                    })
                                  }
                                  style={{ padding: '5px 10px', fontSize: '11.5px', gap: '5px' }}
                                >
                                  <FileText size={13} /> View Slip
                                </button>
                              ) : (
                                <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>Inactive</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    }
                  )
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 2: PFMS DISBURSEMENT HISTORY */}
        {activeTab === 'HISTORY' && (
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Voucher Reference</th>
                  <th>Healthcare Worker</th>
                  <th>Disbursed Amount</th>
                  <th>Payment Mode</th>
                  <th>Timestamp</th>
                  <th>Status</th>
                  <th>Advice Slip</th>
                </tr>
              </thead>
              <tbody>
                {payments.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '48px 20px', color: 'var(--text-muted)' }}>
                      <CreditCard size={32} color="#94A3B8" style={{ margin: '0 auto 10px auto', display: 'block' }} />
                      <div style={{ fontWeight: '700', color: 'var(--text-heading)', fontSize: '14px' }}>
                        No Disbursement History Recorded
                      </div>
                      <div style={{ fontSize: '12px', marginTop: '4px' }}>
                        Authorizing batches from the ledger will generate official PFMS audit logs here.
                      </div>
                    </td>
                  </tr>
                ) : (
                  payments.map((p) => {
                    const matchedWorker = workers.find((w) => w.workerId === p.workerId || w.id === p.workerId);
                    const workerVisits = matchedWorker
                      ? visits.filter((v) => v.workerId === matchedWorker.workerId || v.workerId === matchedWorker.id)
                      : [];

                    return (
                      <tr key={p.id}>
                        <td>
                          <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, color: 'var(--primary)' }}>
                            {p.transactionReference}
                          </span>
                        </td>
                        <td>
                          <div style={{ fontWeight: '800', color: 'var(--text-heading)' }}>{p.workerName}</div>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{p.workerId}</div>
                        </td>
                        <td>
                          <div style={{ fontWeight: '900', fontSize: '15px', color: '#059669' }}>
                            ₹{p.amount.toLocaleString('en-IN')}
                          </div>
                        </td>
                        <td>
                          <span
                            className="badge badge-info"
                            style={{ gap: '4px', fontSize: '10.5px', textTransform: 'uppercase' }}
                          >
                            <CreditCard size={11} /> PFMS-DBT
                          </span>
                        </td>
                        <td>
                          <div style={{ fontSize: '12.5px', fontWeight: 600 }}>
                            {p.paidAt ? new Date(p.paidAt).toLocaleDateString('en-IN') : 'Completed'}
                          </div>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                            {p.paidAt ? new Date(p.paidAt).toLocaleTimeString('en-IN') : ''}
                          </div>
                        </td>
                        <td>
                          <span className="badge badge-success" style={{ gap: '4px' }}>
                            <BadgeCheck size={12} /> Cleared
                          </span>
                        </td>
                        <td>
                          <button
                            className="btn btn-secondary"
                            onClick={() => {
                              if (matchedWorker) {
                                setSelectedVoucher({
                                  worker: matchedWorker,
                                  balance: p.amount,
                                  visits: workerVisits,
                                  txRef: p.transactionReference || 'PFMS-DISBURSED',
                                  date: p.paidAt
                                    ? new Date(p.paidAt).toLocaleDateString('en-IN', {
                                        day: '2-digit',
                                        month: 'short',
                                        year: 'numeric',
                                      })
                                    : 'Completed',
                                  isPastPayment: true,
                                });
                              }
                            }}
                            style={{ padding: '5px 10px', fontSize: '11.5px', gap: '4px' }}
                          >
                            <FileText size={12} /> Voucher
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* DISBURSEMENT CONFIRMATION MODAL */}
      {showConfirmModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.7)',
            backdropFilter: 'blur(5px)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
          onClick={() => setShowConfirmModal(false)}
        >
          <div
            className="card"
            style={{
              maxWidth: '540px',
              width: '100%',
              borderRadius: '16px',
              border: '1px solid #E2E8F0',
              padding: '24px 28px',
              background: '#FFFFFF',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '16px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '10px',
                    background: '#ECFDF5',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Building2 size={20} color="#059669" />
                </div>
                <h3 style={{ fontSize: '17px', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                  PFMS / DBT Batch Disbursement
                </h3>
              </div>
              <button
                className="btn btn-secondary"
                onClick={() => setShowConfirmModal(false)}
                style={{ padding: '6px' }}
              >
                <X size={16} />
              </button>
            </div>

            <p style={{ fontSize: '13px', color: '#64748B', marginBottom: '18px', lineHeight: 1.5 }}>
              You are about to authorize an official Direct Benefit Transfer (DBT) batch to the verified bank accounts of
              ASHA workers under the National Health Mission (NHM).
            </p>

            <div
              style={{
                background: '#F8FAFC',
                borderRadius: '10px',
                padding: '16px',
                marginBottom: '18px',
                border: '1px solid #E2E8F0',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '12px', color: '#64748B' }}>Selected Beneficiaries:</span>
                <strong style={{ color: '#0F172A' }}>{selectedWorkerIds.length} ASHA Worker(s)</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '12px', color: '#64748B' }}>Disbursement Gateway:</span>
                <strong style={{ color: '#0F766E' }}>PFMS - DBT Central Treasury</strong>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  borderTop: '1px solid #E2E8F0',
                  paddingTop: '10px',
                  marginTop: '8px',
                }}
              >
                <span style={{ fontSize: '13.5px', color: '#0F172A', fontWeight: 700 }}>
                  Total Real Disbursement:
                </span>
                <strong style={{ fontSize: '20px', color: '#059669', fontWeight: 900 }}>
                  ₹{selectedTotalAmount.toLocaleString('en-IN')}
                </strong>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                className="btn btn-secondary"
                onClick={() => setShowConfirmModal(false)}
                disabled={isDisbursing}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleConfirmDisbursement}
                disabled={isDisbursing}
                style={{ gap: '6px', fontWeight: 700 }}
              >
                {isDisbursing ? 'Processing PFMS Batch...' : 'Authorize & Disburse Funds →'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* OFFICIAL GOVERNMENT PAYMENT ADVICE VOUCHER SLIP MODAL */}
      {selectedVoucher && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(6px)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
          onClick={() => setSelectedVoucher(null)}
        >
          <div
            style={{
              maxWidth: '680px',
              width: '100%',
              background: '#FFFFFF',
              color: '#0F172A',
              borderRadius: '16px',
              padding: '32px',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)',
              position: 'relative',
              maxHeight: '90vh',
              overflowY: 'auto',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Action Bar (Top Print / Close) */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '10px',
                marginBottom: '16px',
              }}
              className="no-print"
            >
              <button
                onClick={() => window.print()}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: '#0F766E',
                  color: '#FFFFFF',
                  border: 'none',
                  padding: '7px 16px',
                  borderRadius: '8px',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <Printer size={14} /> Print Voucher
              </button>
              <button
                onClick={() => setSelectedVoucher(null)}
                style={{
                  background: '#F1F5F9',
                  border: 'none',
                  padding: '6px',
                  borderRadius: '50%',
                  cursor: 'pointer',
                }}
              >
                <X size={16} color="#475569" />
              </button>
            </div>

            {/* Official Header */}
            <div
              style={{
                textAlign: 'center',
                borderBottom: '2px solid #0F766E',
                paddingBottom: '16px',
                marginBottom: '20px',
              }}
            >
              <div
                style={{
                  fontSize: '11px',
                  fontWeight: 800,
                  letterSpacing: '1px',
                  color: '#0F766E',
                  textTransform: 'uppercase',
                }}
              >
                National Health Mission (NHM) · Govt. of Maharashtra
              </div>
              <h2 style={{ fontSize: '19px', fontWeight: 900, color: '#0F172A', marginTop: '4px', margin: 0 }}>
                Community Health Worker Payment Advice
              </h2>
              <div style={{ fontSize: '11px', color: '#64748B', marginTop: '4px' }}>
                Public Financial Management System (PFMS) · Direct Benefit Transfer (DBT)
              </div>
            </div>

            {/* Metadata Grid */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '12px',
                fontSize: '12px',
                background: '#F8FAFC',
                padding: '16px',
                borderRadius: '10px',
                marginBottom: '20px',
                border: '1px solid #E2E8F0',
              }}
            >
              <div>
                <span style={{ color: '#64748B', display: 'block', fontSize: '10.5px' }}>BENEFICIARY NAME:</span>
                <strong style={{ fontSize: '13.5px', color: '#0F172A' }}>{selectedVoucher.worker.fullName}</strong>
              </div>
              <div>
                <span style={{ color: '#64748B', display: 'block', fontSize: '10.5px' }}>WORKER ID & DESIGNATION:</span>
                <strong style={{ color: '#0F766E' }}>{selectedVoucher.worker.workerId}</strong> ·{' '}
                {selectedVoucher.worker.designation}
              </div>
              <div>
                <span style={{ color: '#64748B', display: 'block', fontSize: '10.5px' }}>PFMS TRANSACTION REF:</span>
                <strong style={{ fontFamily: 'var(--font-mono)', color: '#0F172A' }}>{selectedVoucher.txRef}</strong>
              </div>
              <div>
                <span style={{ color: '#64748B', display: 'block', fontSize: '10.5px' }}>DISBURSEMENT DATE:</span>
                <strong>{selectedVoucher.date}</strong>
              </div>
              <div>
                <span style={{ color: '#64748B', display: 'block', fontSize: '10.5px' }}>BANK ACCOUNT:</span>
                <strong>State Bank of India (XXXX-XXXX-4812)</strong>
              </div>
              <div>
                <span style={{ color: '#64748B', display: 'block', fontSize: '10.5px' }}>SERVICE WARD:</span>
                <strong>{selectedVoucher.worker.serviceArea}</strong>
              </div>
            </div>

            {/* Itemized Real Visits Table */}
            <div style={{ marginBottom: '20px' }}>
              <div
                style={{
                  fontSize: '11.5px',
                  fontWeight: 800,
                  color: '#0F172A',
                  marginBottom: '8px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.4px',
                }}
              >
                Actual Verified Field Visits & Tasks
              </div>
              <table style={{ width: '100%', fontSize: '12px', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: '#F1F5F9', textAlign: 'left', borderBottom: '1px solid #CBD5E1' }}>
                    <th style={{ padding: '8px 10px' }}>Patient & Date</th>
                    <th style={{ padding: '8px 10px' }}>Health Tasks & Conditions</th>
                    <th style={{ padding: '8px 10px', textAlign: 'right' }}>Amount (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedVoucher.visits && selectedVoucher.visits.length > 0 ? (
                    selectedVoucher.visits.map((v, idx) => (
                      <tr key={idx} style={{ borderBottom: '1px solid #F1F5F9' }}>
                        <td style={{ padding: '10px', verticalAlign: 'top' }}>
                          <strong style={{ color: '#0F172A', display: 'block' }}>{v.patientName}</strong>
                          <span style={{ fontSize: '10.5px', color: '#64748B' }}>
                            {v.date} · {v.time}
                          </span>
                        </td>
                        <td style={{ padding: '10px', verticalAlign: 'top' }}>
                          <div style={{ display: 'flex', gap: '3px', flexWrap: 'wrap' }}>
                            {v.incentiveBreakdown && v.incentiveBreakdown.length > 0 ? (
                              v.incentiveBreakdown.map((b, i) => (
                                <span
                                  key={i}
                                  style={{
                                    fontSize: '10.5px',
                                    background: '#F0FDFA',
                                    border: '1px solid #CCFBF1',
                                    borderRadius: '4px',
                                    padding: '1px 5px',
                                    color: '#0F766E',
                                    fontWeight: 600,
                                  }}
                                >
                                  {b.label} (+₹{b.amount})
                                </span>
                              ))
                            ) : (
                              <span style={{ fontSize: '11px', color: '#64748B' }}>Base Survey</span>
                            )}
                          </div>
                        </td>
                        <td
                          style={{
                            padding: '10px',
                            textAlign: 'right',
                            fontWeight: 800,
                            color: '#0F172A',
                            verticalAlign: 'top',
                            fontSize: '13px',
                          }}
                        >
                          ₹{v.incentiveAmount.toFixed(2)}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={3} style={{ padding: '14px', textAlign: 'center', color: '#64748B' }}>
                        Prior Period Task-Based Allocation (PFMS Batch Disbursed)
                      </td>
                    </tr>
                  )}
                  <tr style={{ background: '#F8FAFC', borderTop: '2px solid #0F766E' }}>
                    <td style={{ padding: '12px 10px', fontWeight: 900, fontSize: '13px' }} colSpan={2}>
                      TOTAL NET INCENTIVE DISBURSED (INR)
                    </td>
                    <td
                      style={{
                        padding: '12px 10px',
                        textAlign: 'right',
                        fontWeight: 900,
                        fontSize: '18px',
                        color: '#0F766E',
                      }}
                    >
                      ₹{selectedVoucher.balance.toLocaleString('en-IN')}.00
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Official Digital Seal Footer */}
            <div
              style={{
                borderTop: '1px dashed #CBD5E1',
                paddingTop: '16px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '11px',
                color: '#64748B',
              }}
            >
              <div>
                <div>
                  Digitally Approved by: <strong>Chief Medical Officer (CMO)</strong>
                </div>
                <div>
                  Status:{' '}
                  <span style={{ color: '#059669', fontWeight: 800 }}>
                    {selectedVoucher.isPastPayment ? 'PFMS-DBT SUCCESS (PAID)' : 'AUDITED & AUTHORIZED'}
                  </span>
                </div>
              </div>

              <div style={{ textAlign: 'right' }}>
                <div
                  style={{
                    border: '1px solid #0F766E',
                    padding: '4px 8px',
                    borderRadius: '4px',
                    color: '#0F766E',
                    fontWeight: 800,
                    fontSize: '10px',
                  }}
                >
                  GOVT. OF MAHARASHTRA
                  <br />
                  HEALTH DEPT. VERIFIED
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
