'use client';

import React, { useState } from 'react';
import {
  Coins,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Edit3,
  SlidersHorizontal,
  Save,
  X,
  Sparkles,
  Info,
  TrendingUp,
  ShieldCheck,
  Search,
  Check,
  Zap,
  ArrowRight,
  Layers,
  HeartPulse,
} from 'lucide-react';
import { IncentiveRuleItem } from '@/lib/incentive-rules';

export default function IncentiveRatesClient({
  initialRules,
}: {
  initialRules: IncentiveRuleItem[];
}) {
  const [rules, setRules] = useState<IncentiveRuleItem[]>(initialRules);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [editingRule, setEditingRule] = useState<IncentiveRuleItem | null>(null);
  const [editAmount, setEditAmount] = useState<number>(50);
  const [editIsActive, setEditIsActive] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Live Calculator State
  const [calcRoutine, setCalcRoutine] = useState(true);
  const [calcPregnant, setCalcPregnant] = useState(true);
  const [calcVaccine, setCalcVaccine] = useState(false);
  const [calcMalnutrition, setCalcMalnutrition] = useState(false);
  const [calcHighRisk, setCalcHighRisk] = useState(false);
  const [calcAbha, setCalcAbha] = useState(true);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const categories = ['ALL', ...Array.from(new Set(rules.map((r) => r.category)))];

  const filteredRules = rules.filter((r) => {
    const matchesSearch =
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      r.description.toLowerCase().includes(search.toLowerCase()) ||
      r.category.toLowerCase().includes(search.toLowerCase()) ||
      r.code.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = selectedCategory === 'ALL' || r.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const baseRule = rules.find((r) => r.code === 'BASE_ROUTINE_VISIT');
  const baseRate = baseRule ? baseRule.amount : 50;
  const maxPossible = rules
    .filter((r) => r.isActive)
    .reduce((sum, r) => sum + r.amount, 0);

  // Live calculation map
  const ruleMap = new Map(rules.map((r) => [r.code, r]));
  const calcTotal =
    (calcRoutine ? ruleMap.get('BASE_ROUTINE_VISIT')?.amount ?? 50 : 0) +
    (calcPregnant ? ruleMap.get('MATERNAL_ANC_VISIT')?.amount ?? 35 : 0) +
    (calcVaccine ? ruleMap.get('CHILD_IMMUNIZATION')?.amount ?? 25 : 0) +
    (calcMalnutrition ? ruleMap.get('CHILD_MALNUTRITION')?.amount ?? 20 : 0) +
    (calcHighRisk ? ruleMap.get('HIGH_RISK_CLINICAL')?.amount ?? 30 : 0) +
    (calcAbha ? ruleMap.get('ABHA_VERIFICATION_BONUS')?.amount ?? 15 : 0);

  const selectedCount = [
    calcRoutine,
    calcPregnant,
    calcVaccine,
    calcMalnutrition,
    calcHighRisk,
    calcAbha,
  ].filter(Boolean).length;

  const handleStartEdit = (rule: IncentiveRuleItem) => {
    setEditingRule(rule);
    setEditAmount(rule.amount);
    setEditIsActive(rule.isActive);
  };

  const handleSaveEdit = async () => {
    if (!editingRule) return;
    setIsSaving(true);
    try {
      const res = await fetch('/api/admin/incentive-rules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: editingRule.code,
          amount: Number(editAmount),
          isActive: editIsActive,
          updatedBy: 'Medical Officer Admin',
        }),
      });

      const data = await res.json();
      if (data.success && Array.isArray(data.rules)) {
        setRules(data.rules);
        showToast(`Rule updated: ${editingRule.name} set to ₹${Number(editAmount).toFixed(2)}`);
        setEditingRule(null);
      } else {
        alert(data.error || 'Failed to save rule.');
      }
    } catch (err: any) {
      alert('Error updating rule: ' + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetDefaults = async () => {
    if (
      !confirm(
        'Are you sure you want to reset all rates to official National Health Mission (NHM) standards?'
      )
    ) {
      return;
    }
    setIsSaving(true);
    try {
      const res = await fetch('/api/admin/incentive-rules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'RESET_DEFAULT' }),
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.rules)) {
        setRules(data.rules);
        showToast('All rates reset to official NHM government defaults.');
      }
    } catch (err: any) {
      alert('Failed to reset: ' + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const getCategoryTheme = (cat: string) => {
    if (cat.includes('Core')) return { bg: '#E0F2FE', text: '#0284C7', border: '#BAE6FD' };
    if (cat.includes('Maternal')) return { bg: '#FCE7F3', text: '#DB2777', border: '#FBCFE8' };
    if (cat.includes('Nutrition')) return { bg: '#FEF3C7', text: '#D97706', border: '#FDE68A' };
    if (cat.includes('Clinical')) return { bg: '#FEE2E2', text: '#DC2626', border: '#FECACA' };
    if (cat.includes('Epidemic')) return { bg: '#EDE9FE', text: '#7C3AED', border: '#DDD6FE' };
    if (cat.includes('Chronic')) return { bg: '#ECFDF5', text: '#059669', border: '#A7F3D0' };
    return { bg: '#EEF2FF', text: '#4F46E5', border: '#E0E7FF' };
  };

  return (
    <>
      {/* Toast Notification */}
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            top: '24px',
            right: '28px',
            zIndex: 99999,
            backgroundColor: '#0F172A',
            border: '1px solid #10B981',
            borderRadius: '12px',
            padding: '14px 22px',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.35)',
            animation: 'fadeIn 0.2s ease',
          }}
        >
          <div
            style={{
              width: '26px',
              height: '26px',
              borderRadius: '50%',
              background: '#064E3B',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Check size={16} color="#34D399" />
          </div>
          <span style={{ fontSize: '13.5px', fontWeight: 700 }}>{toastMessage}</span>
        </div>
      )}

      {/* Top Metric Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
          gap: '16px',
          marginBottom: '28px',
        }}
      >
        <div className="card" style={{ padding: '20px 22px', border: '1px solid var(--border-light)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span
              style={{
                fontSize: '11.5px',
                color: 'var(--text-muted)',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
              }}
            >
              Active Rate Rules
            </span>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                background: '#E0F2FE',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Coins size={18} color="#0284C7" />
            </div>
          </div>
          <div style={{ fontSize: '30px', fontWeight: 800, color: 'var(--text-heading)', marginTop: '8px' }}>
            {rules.filter((r) => r.isActive).length}{' '}
            <span style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-muted)' }}>
              / {rules.length} configured
            </span>
          </div>
          <div
            style={{
              fontSize: '12px',
              color: '#059669',
              marginTop: '6px',
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              fontWeight: 600,
            }}
          >
            <CheckCircle2 size={13} /> Syncs to all ASHA field visits
          </div>
        </div>

        <div className="card" style={{ padding: '20px 22px', border: '1px solid var(--border-light)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span
              style={{
                fontSize: '11.5px',
                color: 'var(--text-muted)',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
              }}
            >
              Base Routine Visit Rate
            </span>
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
              <TrendingUp size={18} color="#059669" />
            </div>
          </div>
          <div style={{ fontSize: '30px', fontWeight: 800, color: '#059669', marginTop: '8px' }}>
            ₹{baseRate.toFixed(2)}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '6px' }}>
            Guaranteed baseline per verified physical survey
          </div>
        </div>

        <div className="card" style={{ padding: '20px 22px', border: '1px solid var(--border-light)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span
              style={{
                fontSize: '11.5px',
                color: 'var(--text-muted)',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
              }}
            >
              Max Potential Per Visit
            </span>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                background: '#EDE9FE',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Sparkles size={18} color="#7C3AED" />
            </div>
          </div>
          <div style={{ fontSize: '30px', fontWeight: 800, color: '#7C3AED', marginTop: '8px' }}>
            ₹{maxPossible.toFixed(2)}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '6px' }}>
            Multi-condition visit with all bonuses applied
          </div>
        </div>

        <div className="card" style={{ padding: '20px 22px', border: '1px solid var(--border-light)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span
              style={{
                fontSize: '11.5px',
                color: 'var(--text-muted)',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
              }}
            >
              Guideline Standards
            </span>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                background: '#FEF3C7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ShieldCheck size={18} color="#D97706" />
            </div>
          </div>
          <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-heading)', marginTop: '12px' }}>
            National Health Mission
          </div>
          <div style={{ fontSize: '12px', color: '#D97706', marginTop: '6px', fontWeight: 600 }}>
            Official NHM task-based framework active
          </div>
        </div>
      </div>

      {/* Main Content Layout: Rules List + Live Calculator */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) 390px',
          gap: '24px',
          alignItems: 'start',
        }}
      >
        {/* Left Side: Filter and Rules Cards */}
        <div>
          {/* Controls Bar */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
              flexWrap: 'wrap',
              marginBottom: '18px',
            }}
          >
            <div style={{ position: 'relative', flex: 1, minWidth: '220px', maxWidth: '360px' }}>
              <Search
                size={16}
                style={{
                  position: 'absolute',
                  left: '14px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                }}
              />
              <input
                type="text"
                className="input-field"
                placeholder="Search rule name or category..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ paddingLeft: '38px', fontSize: '13px' }}
              />
            </div>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
              <select
                className="input-field"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                style={{ fontSize: '12.5px', padding: '8px 14px', width: 'auto' }}
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c === 'ALL' ? 'All Categories' : c}
                  </option>
                ))}
              </select>

              <button
                className="btn btn-secondary"
                onClick={handleResetDefaults}
                disabled={isSaving}
                style={{ fontSize: '12px', padding: '8px 14px', gap: '6px' }}
                title="Reset all categories to official NHM government rates"
              >
                <RotateCcw size={13} /> Reset to NHM Defaults
              </button>
            </div>
          </div>

          {/* Pricing Rules Grid */}
          <div style={{ display: 'grid', gap: '14px' }}>
            {filteredRules.map((rule) => {
              const theme = getCategoryTheme(rule.category);

              return (
                <div
                  key={rule.code}
                  className="card"
                  style={{
                    padding: '20px 24px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '16px',
                    flexWrap: 'wrap',
                    opacity: rule.isActive ? 1 : 0.65,
                    border: '1px solid var(--border-light)',
                    background: '#FFFFFF',
                    transition: 'box-shadow 0.2s ease, border-color 0.2s ease',
                  }}
                >
                  <div style={{ flex: 1, minWidth: '240px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 800,
                          padding: '3px 10px',
                          borderRadius: '6px',
                          backgroundColor: theme.bg,
                          color: theme.text,
                          border: `1px solid ${theme.border}`,
                          textTransform: 'uppercase',
                          letterSpacing: '0.3px',
                        }}
                      >
                        {rule.category}
                      </span>
                      <span
                        style={{
                          fontSize: '11.5px',
                          color: 'var(--text-muted)',
                          fontFamily: 'var(--font-mono)',
                          fontWeight: 600,
                        }}
                      >
                        {rule.code}
                      </span>
                      {!rule.isActive && (
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: '4px',
                            background: '#FEE2E2',
                            color: '#DC2626',
                          }}
                        >
                          Inactive
                        </span>
                      )}
                    </div>

                    <h3
                      style={{
                        fontSize: '16px',
                        fontWeight: 800,
                        color: 'var(--text-heading)',
                        margin: '0 0 4px 0',
                      }}
                    >
                      {rule.name}
                    </h3>
                    <p
                      style={{
                        fontSize: '12.5px',
                        color: 'var(--text-muted)',
                        margin: 0,
                        lineHeight: 1.5,
                      }}
                    >
                      {rule.description}
                    </p>
                  </div>

                  {/* Price & Action */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '22px' }}>
                    <div style={{ textAlign: 'right' }}>
                      <div
                        style={{
                          fontSize: '25px',
                          fontWeight: 900,
                          color: rule.isActive ? '#059669' : 'var(--text-muted)',
                        }}
                      >
                        ₹{rule.amount.toFixed(2)}
                      </div>
                      <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', fontWeight: 500 }}>
                        {rule.unit}
                      </div>
                    </div>

                    <button
                      className="btn btn-secondary"
                      onClick={() => handleStartEdit(rule)}
                      style={{
                        padding: '8px 16px',
                        fontSize: '12.5px',
                        gap: '7px',
                        fontWeight: 700,
                      }}
                    >
                      <Edit3 size={14} /> Edit Rate
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Side: Live Dynamic Visit Calculator (Redesigned Executive Card) */}
        <div style={{ position: 'sticky', top: '24px' }}>
          <div
            className="card"
            style={{
              padding: '24px',
              border: '1px solid #E2E8F0',
              background: '#FFFFFF',
              boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.08), 0 8px 10px -6px rgba(15, 23, 42, 0.04)',
              borderRadius: '16px',
            }}
          >
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
              <div
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  background: '#ECFDF5',
                  border: '1px solid #A7F3D0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Zap size={20} color="#059669" />
              </div>
              <div>
                <h3 style={{ fontSize: '16.5px', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                  Live Visit Payout Simulator
                </h3>
                <span style={{ fontSize: '11.5px', color: '#64748B', fontWeight: 500 }}>
                  Dynamic compounding calculator
                </span>
              </div>
            </div>

            <p style={{ fontSize: '12.5px', color: '#64748B', marginBottom: '18px', lineHeight: 1.5 }}>
              Check conditions fulfilled during a doorstep visit to see how configured rates calculate the worker's total incentive:
            </p>

            {/* Interactive Checklist */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '22px' }}>
              {/* Routine Survey */}
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  border: calcRoutine ? '1.5px solid #10B981' : '1px solid #E2E8F0',
                  background: calcRoutine ? '#F0FDF4' : '#FFFFFF',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  boxShadow: calcRoutine ? '0 2px 6px rgba(16, 185, 129, 0.1)' : 'none',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '11px' }}>
                  <input
                    type="checkbox"
                    checked={calcRoutine}
                    onChange={(e) => setCalcRoutine(e.target.checked)}
                    style={{ width: '18px', height: '18px', accentColor: '#059669', cursor: 'pointer' }}
                  />
                  <div>
                    <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#0F172A' }}>
                      Base Routine Survey
                    </div>
                    <div style={{ fontSize: '11px', color: '#64748B' }}>
                      Door-to-door physical verification
                    </div>
                  </div>
                </div>
                <span
                  style={{
                    fontSize: '13px',
                    fontWeight: 800,
                    padding: '4px 9px',
                    borderRadius: '6px',
                    background: calcRoutine ? '#DCFCE7' : '#F1F5F9',
                    color: calcRoutine ? '#15803D' : '#64748B',
                  }}
                >
                  +₹{(ruleMap.get('BASE_ROUTINE_VISIT')?.amount ?? 50).toFixed(0)}
                </span>
              </label>

              {/* Pregnant Mother */}
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  border: calcPregnant ? '1.5px solid #F472B6' : '1px solid #E2E8F0',
                  background: calcPregnant ? '#FDF2F8' : '#FFFFFF',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  boxShadow: calcPregnant ? '0 2px 6px rgba(244, 114, 182, 0.1)' : 'none',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '11px' }}>
                  <input
                    type="checkbox"
                    checked={calcPregnant}
                    onChange={(e) => setCalcPregnant(e.target.checked)}
                    style={{ width: '18px', height: '18px', accentColor: '#DB2777', cursor: 'pointer' }}
                  />
                  <div>
                    <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#0F172A' }}>
                      Pregnant Mother (ANC)
                    </div>
                    <div style={{ fontSize: '11px', color: '#64748B' }}>
                      Trimester vitals & high-risk check
                    </div>
                  </div>
                </div>
                <span
                  style={{
                    fontSize: '13px',
                    fontWeight: 800,
                    padding: '4px 9px',
                    borderRadius: '6px',
                    background: calcPregnant ? '#FCE7F3' : '#F1F5F9',
                    color: calcPregnant ? '#BE185D' : '#64748B',
                  }}
                >
                  +₹{(ruleMap.get('MATERNAL_ANC_VISIT')?.amount ?? 35).toFixed(0)}
                </span>
              </label>

              {/* Child Vaccine */}
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  border: calcVaccine ? '1.5px solid #38BDF8' : '1px solid #E2E8F0',
                  background: calcVaccine ? '#F0F9FF' : '#FFFFFF',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  boxShadow: calcVaccine ? '0 2px 6px rgba(56, 189, 248, 0.1)' : 'none',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '11px' }}>
                  <input
                    type="checkbox"
                    checked={calcVaccine}
                    onChange={(e) => setCalcVaccine(e.target.checked)}
                    style={{ width: '18px', height: '18px', accentColor: '#0284C7', cursor: 'pointer' }}
                  />
                  <div>
                    <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#0F172A' }}>
                      Overdue Child Vaccine
                    </div>
                    <div style={{ fontSize: '11px', color: '#64748B' }}>
                      Immunization follow-up & counseling
                    </div>
                  </div>
                </div>
                <span
                  style={{
                    fontSize: '13px',
                    fontWeight: 800,
                    padding: '4px 9px',
                    borderRadius: '6px',
                    background: calcVaccine ? '#E0F2FE' : '#F1F5F9',
                    color: calcVaccine ? '#0369A1' : '#64748B',
                  }}
                >
                  +₹{(ruleMap.get('CHILD_IMMUNIZATION')?.amount ?? 25).toFixed(0)}
                </span>
              </label>

              {/* Malnutrition */}
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  border: calcMalnutrition ? '1.5px solid #FBBF24' : '1px solid #E2E8F0',
                  background: calcMalnutrition ? '#FFFBEB' : '#FFFFFF',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  boxShadow: calcMalnutrition ? '0 2px 6px rgba(251, 191, 36, 0.1)' : 'none',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '11px' }}>
                  <input
                    type="checkbox"
                    checked={calcMalnutrition}
                    onChange={(e) => setCalcMalnutrition(e.target.checked)}
                    style={{ width: '18px', height: '18px', accentColor: '#D97706', cursor: 'pointer' }}
                  />
                  <div>
                    <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#0F172A' }}>
                      Child Malnutrition (SAM)
                    </div>
                    <div style={{ fontSize: '11px', color: '#64748B' }}>
                      MUAC tape & nutritional referral
                    </div>
                  </div>
                </div>
                <span
                  style={{
                    fontSize: '13px',
                    fontWeight: 800,
                    padding: '4px 9px',
                    borderRadius: '6px',
                    background: calcMalnutrition ? '#FEF3C7' : '#F1F5F9',
                    color: calcMalnutrition ? '#B45309' : '#64748B',
                  }}
                >
                  +₹{(ruleMap.get('CHILD_MALNUTRITION')?.amount ?? 20).toFixed(0)}
                </span>
              </label>

              {/* High-Risk Clinical Triage */}
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  border: calcHighRisk ? '1.5px solid #F87171' : '1px solid #E2E8F0',
                  background: calcHighRisk ? '#FEF2F2' : '#FFFFFF',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  boxShadow: calcHighRisk ? '0 2px 6px rgba(248, 113, 113, 0.1)' : 'none',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '11px' }}>
                  <input
                    type="checkbox"
                    checked={calcHighRisk}
                    onChange={(e) => setCalcHighRisk(e.target.checked)}
                    style={{ width: '18px', height: '18px', accentColor: '#DC2626', cursor: 'pointer' }}
                  />
                  <div>
                    <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#0F172A' }}>
                      High-Risk / Fever Triage
                    </div>
                    <div style={{ fontSize: '11px', color: '#64748B' }}>
                      Fever & emergency tele-escalation
                    </div>
                  </div>
                </div>
                <span
                  style={{
                    fontSize: '13px',
                    fontWeight: 800,
                    padding: '4px 9px',
                    borderRadius: '6px',
                    background: calcHighRisk ? '#FEE2E2' : '#F1F5F9',
                    color: calcHighRisk ? '#B91C1C' : '#64748B',
                  }}
                >
                  +₹{(ruleMap.get('HIGH_RISK_CLINICAL')?.amount ?? 30).toFixed(0)}
                </span>
              </label>

              {/* ABDM ABHA Verification */}
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  border: calcAbha ? '1.5px solid #C084FC' : '1px solid #E2E8F0',
                  background: calcAbha ? '#FAF5FF' : '#FFFFFF',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  boxShadow: calcAbha ? '0 2px 6px rgba(192, 132, 252, 0.1)' : 'none',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '11px' }}>
                  <input
                    type="checkbox"
                    checked={calcAbha}
                    onChange={(e) => setCalcAbha(e.target.checked)}
                    style={{ width: '18px', height: '18px', accentColor: '#7C3AED', cursor: 'pointer' }}
                  />
                  <div>
                    <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#0F172A' }}>
                      ABDM ABHA Verification
                    </div>
                    <div style={{ fontSize: '11px', color: '#64748B' }}>
                      Instant Ayushman Bharat ID sync
                    </div>
                  </div>
                </div>
                <span
                  style={{
                    fontSize: '13px',
                    fontWeight: 800,
                    padding: '4px 9px',
                    borderRadius: '6px',
                    background: calcAbha ? '#EDE9FE' : '#F1F5F9',
                    color: calcAbha ? '#6D28D9' : '#64748B',
                  }}
                >
                  +₹{(ruleMap.get('ABHA_VERIFICATION_BONUS')?.amount ?? 15).toFixed(0)}
                </span>
              </label>
            </div>

            {/* Total Simulation Box (FinTech Executive Emerald Gradient) */}
            <div
              style={{
                background: 'linear-gradient(135deg, #0F766E 0%, #064E3B 100%)',
                borderRadius: '14px',
                padding: '20px 22px',
                textAlign: 'center',
                color: '#FFFFFF',
                boxShadow: '0 12px 24px -6px rgba(15, 118, 110, 0.45)',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  top: '-20px',
                  right: '-20px',
                  width: '90px',
                  height: '90px',
                  borderRadius: '50%',
                  background: 'rgba(255, 255, 255, 0.08)',
                  pointerEvents: 'none',
                }}
              />
              <div
                style={{
                  fontSize: '11px',
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                  fontWeight: 800,
                  color: '#99F6E4',
                  marginBottom: '4px',
                }}
              >
                Estimated ASHA Payout For This Visit
              </div>
              <div
                style={{
                  fontSize: '40px',
                  fontWeight: 900,
                  color: '#FFFFFF',
                  margin: '4px 0 8px 0',
                  letterSpacing: '-1px',
                  textShadow: '0 2px 10px rgba(0, 0, 0, 0.2)',
                }}
              >
                ₹{calcTotal.toFixed(2)}
              </div>
              <div
                style={{
                  display: 'inline-block',
                  backgroundColor: 'rgba(255, 255, 255, 0.16)',
                  padding: '3px 12px',
                  borderRadius: '20px',
                  fontSize: '11px',
                  fontWeight: 700,
                  color: '#FFFFFF',
                  marginBottom: '10px',
                }}
              >
                {selectedCount} of 6 Condition Rates Applied
              </div>
              <div
                style={{
                  fontSize: '11px',
                  color: '#CCFBF1',
                  fontWeight: 500,
                  lineHeight: 1.4,
                }}
              >
                Auto-calculated & audited in Step 3 Completed Visits
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Rate Modal (Executive Light Design) */}
      {editingRule && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(5px)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
          onClick={() => setEditingRule(null)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              maxWidth: '520px',
              width: '100%',
              borderRadius: '20px',
              padding: '28px 32px',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(226, 232, 240, 0.8)',
              position: 'relative',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '20px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: '12px',
                    background: '#ECFDF5',
                    border: '1px solid #A7F3D0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Edit3 size={20} color="#059669" />
                </div>
                <div>
                  <h3
                    style={{
                      fontSize: '18px',
                      fontWeight: 800,
                      color: '#0F172A',
                      margin: 0,
                    }}
                  >
                    Adjust Category Incentive Rate
                  </h3>
                  <div style={{ fontSize: '12px', color: '#64748B', fontWeight: 600, marginTop: '2px' }}>
                    Category:{' '}
                    <span style={{ color: '#0F766E', fontWeight: 700 }}>
                      {editingRule.category}
                    </span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setEditingRule(null)}
                style={{
                  background: '#F1F5F9',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#64748B',
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'background 0.15s ease',
                }}
                title="Close"
              >
                <X size={16} />
              </button>
            </div>

            {/* Rule Details Summary Card */}
            <div
              style={{
                background: '#F8FAFC',
                padding: '16px',
                borderRadius: '12px',
                border: '1px solid #E2E8F0',
                marginBottom: '22px',
              }}
            >
              <div
                style={{
                  fontSize: '11px',
                  color: '#64748B',
                  textTransform: 'uppercase',
                  fontWeight: 800,
                  letterSpacing: '0.5px',
                }}
              >
                Rule Name
              </div>
              <div
                style={{
                  fontSize: '16px',
                  fontWeight: 800,
                  color: '#0F172A',
                  marginTop: '2px',
                }}
              >
                {editingRule.name}
              </div>
              <div
                style={{
                  fontSize: '12.5px',
                  color: '#64748B',
                  marginTop: '6px',
                  lineHeight: 1.5,
                }}
              >
                {editingRule.description}
              </div>
            </div>

            {/* Incentive Amount Input */}
            <div style={{ marginBottom: '20px' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '8px',
                }}
              >
                <label
                  style={{
                    fontSize: '13px',
                    color: '#0F172A',
                    fontWeight: 700,
                  }}
                >
                  Incentive Amount (₹ Rupees)
                </label>
                <span style={{ fontSize: '11.5px', color: '#64748B', fontWeight: 600 }}>
                  Current: ₹{editingRule.amount.toFixed(2)}
                </span>
              </div>

              {/* Styled Input Box with High-Contrast Currency Badge */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  borderRadius: '12px',
                  border: '2px solid #CBD5E1',
                  background: '#FFFFFF',
                  overflow: 'hidden',
                  transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
                }}
              >
                <div
                  style={{
                    padding: '14px 18px',
                    background: '#F1F5F9',
                    borderRight: '1px solid #CBD5E1',
                    fontSize: '22px',
                    fontWeight: 900,
                    color: '#0F766E',
                    userSelect: 'none',
                  }}
                >
                  ₹
                </div>
                <input
                  type="number"
                  step="5"
                  min="0"
                  max="5000"
                  value={editAmount}
                  onChange={(e) => setEditAmount(parseFloat(e.target.value) || 0)}
                  style={{
                    flex: 1,
                    padding: '14px 18px',
                    fontSize: '26px',
                    fontWeight: 900,
                    color: '#0F172A',
                    backgroundColor: '#FFFFFF',
                    border: 'none',
                    outline: 'none',
                    letterSpacing: '-0.5px',
                  }}
                  autoFocus
                />
              </div>

              {/* Quick Increment Preset Pills */}
              <div
                style={{
                  display: 'flex',
                  gap: '8px',
                  marginTop: '10px',
                  flexWrap: 'wrap',
                }}
              >
                {[10, 20, 25, 50, 75, 100].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setEditAmount(val)}
                    style={{
                      padding: '5px 11px',
                      borderRadius: '8px',
                      border: editAmount === val ? '1.5px solid #0F766E' : '1px solid #E2E8F0',
                      background: editAmount === val ? '#ECFDF5' : '#F8FAFC',
                      color: editAmount === val ? '#0F766E' : '#475569',
                      fontSize: '11.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    ₹{val}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setEditAmount((prev) => Math.max(0, prev + 10))}
                  style={{
                    padding: '5px 11px',
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    background: '#F8FAFC',
                    color: '#059669',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  +₹10
                </button>
              </div>

              <div style={{ fontSize: '11.5px', color: '#64748B', marginTop: '10px' }}>
                Unit: <strong style={{ color: '#0F172A' }}>{editingRule.unit}</strong>. Changes apply immediately across all future & pending visits.
              </div>
            </div>

            {/* Active Status Checkbox Box */}
            <div
              style={{
                marginBottom: '26px',
                padding: '14px 16px',
                borderRadius: '12px',
                background: editIsActive ? '#F0FDF4' : '#F8FAFC',
                border: editIsActive ? '1px solid #86EFAC' : '1px solid #E2E8F0',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                cursor: 'pointer',
              }}
              onClick={() => setEditIsActive(!editIsActive)}
            >
              <input
                type="checkbox"
                id="activeToggle"
                checked={editIsActive}
                onChange={(e) => setEditIsActive(e.target.checked)}
                style={{ width: '18px', height: '18px', accentColor: '#059669', cursor: 'pointer' }}
                onClick={(e) => e.stopPropagation()}
              />
              <div>
                <label
                  htmlFor="activeToggle"
                  style={{
                    fontSize: '13.5px',
                    color: '#0F172A',
                    cursor: 'pointer',
                    fontWeight: 700,
                    display: 'block',
                  }}
                >
                  Rule is Active (Workers receive this incentive)
                </label>
                <span style={{ fontSize: '11px', color: '#64748B' }}>
                  If disabled, this bonus will not be credited during visit payout calculations.
                </span>
              </div>
            </div>

            {/* Footer Buttons */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <button
                className="btn btn-secondary"
                onClick={() => setEditingRule(null)}
                disabled={isSaving}
                style={{
                  padding: '10px 20px',
                  fontSize: '13.5px',
                  fontWeight: 600,
                  borderRadius: '10px',
                }}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleSaveEdit}
                disabled={isSaving}
                style={{
                  padding: '10px 22px',
                  fontSize: '13.5px',
                  fontWeight: 700,
                  borderRadius: '10px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: 'linear-gradient(135deg, #0F766E 0%, #0D9488 100%)',
                  boxShadow: '0 4px 12px rgba(15, 118, 110, 0.25)',
                }}
              >
                <Save size={16} /> {isSaving ? 'Saving...' : 'Save Pricing Rule'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
