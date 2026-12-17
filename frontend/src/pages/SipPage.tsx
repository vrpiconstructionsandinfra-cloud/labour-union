import React, { useState, useEffect } from 'react';
import {
  PiggyBank,
  TrendingUp,
  Lock,
  Unlock,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Coins,
  Settings2,
  ArrowUpRight
} from 'lucide-react';
import {
  fetchMySipApi,
  paySipInstallmentApi,
  requestSipWithdrawalApi,
  fetchAllSipsApi,
  updateSipPlanApi,
  reviewSipWithdrawalApi
} from '../services/api';
import { initiateRazorpayCheckout } from '../utils/razorpay';
import type { User as UserType } from '../types';
import { ListLoadingState, StatusBadge } from '../components/common';
import './Pages.css';

interface SipPageProps {
  user?: UserType | null;
}

type PaymentPreset =
  | 'MONTHLY'
  | 'LUMP_SUM_1Y'
  | 'LUMP_SUM_2Y'
  | 'LUMP_SUM_60M'
  | 'CUSTOM';

export const SipPage: React.FC<SipPageProps> = ({ user }) => {
  const role = user?.role || 'WORKER';
  const isWorker = role === 'WORKER';
  const isSuperAdmin = role === 'SUPER_AGENT';

  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Worker state
  const [mySipData, setMySipData] = useState<any>(null);
  const [selectedPreset, setSelectedPreset] = useState<PaymentPreset>('MONTHLY');
  const [customAmount, setCustomAmount] = useState('1000');
  const [isPaying, setIsPaying] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);

  // Management state
  const [adminData, setAdminData] = useState<any>(null);
  const [planInterest, setPlanInterest] = useState('10');
  const [planMonthly, setPlanMonthly] = useState('1000');
  const [planTenure, setPlanTenure] = useState('60');
  const [isSavingPlan, setIsSavingPlan] = useState(false);

  const loadData = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      if (isWorker) {
        const res = await fetchMySipApi();
        setMySipData(res);
        if (res?.summary?.nextDueAmount) {
          setCustomAmount(String(res.summary.nextDueAmount));
        }
      } else {
        const res = await fetchAllSipsApi();
        setAdminData(res);
        if (res?.plan) {
          setPlanInterest(String(res.plan.interestPercent ?? 10));
          setPlanMonthly(String(res.plan.monthlyAmount ?? 1000));
          setPlanTenure(String(res.plan.tenureMonths ?? 60));
        }
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load SIP details');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [role]);

  const handleWorkerPay = async () => {
    if (!mySipData?.summary) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    const { monthlyAmount, tenureMonths, nextDueAmount, paidMonths } =
      mySipData.summary;

    let amount = nextDueAmount;
    let paymentType:
      | 'MONTHLY'
      | 'CATCHUP'
      | 'LUMP_SUM_1Y'
      | 'LUMP_SUM_2Y'
      | 'LUMP_SUM_60M'
      | 'CONTINUATION' =
      paidMonths >= tenureMonths
        ? 'CONTINUATION'
        : mySipData.summary.carryForwardDue > 0
        ? 'CATCHUP'
        : 'MONTHLY';

    if (selectedPreset === 'LUMP_SUM_1Y') {
      amount = monthlyAmount * 12;
      paymentType = 'LUMP_SUM_1Y';
    } else if (selectedPreset === 'LUMP_SUM_2Y') {
      amount = monthlyAmount * 24;
      paymentType = 'LUMP_SUM_2Y';
    } else if (selectedPreset === 'LUMP_SUM_60M') {
      amount = monthlyAmount * tenureMonths;
      paymentType = 'LUMP_SUM_60M';
    } else if (selectedPreset === 'CUSTOM') {
      amount = Number(customAmount);
      if (isNaN(amount) || amount <= 0) {
        setErrorMsg('Please enter a valid SIP payment amount.');
        return;
      }
    }

    setIsPaying(true);
    try {
      const rzp = await initiateRazorpayCheckout({
        amount,
        isINR: true,
        currency: 'INR',
        name: 'Labor Union Welfare SIP',
        description: `SIP Installment (${paymentType.replace(/_/g, ' ')})`,
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
          contact: user?.phone || ''
        },
        themeColor: '#2563EB'
      });

      const updated = await paySipInstallmentApi({
        amountPaid: amount,
        paymentType,
        paymentMethod: 'RAZORPAY',
        razorpayPaymentId: rzp.payment_id,
        razorpayOrderId: rzp.order_id
      });
      setMySipData(updated);
      setSuccessMsg(
        `SIP payment of ₹${amount.toLocaleString('en-IN')} recorded successfully!`
      );
    } catch (err: any) {
      setErrorMsg(err.message || 'SIP payment cancelled or failed.');
    } finally {
      setIsPaying(false);
    }
  };

  const handleRequestWithdrawal = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsWithdrawing(true);
    try {
      await requestSipWithdrawalApi('60-month maturity withdrawal request');
      setSuccessMsg('Withdrawal request submitted for Super Admin approval.');
      await loadData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Unable to submit withdrawal request.');
    } finally {
      setIsWithdrawing(false);
    }
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsSavingPlan(true);
    try {
      await updateSipPlanApi({
        interestPercent: Number(planInterest),
        monthlyAmount: Number(planMonthly),
        tenureMonths: Number(planTenure),
        applyToExisting: true
      });
      setSuccessMsg(
        `SIP Plan updated: ₹${Number(planMonthly).toLocaleString('en-IN')}/mo × ${planTenure} months at ${planInterest}% interest.`
      );
      await loadData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update SIP plan.');
    } finally {
      setIsSavingPlan(false);
    }
  };

  const handleReviewWithdrawal = async (
    id: number,
    status: 'APPROVED' | 'PAID' | 'REJECTED'
  ) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await reviewSipWithdrawalApi(id, status);
      setSuccessMsg(`Withdrawal request #${id} marked as ${status}.`);
      await loadData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update withdrawal request.');
    }
  };

  if (isLoading) {
    return (
      <div className="page-wrapper animate-fade-in">
        <ListLoadingState message="Loading SIP Welfare Plan..." rows={6} />
      </div>
    );
  }

  return (
    <div className="page-wrapper animate-fade-in">
      <div style={{ marginBottom: '20px' }}>
        <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 800, color: '#0F172A' }}>
          {isWorker ? 'My Welfare SIP Plan' : 'SIP Welfare & Commission Management'}
        </h1>
        <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#64748B' }}>
          {isWorker
            ? 'Monthly ₹1,000 savings plan with 60-month lock-in, catch-up support, and Super Admin guaranteed interest.'
            : 'Configure SIP interest rates (10% / 20% / 30%), monitor worker deposits, and review maturity withdrawals.'}
        </p>
      </div>

      {errorMsg && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 16px',
            borderRadius: '10px',
            background: '#FEF2F2',
            border: '1px solid #FECACA',
            color: '#991B1B',
            marginBottom: '16px',
            fontSize: '13px',
            fontWeight: 600
          }}
        >
          <AlertCircle size={16} />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 16px',
            borderRadius: '10px',
            background: '#ECFDF5',
            border: '1px solid #A7F3D0',
            color: '#065F46',
            marginBottom: '16px',
            fontSize: '13px',
            fontWeight: 600
          }}
        >
          <CheckCircle2 size={16} />
          <span>{successMsg}</span>
        </div>
      )}

      {isWorker && mySipData?.summary ? (
        <>
          {/* WORKER KPI CARDS */}
          <div className="responsive-metrics-grid" style={{ marginBottom: '20px' }}>
            <div className="stat-box-card border-blue">
              <div className="stat-header">
                <span>Total Deposited</span>
                <PiggyBank size={18} className="text-blue" />
              </div>
              <span className="stat-number">
                ₹{mySipData.summary.totalDeposited.toLocaleString('en-IN')}
              </span>
              <span className="stat-sub">
                {mySipData.summary.paidMonths} / {mySipData.summary.tenureMonths} Months Completed
              </span>
            </div>

            <div className="stat-box-card border-green">
              <div className="stat-header">
                <span>Accrued Interest ({mySipData.summary.interestPercent}%)</span>
                <TrendingUp size={18} className="text-green" />
              </div>
              <span className="stat-number" style={{ color: '#059669' }}>
                +₹{mySipData.summary.accruedInterest.toLocaleString('en-IN')}
              </span>
              <span className="stat-sub">
                Current Value: ₹{mySipData.summary.currentTotalValue.toLocaleString('en-IN')}
              </span>
            </div>

            <div className="stat-box-card border-orange">
              <div className="stat-header">
                <span>60-Month Maturity Value</span>
                <ArrowUpRight size={18} className="text-orange" />
              </div>
              <span className="stat-number">
                ₹{mySipData.summary.projectedMaturityTotal.toLocaleString('en-IN')}
              </span>
              <span className="stat-sub">
                ₹{mySipData.summary.projectedPrincipal.toLocaleString('en-IN')} + ₹
                {mySipData.summary.projectedInterest.toLocaleString('en-IN')}
              </span>
            </div>

            <div className="stat-box-card">
              <div className="stat-header">
                <span>Next Installment Due</span>
                {mySipData.summary.isLocked ? (
                  <Lock size={18} color="#D97706" />
                ) : (
                  <Unlock size={18} color="#059669" />
                )}
              </div>
              <span className="stat-number">
                ₹{mySipData.summary.nextDueAmount.toLocaleString('en-IN')}
              </span>
              <span className="stat-sub">
                {mySipData.summary.carryForwardDue > 0
                  ? `Includes ₹${mySipData.summary.carryForwardDue.toLocaleString('en-IN')} prior shortfall`
                  : mySipData.summary.isLocked
                  ? 'Locked until 60 months complete'
                  : 'Unlocked • Ready to withdraw'}
              </span>
            </div>
          </div>

          {/* PAYMENT & WITHDRAWAL PANEL */}
          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid #E2E8F0',
              borderRadius: '14px',
              padding: '20px',
              marginBottom: '20px'
            }}
          >
            <h3 style={{ margin: '0 0 12px', fontSize: '16px', fontWeight: 700, color: '#0F172A' }}>
              Make SIP Payment
            </h3>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '14px' }}>
              {[
                {
                  key: 'MONTHLY' as PaymentPreset,
                  label:
                    mySipData.summary.carryForwardDue > 0
                      ? `Catch-up Due (₹${mySipData.summary.nextDueAmount.toLocaleString('en-IN')})`
                      : `Monthly (₹${mySipData.summary.monthlyAmount.toLocaleString('en-IN')})`
                },
                {
                  key: 'LUMP_SUM_1Y' as PaymentPreset,
                  label: `1 Year Lock (₹${(mySipData.summary.monthlyAmount * 12).toLocaleString('en-IN')})`
                },
                {
                  key: 'LUMP_SUM_2Y' as PaymentPreset,
                  label: `2 Years Lock (₹${(mySipData.summary.monthlyAmount * 24).toLocaleString('en-IN')})`
                },
                {
                  key: 'LUMP_SUM_60M' as PaymentPreset,
                  label: `Full 60 Months (₹${(mySipData.summary.monthlyAmount * mySipData.summary.tenureMonths).toLocaleString('en-IN')})`
                },
                { key: 'CUSTOM' as PaymentPreset, label: 'Custom / Partial Amount' }
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setSelectedPreset(opt.key)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '10px',
                    border:
                      selectedPreset === opt.key
                        ? '2px solid #2563EB'
                        : '1px solid #CBD5E1',
                    background: selectedPreset === opt.key ? '#EFF6FF' : '#FFFFFF',
                    color: selectedPreset === opt.key ? '#1D4ED8' : '#334155',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {selectedPreset === 'CUSTOM' && (
              <div style={{ marginBottom: '14px', maxWidth: '280px' }}>
                <label
                  style={{
                    display: 'block',
                    fontSize: '12px',
                    fontWeight: 600,
                    color: '#475569',
                    marginBottom: '4px'
                  }}
                >
                  Enter Amount (₹) — Any shortfall carries forward to next month
                </label>
                <input
                  type="number"
                  min="1"
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontSize: '14px'
                  }}
                />
              </div>
            )}

            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
              <button
                type="button"
                onClick={handleWorkerPay}
                disabled={isPaying}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '10px 20px',
                  borderRadius: '10px',
                  border: 'none',
                  background: '#2563EB',
                  color: '#FFFFFF',
                  fontSize: '13.5px',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                {isPaying ? <Loader2 size={16} className="spinner" /> : <CreditCard size={16} />}
                <span>{isPaying ? 'Processing...' : 'Pay SIP via Razorpay'}</span>
              </button>

              <button
                type="button"
                onClick={handleRequestWithdrawal}
                disabled={!mySipData.summary.canWithdraw || isWithdrawing}
                title={
                  mySipData.summary.canWithdraw
                    ? 'Request maturity withdrawal'
                    : `Withdrawal unlocks after ${mySipData.summary.tenureMonths} months`
                }
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '10px 18px',
                  borderRadius: '10px',
                  border: '1px solid #CBD5E1',
                  background: mySipData.summary.canWithdraw ? '#059669' : '#F1F5F9',
                  color: mySipData.summary.canWithdraw ? '#FFFFFF' : '#94A3B8',
                  fontSize: '13.5px',
                  fontWeight: 700,
                  cursor: mySipData.summary.canWithdraw ? 'pointer' : 'not-allowed'
                }}
              >
                {mySipData.summary.canWithdraw ? <Unlock size={16} /> : <Lock size={16} />}
                <span>
                  {isWithdrawing
                    ? 'Submitting...'
                    : mySipData.summary.canWithdraw
                    ? 'Request Maturity Withdrawal'
                    : `Withdrawal Locked (${mySipData.summary.paidMonths}/${mySipData.summary.tenureMonths} mo)`}
                </span>
              </button>
            </div>
          </div>

          {/* INSTALLMENT HISTORY */}
          <div className="table-card">
            <div style={{ padding: '14px 18px', borderBottom: '1px solid #E2E8F0', fontWeight: 700 }}>
              SIP Payment History
            </div>
            <div className="table-responsive">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Billing Month</th>
                    <th>Type</th>
                    <th>Amount Paid</th>
                    <th>Months Covered</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(mySipData.enrollment?.installments || []).length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: '24px', color: '#64748B' }}>
                        No SIP payments recorded yet. Start with ₹1,000/month or a 1-Year / 2-Year / 60-Month plan above.
                      </td>
                    </tr>
                  ) : (
                    mySipData.enrollment.installments.map((inst: any) => (
                      <tr key={inst.id}>
                        <td>{new Date(inst.createdAt).toLocaleDateString('en-IN')}</td>
                        <td>{inst.billingMonth}</td>
                        <td>{inst.paymentType.replace(/_/g, ' ')}</td>
                        <td style={{ fontWeight: 700 }}>₹{inst.amountPaid.toLocaleString('en-IN')}</td>
                        <td>{inst.monthsCovered} mo</td>
                        <td><StatusBadge status={inst.status} size="sm" /></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <>
          {/* SUPER ADMIN / SUPER AGENT / AGENT VIEW */}
          {isSuperAdmin && (
            <form
              onSubmit={handleSavePlan}
              style={{
                background: '#FFFFFF',
                border: '1px solid #E2E8F0',
                borderRadius: '14px',
                padding: '18px 20px',
                marginBottom: '20px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                <Settings2 size={18} color="#2563EB" />
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#0F172A' }}>
                  Super Admin SIP Interest & Plan Configuration
                </h3>
              </div>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '14px' }}>
                {[10, 20, 30].map((pct) => {
                  const p = Number(planMonthly || 1000) * Number(planTenure || 60);
                  const bonus = Math.round(p * (pct / 100));
                  return (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setPlanInterest(String(pct))}
                      style={{
                        padding: '8px 14px',
                        borderRadius: '10px',
                        border: Number(planInterest) === pct ? '2px solid #2563EB' : '1px solid #CBD5E1',
                        background: Number(planInterest) === pct ? '#EFF6FF' : '#FFFFFF',
                        color: Number(planInterest) === pct ? '#1D4ED8' : '#334155',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      {pct}% (₹{p.toLocaleString('en-IN')} + ₹{bonus.toLocaleString('en-IN')})
                    </button>
                  );
                })}
              </div>

              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                    Monthly Installment (₹)
                  </label>
                  <input
                    type="number"
                    min="100"
                    value={planMonthly}
                    onChange={(e) => setPlanMonthly(e.target.value)}
                    style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', width: '150px' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                    Tenure (Months)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={planTenure}
                    onChange={(e) => setPlanTenure(e.target.value)}
                    style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', width: '130px' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                    Interest Rate (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={planInterest}
                    onChange={(e) => setPlanInterest(e.target.value)}
                    style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', width: '120px' }}
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSavingPlan}
                  style={{
                    padding: '9px 18px',
                    borderRadius: '8px',
                    border: 'none',
                    background: '#2563EB',
                    color: '#FFFFFF',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {isSavingPlan ? 'Saving...' : 'Save SIP Plan'}
                </button>
              </div>
            </form>
          )}

          {/* COMMISSION & SUMMARY CARDS */}
          <div className="responsive-metrics-grid" style={{ marginBottom: '20px' }}>
            <div className="stat-box-card border-blue">
              <div className="stat-header">
                <span>Enrolled Workers</span>
                <PiggyBank size={18} className="text-blue" />
              </div>
              <span className="stat-number">{(adminData?.enrollments || []).length}</span>
              <span className="stat-sub">Active & Matured SIP Accounts</span>
            </div>

            <div className="stat-box-card border-green">
              <div className="stat-header">
                <span>SIP Commissions Earned</span>
                <Coins size={18} className="text-green" />
              </div>
              <span className="stat-number" style={{ color: '#059669' }}>
                ₹{(adminData?.totalCommissionEarned || 0).toLocaleString('en-IN')}
              </span>
              <span className="stat-sub">
                Under Agent: ₹100/₹50 • Direct: ₹100/₹50
              </span>
            </div>
          </div>

          {/* WITHDRAWAL REQUESTS (SUPER ADMIN) */}
          {isSuperAdmin && (adminData?.withdrawals || []).length > 0 && (
            <div className="table-card" style={{ marginBottom: '20px' }}>
              <div style={{ padding: '14px 18px', borderBottom: '1px solid #E2E8F0', fontWeight: 700 }}>
                Maturity Withdrawal Requests
              </div>
              <div className="table-responsive">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Worker</th>
                      <th>Principal</th>
                      <th>Interest</th>
                      <th>Total Payout</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {adminData.withdrawals.map((w: any) => (
                      <tr key={w.id}>
                        <td>{w.worker?.name} ({w.worker?.employeeCode})</td>
                        <td>₹{w.principalAmount.toLocaleString('en-IN')}</td>
                        <td>₹{w.interestAmount.toLocaleString('en-IN')}</td>
                        <td style={{ fontWeight: 700 }}>₹{w.totalPayout.toLocaleString('en-IN')}</td>
                        <td><StatusBadge status={w.status} size="sm" /></td>
                        <td style={{ display: 'flex', gap: '6px' }}>
                          {w.status === 'PENDING' && (
                            <>
                              <button
                                type="button"
                                className="btn-submit"
                                style={{ padding: '4px 10px', fontSize: '12px' }}
                                onClick={() => handleReviewWithdrawal(w.id, 'PAID')}
                              >
                                Mark Paid
                              </button>
                              <button
                                type="button"
                                className="btn-cancel"
                                style={{ padding: '4px 10px', fontSize: '12px' }}
                                onClick={() => handleReviewWithdrawal(w.id, 'REJECTED')}
                              >
                                Reject
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ENROLLED WORKERS TABLE */}
          <div className="table-card">
            <div style={{ padding: '14px 18px', borderBottom: '1px solid #E2E8F0', fontWeight: 700 }}>
              Worker SIP Enrollments
            </div>
            <div className="table-responsive">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Worker</th>
                    <th>Agent</th>
                    <th>Deposited</th>
                    <th>Carry-Forward Due</th>
                    <th>Months</th>
                    <th>Interest</th>
                    <th>Lock Until</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(adminData?.enrollments || []).length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', padding: '24px', color: '#64748B' }}>
                        No workers enrolled in SIP yet.
                      </td>
                    </tr>
                  ) : (
                    adminData.enrollments.map((enr: any) => (
                      <tr key={enr.id}>
                        <td>{enr.worker?.name} ({enr.worker?.employeeCode})</td>
                        <td>{enr.worker?.assignedAgent?.name || 'Direct (Super Agent)'}</td>
                        <td style={{ fontWeight: 700 }}>₹{enr.totalDeposited.toLocaleString('en-IN')}</td>
                        <td style={{ color: enr.carryForwardDue > 0 ? '#DC2626' : '#64748B' }}>
                          ₹{enr.carryForwardDue.toLocaleString('en-IN')}
                        </td>
                        <td>{enr.paidMonths} / {enr.tenureMonths}</td>
                        <td>{enr.interestPercent}% (+₹{enr.accruedInterest.toLocaleString('en-IN')})</td>
                        <td>{new Date(enr.lockUntilDate).toLocaleDateString('en-IN')}</td>
                        <td><StatusBadge status={enr.status} size="sm" /></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

