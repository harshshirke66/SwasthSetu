'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Users,
  Search,
  MapPin,
  Phone,
  Baby,
  AlertTriangle,
  HeartPulse,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  CalendarCheck2,
  ShieldCheck,
  User,
  Activity,
  Trash2,
} from 'lucide-react';
import { CitizenData } from '@/lib/data-service';

export default function CitizensClient({ initialCitizens }: { initialCitizens: CitizenData[] }) {
  const [citizens, setCitizens] = useState<CitizenData[]>(initialCitizens);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'ALL' | 'PREGNANT' | 'HIGH_RISK' | 'BOOKINGS'>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(initialCitizens[0]?.id || null);

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const handleDeleteCitizen = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to permanently delete ${name}'s household and family records?`)) {
      return;
    }
    try {
      const res = await fetch(`/api/admin/citizens/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setCitizens((prev) => prev.filter((c) => c.id !== id));
      } else {
        alert(data.error || 'Failed to delete record.');
      }
    } catch (err: any) {
      alert('Error deleting record: ' + err.message);
    }
  };

  const totalCitizens = citizens.length;
  const totalFamilyMembers = citizens.reduce((acc, c) => acc + c.totalFamilyCount, 0);
  const totalPregnant = citizens.reduce((acc, c) => acc + c.pregnantCount, 0);
  const totalHighRisk = citizens.reduce((acc, c) => acc + c.highRiskCount, 0);

  const filteredCitizens = citizens.filter((c) => {
    const matchesSearch =
      c.fullName.toLowerCase().includes(search.toLowerCase()) ||
      c.phone.includes(search) ||
      c.village.toLowerCase().includes(search.toLowerCase()) ||
      c.serviceArea.toLowerCase().includes(search.toLowerCase()) ||
      c.familyMembers.some((f) => f.fullName.toLowerCase().includes(search.toLowerCase()));

    if (!matchesSearch) return false;

    if (filter === 'PREGNANT') return c.pregnantCount > 0;
    if (filter === 'HIGH_RISK') return c.highRiskCount > 0;
    if (filter === 'BOOKINGS') return c.totalBookingsCount > 0;
    return true;
  });

  return (
    <div>
      {/* KPI Stats Strip */}
      <div className="stats-grid" style={{ marginBottom: '28px' }}>
        <div className="stat-card">
          <div>
            <div className="stat-info-title">Registered Households</div>
            <div className="stat-info-value">{totalCitizens}</div>
            <div className="stat-info-sub" style={{ color: '#0F766E', fontWeight: 600 }}>
              Primary Citizen Accounts
            </div>
          </div>
          <div className="stat-icon-wrapper" style={{ background: '#E6F7F5', color: '#0F766E' }}>
            <Users size={24} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-info-title">Family Health Roster</div>
            <div className="stat-info-value">{totalFamilyMembers}</div>
            <div className="stat-info-sub">Children, Mothers & Elders</div>
          </div>
          <div className="stat-icon-wrapper" style={{ background: '#EFF6FF', color: '#2563EB' }}>
            <HeartPulse size={24} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-info-title">Expecting Mothers (ANC)</div>
            <div className="stat-info-value" style={{ color: '#EC4899' }}>
              {totalPregnant}
            </div>
            <div className="stat-info-sub" style={{ color: '#DB2777', fontWeight: 600 }}>
              Active maternal surveillance
            </div>
          </div>
          <div className="stat-icon-wrapper" style={{ background: '#FCE7F3', color: '#DB2777' }}>
            <Baby size={24} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-info-title">High-Risk Profiles</div>
            <div className="stat-info-value" style={{ color: '#EF4444' }}>
              {totalHighRisk}
            </div>
            <div className="stat-info-sub" style={{ color: '#DC2626', fontWeight: 600 }}>
              Priority ASHA doorstep review
            </div>
          </div>
          <div className="stat-icon-wrapper" style={{ background: '#FEE2E2', color: '#DC2626' }}>
            <AlertTriangle size={24} />
          </div>
        </div>
      </div>

      {/* Control Bar: Search & Filter Tabs */}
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
        {/* Search Field */}
        <div style={{ position: 'relative', width: '100%', maxWidth: '340px' }}>
          <Search
            size={16}
            color="#94A3B8"
            style={{ position: 'absolute', left: '12px', top: '12px' }}
          />
          <input
            type="text"
            placeholder="Search by citizen, phone, village, family..."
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

        {/* Filter Pills */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {(
            [
              { id: 'ALL', label: `All Households (${initialCitizens.length})` },
              { id: 'PREGNANT', label: `Expecting Mothers (${totalPregnant})` },
              { id: 'HIGH_RISK', label: `High-Risk (${totalHighRisk})` },
              { id: 'BOOKINGS', label: `Active Bookings` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setFilter(t.id)}
              style={{
                padding: '7px 14px',
                borderRadius: 'var(--radius-pill)',
                fontSize: '12.5px',
                fontWeight: 600,
                border: filter === t.id ? '1px solid var(--primary)' : '1px solid var(--border-light)',
                background: filter === t.id ? 'var(--primary)' : '#FFFFFF',
                color: filter === t.id ? '#FFFFFF' : 'var(--text-body)',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Citizens Household Cards List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {filteredCitizens.length === 0 ? (
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--border-light)',
              padding: '48px 24px',
              textAlign: 'center',
            }}
          >
            <Users size={36} color="#94A3B8" style={{ margin: '0 auto 12px auto' }} />
            <h3 style={{ fontSize: '15px', fontWeight: '700', color: 'var(--text-heading)' }}>
              No Citizens Matching Filter
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '4px' }}>
              Try adjusting your search term or filter parameters.
            </p>
          </div>
        ) : (
          filteredCitizens.map((citizen) => {
            const isExpanded = expandedId === citizen.id;

            return (
              <div
                key={citizen.id}
                style={{
                  background: '#FFFFFF',
                  borderRadius: 'var(--radius-lg)',
                  border: '1px solid var(--border-light)',
                  boxShadow: 'var(--shadow-sm)',
                  overflow: 'hidden',
                  transition: 'all 0.2s ease',
                }}
              >
                {/* Main Card Header */}
                <div
                  className="citizen-card-header"
                  style={{
                    padding: '18px 22px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    background: isExpanded ? '#FAFDFB' : '#FFFFFF',
                    borderBottom: isExpanded ? '1px solid var(--border-light)' : 'none',
                  }}
                  onClick={() => toggleExpand(citizen.id)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: 1 }}>
                    <div
                      style={{
                        width: '46px',
                        height: '46px',
                        borderRadius: 'var(--radius-md)',
                        background: 'linear-gradient(135deg, #0F766E 0%, #14B8A6 100%)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#FFFFFF',
                        fontWeight: '800',
                        fontSize: '16px',
                        flexShrink: 0,
                      }}
                    >
                      {citizen.fullName.slice(0, 2).toUpperCase()}
                    </div>

                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-heading)' }}>
                          {citizen.fullName}
                        </span>
                        <span
                          style={{
                            background: '#F1F5F9',
                            padding: '2px 8px',
                            borderRadius: '4px',
                            fontSize: '11px',
                            fontWeight: 600,
                            color: 'var(--text-muted)',
                          }}
                        >
                          Household Head
                        </span>

                        {citizen.pregnantCount > 0 && (
                          <span className="badge badge-info" style={{ background: '#FCE7F3', color: '#BE185D' }}>
                            <Baby size={11} /> {citizen.pregnantCount} Expecting
                          </span>
                        )}

                        {citizen.highRiskCount > 0 && (
                          <span className="badge badge-danger">
                            <AlertTriangle size={11} /> {citizen.highRiskCount} High-Risk
                          </span>
                        )}
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '16px',
                          marginTop: '5px',
                          flexWrap: 'wrap',
                          fontSize: '12.5px',
                          color: 'var(--text-muted)',
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Phone size={12} color="var(--primary)" />
                          {citizen.phone}
                        </span>

                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <MapPin size={12} color="var(--primary)" />
                          {citizen.address}, {citizen.village} ({citizen.serviceArea})
                        </span>

                        {citizen.emergencyContact && (
                          <span style={{ fontSize: '11.5px', color: '#B91C1C' }}>
                            SOS: {citizen.emergencyContact}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right Meta & Toggle */}
                  <div className="citizen-card-meta-right" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '14px', fontWeight: '800', color: 'var(--text-heading)' }}>
                        {citizen.totalFamilyCount} Members
                      </div>
                      <div style={{ fontSize: '11.5px', color: 'var(--primary)', fontWeight: 600 }}>
                        {citizen.totalBookingsCount} Doorstep Requests
                      </div>
                    </div>

                    <div
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '50%',
                        background: '#F1F5F9',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--text-muted)',
                      }}
                    >
                      {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </div>
                  </div>
                </div>

                {/* Expanded Family Health Roster */}
                {isExpanded && (
                  <div style={{ padding: '20px 22px', background: '#FFFFFF' }}>
                    {/* Geofence & Location Strip */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '10px 14px',
                        borderRadius: 'var(--radius-md)',
                        background: '#F0FDFA',
                        border: '1px solid #CCFBF1',
                        marginBottom: '18px',
                        flexWrap: 'wrap',
                        gap: '8px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <ShieldCheck size={16} color="var(--primary)" />
                        <span style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--primary-dark)' }}>
                          Verified Doorstep Location:
                        </span>
                        <span style={{ fontSize: '12px', fontFamily: 'var(--font-mono)', color: 'var(--primary)' }}>
                          {citizen.latitude && citizen.longitude
                            ? `${citizen.latitude.toFixed(4)}° N, ${citizen.longitude.toFixed(4)}° E`
                            : 'GPS Geotag Pending Verification'}
                        </span>
                      </div>

                      {citizen.latitude && citizen.longitude && (
                        <a
                          href={`https://maps.google.com/?q=${citizen.latitude},${citizen.longitude}`}
                          target="_blank"
                          rel="noreferrer"
                          style={{
                            fontSize: '11.5px',
                            fontWeight: 700,
                            color: 'var(--primary)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            textDecoration: 'none',
                          }}
                        >
                          Open in Google Maps <ExternalLink size={12} />
                        </a>
                      )}
                    </div>

                    {/* Family Members Table */}
                    <div style={{ marginBottom: '16px' }}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          marginBottom: '10px',
                        }}
                      >
                        <h4 style={{ fontSize: '13.5px', fontWeight: '800', color: 'var(--text-heading)' }}>
                          Household Family Members ({citizen.familyMembers.length})
                        </h4>

                        <div style={{ display: 'flex', gap: '8px' }}>
                          <Link
                            href="/requests"
                            className="btn btn-secondary"
                            style={{ padding: '4px 10px', fontSize: '11.5px' }}
                          >
                            <CalendarCheck2 size={12} /> View Health Requests
                          </Link>
                          <button
                            className="btn btn-secondary"
                            style={{ padding: '4px 10px', fontSize: '11.5px', color: '#DC2626' }}
                            onClick={() => handleDeleteCitizen(citizen.id, citizen.fullName)}
                          >
                            <Trash2 size={12} /> Delete Household
                          </button>
                        </div>
                      </div>

                      <div className="table-container" style={{ margin: 0 }}>
                        <table className="custom-table">
                          <thead>
                            <tr>
                              <th>Member Name</th>
                              <th>Relation</th>
                              <th>Age & Gender</th>
                              <th>ABHA Health ID</th>
                              <th>Blood Group</th>
                              <th>Clinical Status</th>
                              <th>Notes</th>
                            </tr>
                          </thead>
                          <tbody>
                            {citizen.familyMembers.map((member) => (
                              <tr key={member.id}>
                                <td style={{ fontWeight: '700', color: 'var(--text-heading)' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <User size={13} color="var(--primary)" />
                                    {member.fullName}
                                  </div>
                                </td>
                                <td>
                                  <span
                                    style={{
                                      background: '#F1F5F9',
                                      padding: '2px 8px',
                                      borderRadius: '4px',
                                      fontSize: '11px',
                                      fontWeight: 600,
                                      color: 'var(--text-body)',
                                    }}
                                  >
                                    {member.relationship}
                                  </span>
                                </td>
                                <td style={{ fontSize: '12px' }}>
                                  {member.age} yrs · {member.gender}
                                </td>
                                <td>
                                  {member.healthId ? (
                                    <span
                                      style={{
                                        fontFamily: 'var(--font-mono)',
                                        fontSize: '11px',
                                        color: 'var(--primary)',
                                        fontWeight: 600,
                                      }}
                                    >
                                      {member.healthId}
                                    </span>
                                  ) : (
                                    <span style={{ color: 'var(--text-faint)', fontSize: '11px' }}>
                                      Not generated
                                    </span>
                                  )}
                                </td>
                                <td style={{ fontSize: '12px', fontWeight: 600 }}>
                                  {member.bloodGroup || '—'}
                                </td>
                                <td>
                                  <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                                    {member.pregnant && (
                                      <span
                                        className="badge badge-info"
                                        style={{ background: '#FCE7F3', color: '#BE185D' }}
                                      >
                                        <Baby size={11} /> Expecting Mother
                                      </span>
                                    )}
                                    {member.highRisk && (
                                      <span className="badge badge-danger">
                                        <AlertTriangle size={11} /> High Risk
                                      </span>
                                    )}
                                    {!member.pregnant && !member.highRisk && (
                                      <span className="badge badge-success">
                                        <Activity size={11} /> Normal
                                      </span>
                                    )}
                                  </div>
                                </td>
                                <td style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                                  {member.notes || 'Routine household tracking'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
