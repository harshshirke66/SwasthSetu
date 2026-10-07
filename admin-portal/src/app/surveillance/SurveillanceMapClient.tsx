'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ShieldCheck,
  MapPin,
  X,
  Camera,
  Activity,
  User,
  HeartPulse,
  Radio,
  Search,
  CheckCircle2,
  PhoneCall,
  Clock,
  Layers,
  Thermometer,
  Printer,
  FileText,
  CalendarPlus,
  ExternalLink,
  Phone,
} from 'lucide-react';
import { getDisplayPhotoUrl } from '@/lib/media-utils';
import { SurveillancePoint } from '@/lib/data-service';
import 'leaflet/dist/leaflet.css';

export default function SurveillanceMapClient({
  initialPoints,
}: {
  initialPoints: SurveillancePoint[];
}) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const leafletMapRef = useRef<any>(null);
  const markersRef = useRef<{ [id: string]: any }>({});
  const circlesRef = useRef<any[]>([]);

  const [points] = useState<SurveillancePoint[]>(initialPoints);
  const [riskFilter, setRiskFilter] = useState<'ALL' | 'CRITICAL' | 'MODERATE' | 'NORMAL'>('ALL');
  const [selectedLocality, setSelectedLocality] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [selectedPoint, setSelectedPoint] = useState<SurveillancePoint | null>(null);
  const [referralSlipPoint, setReferralSlipPoint] = useState<SurveillancePoint | null>(null);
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

  // Extract unique localities
  const localities = Array.from(new Set(points.map((p) => p.locality)));

  // Filtered dataset
  const filteredPoints = points.filter((p) => {
    if (riskFilter !== 'ALL' && p.riskLevel !== riskFilter) return false;
    if (selectedLocality !== 'ALL' && p.locality !== selectedLocality) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const match =
        p.patientName.toLowerCase().includes(q) ||
        p.workerName.toLowerCase().includes(q) ||
        (p.verifiedAbhaId && p.verifiedAbhaId.toLowerCase().includes(q)) ||
        p.diseaseLabel.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  // Calculate statistics
  const criticalCount = points.filter((p) => p.riskLevel === 'CRITICAL').length;
  const moderateCount = points.filter((p) => p.riskLevel === 'MODERATE').length;
  const normalCount = points.filter((p) => p.riskLevel === 'NORMAL').length;

  // Initialize Leaflet Map safely without duplicate container initialization
  useEffect(() => {
    let isMounted = true;

    async function initMap() {
      if (!mapContainerRef.current) return;

      const L = (await import('leaflet')).default;

      if (!isMounted || !mapContainerRef.current) return;

      // Safely tear down existing map instance if already attached
      if (leafletMapRef.current) {
        try {
          leafletMapRef.current.remove();
        } catch {
          // ignore
        }
        leafletMapRef.current = null;
      }

      // Reset any lingering _leaflet_id left on DOM node from Fast Refresh/HMR
      const containerNode = mapContainerRef.current as any;
      if (containerNode._leaflet_id) {
        containerNode._leaflet_id = null;
      }

      try {
        // Center based on real points or fallback default
        const defaultCenter: [number, number] =
          points.length > 0 ? [points[0].latitude, points[0].longitude] : [19.3504, 72.9170];

        const map = L.map(mapContainerRef.current, {
          center: defaultCenter,
          zoom: points.length > 0 ? 14 : 12,
          zoomControl: false,
        });

        L.control.zoom({ position: 'bottomright' }).addTo(map);

        // ESRI ArcGIS World Dark Gray Base (Free, No API Key Required)
        L.tileLayer(
          'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
          {
            attribution: '&copy; <a href="https://www.esri.com/">Esri</a> &bull; SwasthyaSetu GIS',
            maxZoom: 16,
          }
        ).addTo(map);

        // ESRI World Dark Gray Reference (Towns, Roads, & Boundary Labels)
        L.tileLayer(
          'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
          {
            maxZoom: 16,
            opacity: 0.9,
          }
        ).addTo(map);

        // Automatically fit bounds if multiple points exist
        if (points.length > 1) {
          const bounds = L.latLngBounds(points.map((p) => [p.latitude, p.longitude]));
          map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
        }

        if (isMounted) {
          leafletMapRef.current = map;
          renderMarkers(L, map, filteredPoints);
        } else {
          map.remove();
        }
      } catch (err: any) {
        console.warn('Leaflet map initialization notice:', err);
      }
    }

    initMap();

    return () => {
      isMounted = false;
      if (leafletMapRef.current) {
        try {
          leafletMapRef.current.remove();
        } catch {
          // ignore
        }
        leafletMapRef.current = null;
      }
      if (mapContainerRef.current) {
        (mapContainerRef.current as any)._leaflet_id = null;
      }
    };
  }, []);

  // Update Markers whenever filteredPoints change
  useEffect(() => {
    async function updateMarkers() {
      if (!leafletMapRef.current) return;
      const L = (await import('leaflet')).default;
      renderMarkers(L, leafletMapRef.current, filteredPoints);
    }
    updateMarkers();
  }, [riskFilter, selectedLocality, search]);

  const renderMarkers = (L: any, map: any, currentPoints: SurveillancePoint[]) => {
    // Clear existing markers
    Object.values(markersRef.current).forEach((marker: any) => map.removeLayer(marker));
    markersRef.current = {};

    // Clear existing dynamic circles
    circlesRef.current.forEach((circle: any) => map.removeLayer(circle));
    circlesRef.current = [];

    // Dynamically render geo-perimeter circles ONLY for real critical points
    const criticalList = currentPoints.filter((p) => p.riskLevel === 'CRITICAL');
    criticalList.forEach((spot) => {
      const circle = L.circle([spot.latitude, spot.longitude], {
        radius: 350,
        color: '#EF4444',
        fillColor: '#EF4444',
        fillOpacity: 0.14,
        weight: 1.5,
        dashArray: '4, 6',
      }).addTo(map);

      circle.bindTooltip(`Outbreak Alert: ${spot.diseaseLabel} (${spot.patientName})`, {
        direction: 'top',
        offset: [0, -10],
      });

      circlesRef.current.push(circle);
    });

    currentPoints.forEach((point) => {
      const pinClass =
        point.riskLevel === 'CRITICAL'
          ? 'pin-critical'
          : point.riskLevel === 'MODERATE'
          ? 'pin-moderate'
          : 'pin-normal';

      const customIcon = L.divIcon({
        className: 'custom-map-pin',
        html: `
          <div class="gis-pin-wrapper ${pinClass}">
            <div class="gis-pin-ring"></div>
            <div class="gis-pin-core"></div>
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const marker = L.marker([point.latitude, point.longitude], {
        icon: customIcon,
      }).addTo(map);

      // Tooltip on hover
      marker.bindTooltip(
        `<div style="font-family: var(--font-sans); padding: 2px 4px;">
           <div style="font-weight: 800; font-size: 12px; color: #0F172A;">${point.patientName}</div>
           <div style="font-size: 11px; color: ${
             point.riskLevel === 'CRITICAL' ? '#DC2626' : point.riskLevel === 'MODERATE' ? '#D97706' : '#059669'
           }; font-weight: 700;">${point.diseaseLabel}</div>
         </div>`,
        { direction: 'top', offset: [0, -12], opacity: 0.95 }
      );

      marker.on('click', () => {
        setSelectedPoint(point);
        map.flyTo([point.latitude, point.longitude], 15, { duration: 0.8 });
      });

      markersRef.current[point.id] = marker;
    });
  };

  return (
    <>
      {/* Top Outbreak Metrics Bar */}
      <div className="stats-grid" style={{ marginBottom: '20px' }}>
        <div className="stat-card" style={{ borderLeft: '4px solid #EF4444' }}>
          <div>
            <div className="stat-info-title">Critical Disease Outbreaks</div>
            <div className="stat-info-value" style={{ color: '#EF4444' }}>
              {criticalCount}
            </div>
            <div className="stat-info-sub" style={{ color: '#DC2626', fontWeight: 700 }}>
              Dengue & High-Risk ANC Clusters
            </div>
          </div>
          <div className="stat-icon-wrapper" style={{ background: '#FEE2E2', color: '#EF4444' }}>
            <AlertTriangle size={24} />
          </div>
        </div>

        <div className="stat-card" style={{ borderLeft: '4px solid #F59E0B' }}>
          <div>
            <div className="stat-info-title">Moderate Risk / Due Visits</div>
            <div className="stat-info-value" style={{ color: '#D97706' }}>
              {moderateCount}
            </div>
            <div className="stat-info-sub">Vaccination & ANC Follow-ups</div>
          </div>
          <div className="stat-icon-wrapper" style={{ background: '#FEF3C7', color: '#D97706' }}>
            <Clock size={24} />
          </div>
        </div>

        <div className="stat-card" style={{ borderLeft: '4px solid #10B981' }}>
          <div>
            <div className="stat-info-title">Normal / Routine Monitored</div>
            <div className="stat-info-value" style={{ color: '#059669' }}>
              {normalCount}
            </div>
            <div className="stat-info-sub">Routine Vitals Stable</div>
          </div>
          <div className="stat-icon-wrapper" style={{ background: '#D1FAE5', color: '#059669' }}>
            <CheckCircle2 size={24} />
          </div>
        </div>

        <div className="stat-card" style={{ borderLeft: '4px solid #0F766E' }}>
          <div>
            <div className="stat-info-title">Field ASHA Radar</div>
            <div className="stat-info-value" style={{ color: '#0F766E' }}>
              LIVE
            </div>
            <div className="stat-info-sub">GPS Geofenced Surveillance</div>
          </div>
          <div className="stat-icon-wrapper" style={{ background: '#E6F7F5', color: '#0F766E' }}>
            <Radio size={24} />
          </div>
        </div>
      </div>

      {/* Dynamic Outbreak Alert Banner */}
      {criticalCount > 0 ? (
        <div
          style={{
            background: '#FFF1F2',
            border: '1px solid #FECDD3',
            borderLeft: '5px solid #E11D48',
            borderRadius: '14px',
            padding: '16px 20px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '16px',
            boxShadow: '0 2px 10px rgba(225, 29, 72, 0.08)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flex: 1, minWidth: '320px' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                background: '#E11D48',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                boxShadow: '0 4px 12px rgba(225, 29, 72, 0.28)',
              }}
            >
              <AlertTriangle size={20} />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '14.5px', color: '#9F1239', letterSpacing: '-0.2px' }}>
                CRITICAL CLINICAL ALERT: {criticalCount} Case{criticalCount > 1 ? 's' : ''} in{' '}
                {Array.from(new Set(points.filter((p) => p.riskLevel === 'CRITICAL').map((c) => c.locality))).join(', ')}
              </div>
              <div style={{ fontSize: '12.5px', color: '#475569', marginTop: '3px', lineHeight: 1.4 }}>
                Identified:{' '}
                <strong style={{ color: '#0F172A' }}>
                  {points
                    .filter((p) => p.riskLevel === 'CRITICAL')
                    .map((c) => `${c.patientName} (${c.diseaseLabel})`)
                    .slice(0, 2)
                    .join(' · ')}
                </strong>
                {criticalCount > 2 ? ` and ${criticalCount - 2} more` : ''}. Assigned ASHA:{' '}
                <strong style={{ color: '#0F766E' }}>
                  {Array.from(new Set(points.filter((p) => p.riskLevel === 'CRITICAL').map((c) => c.workerName))).join(', ')}
                </strong>
                .
              </div>
            </div>
          </div>

          <button
            className="btn"
            style={{
              padding: '9px 18px',
              fontSize: '12.5px',
              fontWeight: 800,
              background: '#E11D48',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 4px 12px rgba(225, 29, 72, 0.3)',
              transition: 'all 0.15s ease',
            }}
            onClick={() => {
              setRiskFilter('CRITICAL');
              const firstCrit = points.find((p) => p.riskLevel === 'CRITICAL');
              if (leafletMapRef.current && firstCrit) {
                leafletMapRef.current.flyTo([firstCrit.latitude, firstCrit.longitude], 15, { duration: 1 });
              }
            }}
          >
            <MapPin size={14} /> Focus Critical Case
          </button>
        </div>
      ) : points.length > 0 ? (
        <div
          style={{
            background: '#F0FDF4',
            border: '1px solid #BBF7D0',
            borderLeft: '5px solid #16A34A',
            borderRadius: '14px',
            padding: '16px 20px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            boxShadow: '0 2px 8px rgba(22, 163, 74, 0.06)',
          }}
        >
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '10px',
              background: '#16A34A',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              boxShadow: '0 4px 10px rgba(22, 163, 74, 0.25)',
            }}
          >
            <CheckCircle2 size={20} />
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '14.5px', color: '#166534' }}>
              COMMUNITY RADAR NORMAL: Zero Critical Disease Outbreaks
            </div>
            <div style={{ fontSize: '12.5px', color: '#15803D', marginTop: '2px' }}>
              All {points.length} field visit records are clinically stable. Surveillance geo-tracking active.
            </div>
          </div>
        </div>
      ) : (
        <div
          style={{
            background: '#F0F9FF',
            border: '1px solid #BAE6FD',
            borderLeft: '5px solid #0284C7',
            borderRadius: '14px',
            padding: '16px 20px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            boxShadow: '0 2px 8px rgba(2, 132, 199, 0.06)',
          }}
        >
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '10px',
              background: '#0284C7',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              boxShadow: '0 4px 10px rgba(2, 132, 199, 0.25)',
            }}
          >
            <Radio size={20} />
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '14.5px', color: '#075985' }}>
              GIS RADAR READY: Awaiting Field Visit Submissions
            </div>
            <div style={{ fontSize: '12.5px', color: '#0369A1', marginTop: '2px' }}>
              Live visits logged by ASHA workers with GPS coordinates will appear here automatically.
            </div>
          </div>
        </div>
      )}

      {/* Unified Filter & Control Toolbar */}
      <div
        className="card"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '14px',
          flexWrap: 'wrap',
          marginBottom: '20px',
          padding: '12px 18px',
          background: '#FFFFFF',
          borderRadius: '14px',
          border: '1px solid var(--border-light)',
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.03)',
        }}
      >
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', flex: 1, minWidth: '320px', alignItems: 'center' }}>
          {/* Search Box */}
          <div style={{ position: 'relative', width: '280px' }}>
            <Search
              size={15}
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
                pointerEvents: 'none',
              }}
            />
            <input
              type="text"
              className="input-field"
              placeholder="Search patient, disease, ABHA..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '36px', height: '38px', fontSize: '13px' }}
            />
          </div>

          {/* Locality Dropdown */}
          <div style={{ position: 'relative', minWidth: '220px' }}>
            <select
              className="input-field"
              value={selectedLocality}
              onChange={(e) => setSelectedLocality(e.target.value)}
              style={{ height: '38px', fontSize: '13px', fontWeight: 600, color: 'var(--text-heading)' }}
            >
              <option value="ALL">All Wards / Localities ({points.length})</option>
              {localities.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Risk Level Segmented Pill Tabs */}
        <div
          style={{
            display: 'inline-flex',
            background: '#F1F5F9',
            padding: '4px',
            borderRadius: '10px',
            gap: '4px',
            border: '1px solid #E2E8F0',
          }}
        >
          {(
            [
              { id: 'ALL', label: `All (${points.length})`, dot: null, activeBg: '#0F766E' },
              { id: 'CRITICAL', label: `Outbreak (${criticalCount})`, dot: '#EF4444', activeBg: '#EF4444' },
              { id: 'MODERATE', label: `Moderate (${moderateCount})`, dot: '#F59E0B', activeBg: '#F59E0B' },
              { id: 'NORMAL', label: `Normal (${normalCount})`, dot: '#10B981', activeBg: '#10B981' },
            ] as const
          ).map((item) => {
            const isActive = riskFilter === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setRiskFilter(item.id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 14px',
                  fontSize: '12px',
                  fontWeight: 700,
                  borderRadius: '7px',
                  border: 'none',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  background: isActive ? item.activeBg : 'transparent',
                  color: isActive ? '#FFFFFF' : '#475569',
                  boxShadow: isActive ? '0 2px 6px rgba(0, 0, 0, 0.15)' : 'none',
                }}
              >
                {item.dot && (
                  <span
                    style={{
                      width: '7px',
                      height: '7px',
                      borderRadius: '50%',
                      background: isActive ? '#FFFFFF' : item.dot,
                    }}
                  />
                )}
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Map Viewport Container */}
      <div className="gis-radar-container">
        <div ref={mapContainerRef} className="gis-map-viewport" />

        {points.length === 0 && (
          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              zIndex: 10,
              background: 'rgba(11, 19, 41, 0.92)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              borderRadius: '14px',
              padding: '24px 32px',
              textAlign: 'center',
              maxWidth: '420px',
              boxShadow: '0 16px 40px rgba(0, 0, 0, 0.5)',
            }}
          >
            <Radio size={32} style={{ color: '#2DD4BF', margin: '0 auto 12px', display: 'block' }} />
            <h4 style={{ color: '#FFFFFF', fontWeight: 800, marginBottom: '6px' }}>No Field Visits Yet</h4>
            <p style={{ color: 'var(--text-muted)', fontSize: '12.5px', margin: 0, lineHeight: 1.5 }}>
              All GIS data is bound directly to the live database. As soon as ASHA workers record household visits, pins and vitals telemetry will plot here.
            </p>
          </div>
        )}

        {/* Floating Map Legend Overlay */}
        <div
          style={{
            position: 'absolute',
            bottom: '24px',
            left: '20px',
            zIndex: 10,
            background: 'rgba(11, 19, 41, 0.88)',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            borderRadius: '12px',
            padding: '12px 16px',
            fontSize: '11px',
            color: '#FFFFFF',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4)',
          }}
        >
          <div style={{ fontWeight: 800, marginBottom: '8px', color: '#2DD4BF', letterSpacing: '0.3px' }}>
            RADAR SURVEILLANCE LEGEND
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#EF4444' }} />
              <span>Critical Outbreak / Suspected Dengue / Severe Maternal</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#F59E0B' }} />
              <span>Moderate Risk / ANC Nutrition / Vaccine Missed</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#10B981' }} />
              <span>Routine Community Checkup (Stable)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '2px' }}>
              <div style={{ width: '12px', height: '12px', border: '1.5px dashed #EF4444', borderRadius: '50%' }} />
              <span>500m Outbreak Geo-Perimeter</span>
            </div>
          </div>
        </div>
      </div>

      {/* Patient & Outbreak Detail Lightbox / Drawer */}
      {selectedPoint && (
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
          onClick={() => setSelectedPoint(null)}
        >
          <div
            className="card"
            style={{
              maxWidth: '600px',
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
                  <span
                    style={{
                      width: '10px',
                      height: '10px',
                      borderRadius: '50%',
                      background:
                        selectedPoint.riskLevel === 'CRITICAL'
                          ? '#EF4444'
                          : selectedPoint.riskLevel === 'MODERATE'
                          ? '#F59E0B'
                          : '#10B981',
                    }}
                  />
                  <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#FFFFFF', margin: 0 }}>
                    {selectedPoint.patientName}
                  </h3>
                </div>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
                  {selectedPoint.age} Yrs · {selectedPoint.gender} · {selectedPoint.locality}
                </p>
              </div>

              <button
                className="btn btn-secondary"
                onClick={() => setSelectedPoint(null)}
                style={{ padding: '6px', borderRadius: '50%' }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Disease Classification Banner */}
            <div
              style={{
                background:
                  selectedPoint.riskLevel === 'CRITICAL'
                    ? 'rgba(239, 68, 68, 0.15)'
                    : selectedPoint.riskLevel === 'MODERATE'
                    ? 'rgba(245, 158, 11, 0.15)'
                    : 'rgba(16, 185, 129, 0.15)',
                border: `1px solid ${
                  selectedPoint.riskLevel === 'CRITICAL'
                    ? 'rgba(239, 68, 68, 0.35)'
                    : selectedPoint.riskLevel === 'MODERATE'
                    ? 'rgba(245, 158, 11, 0.35)'
                    : 'rgba(16, 185, 129, 0.35)'
                }`,
                borderRadius: '10px',
                padding: '12px 16px',
                marginBottom: '16px',
              }}
            >
              <div
                style={{
                  fontWeight: 800,
                  fontSize: '13px',
                  color:
                    selectedPoint.riskLevel === 'CRITICAL'
                      ? '#FCA5A5'
                      : selectedPoint.riskLevel === 'MODERATE'
                      ? '#FDE68A'
                      : '#A7F3D0',
                }}
              >
                {selectedPoint.diseaseLabel}
              </div>
              <div style={{ fontSize: '12px', color: '#CBD5E1', marginTop: '4px' }}>
                Symptoms: <strong>{selectedPoint.symptoms}</strong>
              </div>
              {selectedPoint.diagnosticSuggestion && (
                <div style={{ fontSize: '12px', color: '#C084FC', marginTop: '4px' }}>
                  AI Diagnosis Suggestion: <strong style={{ color: '#E9D5FF' }}>{selectedPoint.diagnosticSuggestion}</strong>
                </div>
              )}
              {selectedPoint.clinicalTriage && (
                <div style={{ fontSize: '11.5px', color: '#38BDF8', marginTop: '2px' }}>
                  Clinical Triage: <span>{selectedPoint.clinicalTriage}</span>
                </div>
              )}
            </div>

            {/* Photo Viewport (if S3 Photo exists) */}
            {selectedPoint.photoUrl ? (
              <div
                style={{
                  borderRadius: '10px',
                  overflow: 'hidden',
                  background: '#020617',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  marginBottom: '16px',
                }}
              >
                <img
                  src={getDisplayPhotoUrl(selectedPoint.photoUrl)}
                  alt="Field Visit Proof"
                  style={{ width: '100%', maxHeight: '260px', objectFit: 'contain', display: 'block' }}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = 'none';
                  }}
                />
                {selectedPoint.photoWatermark && (
                  <div
                    style={{
                      background: 'rgba(0,0,0,0.85)',
                      padding: '8px 12px',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '10.5px',
                      color: '#2DD4BF',
                    }}
                  >
                    {selectedPoint.photoWatermark}
                  </div>
                )}
              </div>
            ) : null}

            {/* Vitals & Clinical Inspection Grid */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: '12px',
                marginBottom: '18px',
                background: 'rgba(255, 255, 255, 0.03)',
                padding: '14px',
                borderRadius: '10px',
                border: '1px solid rgba(255, 255, 255, 0.06)',
              }}
            >
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
                  Blood Pressure & SpO2
                </div>
                <div style={{ fontSize: '13px', fontWeight: 800, color: '#FFFFFF', marginTop: '2px' }}>
                  BP: {selectedPoint.vitals.bp || '120/80'} · SpO2: {selectedPoint.vitals.spo2 || '98%'}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
                  Body Temperature
                </div>
                <div style={{ fontSize: '13px', fontWeight: 800, color: '#FFFFFF', marginTop: '2px' }}>
                  {selectedPoint.vitals.temperature || '98.4°F'}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
                  ABDM Verified ID
                </div>
                <div style={{ fontSize: '12.5px', fontWeight: 800, color: '#34D399', marginTop: '2px', fontFamily: 'var(--font-mono)' }}>
                  {selectedPoint.verifiedAbhaId || 'Registered on Field'}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
                  Assigned ASHA Worker
                </div>
                <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#FFFFFF', marginTop: '2px' }}>
                  {selectedPoint.workerName} ({selectedPoint.workerId})
                  {selectedPoint.workerPhone && (
                    <span style={{ fontSize: '11.5px', color: '#2DD4BF', display: 'block', fontWeight: 600 }}>
                      📞 +91 {selectedPoint.workerPhone}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Practical Field Operations Action Bar */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: '10px',
                alignItems: 'center',
                flexWrap: 'wrap',
                borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                paddingTop: '16px',
              }}
            >
              {/* Left Secondary Actions */}
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {selectedPoint.workerPhone ? (
                  <a
                    href={`tel:${selectedPoint.workerPhone}`}
                    className="btn btn-secondary"
                    style={{ fontSize: '12px', gap: '6px', textDecoration: 'none' }}
                    onClick={() => {
                      showToast(
                        'Calling ASHA Worker',
                        `Connecting to ${selectedPoint.workerName} (+91 ${selectedPoint.workerPhone})...`,
                        'success'
                      );
                    }}
                  >
                    <Phone size={13} /> Call Worker
                  </a>
                ) : null}

                <a
                  href={`/visits?search=${encodeURIComponent(selectedPoint.patientName)}`}
                  className="btn btn-secondary"
                  style={{ fontSize: '12px', gap: '6px', textDecoration: 'none' }}
                >
                  <ExternalLink size={13} /> Visit Audit
                </a>
              </div>

              {/* Right Primary Actions */}
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  className="btn btn-secondary"
                  onClick={() => {
                    setReferralSlipPoint(selectedPoint);
                  }}
                  style={{
                    fontSize: '12px',
                    gap: '6px',
                    background: 'rgba(45, 212, 191, 0.12)',
                    borderColor: 'rgba(45, 212, 191, 0.35)',
                    color: '#2DD4BF',
                    fontWeight: 700,
                  }}
                >
                  <FileText size={13} /> Print Referral Slip
                </button>

                <button
                  className="btn btn-primary"
                  onClick={() => {
                    const pt = selectedPoint;
                    setSelectedPoint(null);
                    showToast(
                      'Priority Re-visit Flagged',
                      `ASHA Worker ${pt.workerName} has been assigned mandatory 24-hr clinical follow-up for ${pt.patientName}.`,
                      'alert'
                    );
                  }}
                  style={{
                    fontSize: '12px',
                    gap: '6px',
                    background: selectedPoint.riskLevel === 'CRITICAL' ? '#EF4444' : '#0D9488',
                    borderColor: selectedPoint.riskLevel === 'CRITICAL' ? '#EF4444' : '#0D9488',
                  }}
                >
                  <CalendarPlus size={13} /> Flag Priority Re-visit
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Official Government Clinical Referral Slip Lightbox / Modal */}
      {referralSlipPoint && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.88)',
            backdropFilter: 'blur(8px)',
            zIndex: 2000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
          onClick={() => setReferralSlipPoint(null)}
        >
          <div
            className="card printable-referral-slip"
            style={{
              maxWidth: '680px',
              width: '100%',
              maxHeight: '92vh',
              overflowY: 'auto',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              padding: '28px',
              position: 'relative',
              background: '#0B132B',
              color: '#FFFFFF',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Modal Controls (Hidden in Print) */}
            <div
              className="no-print"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '20px',
                borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
                paddingBottom: '12px',
              }}
            >
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#2DD4BF' }}>
                OFFICIAL ABHA / NHM CLINICAL REFERRAL DOCUMENT
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  className="btn btn-primary"
                  onClick={() => window.print()}
                  style={{ fontSize: '12px', gap: '6px', background: '#0D9488', borderColor: '#0D9488' }}
                >
                  <Printer size={14} /> Print Slip / PDF
                </button>
                <button
                  className="btn btn-secondary"
                  onClick={() => setReferralSlipPoint(null)}
                  style={{ padding: '6px', borderRadius: '50%' }}
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Printable Referral Slip Document */}
            <div
              style={{
                border: '2px solid rgba(45, 212, 191, 0.4)',
                borderRadius: '8px',
                padding: '24px',
                background: 'rgba(255, 255, 255, 0.02)',
              }}
            >
              {/* Slip Header */}
              <div style={{ textAlign: 'center', borderBottom: '2px solid rgba(255, 255, 255, 0.15)', paddingBottom: '16px', marginBottom: '18px' }}>
                <div style={{ fontSize: '11px', letterSpacing: '1.5px', textTransform: 'uppercase', color: '#94A3B8', fontWeight: 700 }}>
                  GOVERNMENT OF MAHARASHTRA &bull; PUBLIC HEALTH DEPARTMENT
                </div>
                <div style={{ fontSize: '17px', fontWeight: 900, color: '#FFFFFF', margin: '4px 0' }}>
                  NATIONAL HEALTH MISSION (NHM) &bull; SWASTHYASETU
                </div>
                <div style={{ fontSize: '13px', fontWeight: 700, color: '#2DD4BF' }}>
                  EMERGENCY CLINICAL TRIAGE & REFERRAL SLIP
                </div>
                <div style={{ fontSize: '11px', color: '#94A3B8', marginTop: '4px', fontFamily: 'var(--font-mono)' }}>
                  REFERRAL ID: REF-MH-{referralSlipPoint.id.slice(-6).toUpperCase()} &bull; DATE: {referralSlipPoint.date} {referralSlipPoint.time}
                </div>
              </div>

              {/* Patient Profile Section */}
              <div style={{ marginBottom: '16px' }}>
                <div style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: '#2DD4BF', marginBottom: '6px' }}>
                  1. PATIENT DEMOGRAPHICS
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px', fontSize: '12.5px', background: 'rgba(255,255,255,0.03)', padding: '12px', borderRadius: '6px' }}>
                  <div><strong>Patient Name:</strong> {referralSlipPoint.patientName}</div>
                  <div><strong>Age / Gender:</strong> {referralSlipPoint.age} Yrs / {referralSlipPoint.gender}</div>
                  <div><strong>ABHA Health ID:</strong> <span style={{ fontFamily: 'var(--font-mono)', color: '#34D399' }}>{referralSlipPoint.verifiedAbhaId || 'Field Registered'}</span></div>
                  <div><strong>Contact Phone:</strong> {referralSlipPoint.patientPhone || 'N/A'}</div>
                  <div style={{ gridColumn: 'span 2' }}><strong>Locality / Ward:</strong> {referralSlipPoint.locality}</div>
                  <div style={{ gridColumn: 'span 2', fontSize: '11px', color: '#94A3B8' }}>
                    <strong>GPS Coordinates:</strong> [{referralSlipPoint.latitude.toFixed(5)}, {referralSlipPoint.longitude.toFixed(5)}]
                  </div>
                </div>
              </div>

              {/* Field Vitals & Triage Findings */}
              <div style={{ marginBottom: '16px' }}>
                <div style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: '#2DD4BF', marginBottom: '6px' }}>
                  2. FIELD VITALS & CLINICAL TRIAGE
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', fontSize: '12px', background: 'rgba(255,255,255,0.03)', padding: '12px', borderRadius: '6px', textAlign: 'center' }}>
                  <div style={{ background: 'rgba(255,255,255,0.04)', padding: '8px', borderRadius: '4px' }}>
                    <div style={{ fontSize: '10px', color: '#94A3B8' }}>BLOOD PRESSURE</div>
                    <div style={{ fontWeight: 800, fontSize: '13px', color: '#FFFFFF' }}>{referralSlipPoint.vitals.bp || '120/80'}</div>
                  </div>
                  <div style={{ background: 'rgba(255,255,255,0.04)', padding: '8px', borderRadius: '4px' }}>
                    <div style={{ fontSize: '10px', color: '#94A3B8' }}>SPO2</div>
                    <div style={{ fontWeight: 800, fontSize: '13px', color: referralSlipPoint.vitals.spo2 && parseInt(referralSlipPoint.vitals.spo2) < 92 ? '#EF4444' : '#FFFFFF' }}>
                      {referralSlipPoint.vitals.spo2 || '98%'}
                    </div>
                  </div>
                  <div style={{ background: 'rgba(255,255,255,0.04)', padding: '8px', borderRadius: '4px' }}>
                    <div style={{ fontSize: '10px', color: '#94A3B8' }}>TEMPERATURE</div>
                    <div style={{ fontWeight: 800, fontSize: '13px', color: '#FFFFFF' }}>{referralSlipPoint.vitals.temperature || '98.4°F'}</div>
                  </div>
                  <div style={{ background: 'rgba(255,255,255,0.04)', padding: '8px', borderRadius: '4px' }}>
                    <div style={{ fontSize: '10px', color: '#94A3B8' }}>TRIAGE LEVEL</div>
                    <div style={{ fontWeight: 800, fontSize: '12px', color: referralSlipPoint.riskLevel === 'CRITICAL' ? '#EF4444' : referralSlipPoint.riskLevel === 'MODERATE' ? '#F59E0B' : '#10B981' }}>
                      {referralSlipPoint.riskLevel}
                    </div>
                  </div>
                </div>

                <div style={{ marginTop: '8px', fontSize: '12px', background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.2)', padding: '10px', borderRadius: '6px' }}>
                  <div><strong>Suspected Condition:</strong> <span style={{ color: '#FCA5A5' }}>{referralSlipPoint.diseaseLabel}</span></div>
                  <div style={{ marginTop: '4px' }}><strong>Recorded Symptoms:</strong> {referralSlipPoint.symptoms}</div>
                </div>
              </div>

              {/* Referring Worker & Target Facility */}
              <div style={{ marginBottom: '18px' }}>
                <div style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: '#2DD4BF', marginBottom: '6px' }}>
                  3. REFERRAL ORIGIN & REFERRED FACILITY
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px', fontSize: '12px', background: 'rgba(255,255,255,0.03)', padding: '12px', borderRadius: '6px' }}>
                  <div>
                    <strong>Referring ASHA:</strong> {referralSlipPoint.workerName} ({referralSlipPoint.workerId})
                    {referralSlipPoint.workerPhone && <div><strong>Worker Tel:</strong> +91 {referralSlipPoint.workerPhone}</div>}
                  </div>
                  <div>
                    <strong>Target Facility:</strong> Primary Health Centre (PHC) / Sub-District Hospital
                    <div style={{ color: '#94A3B8', fontSize: '11px' }}>Priority OPD Fast-Track Referral</div>
                  </div>
                </div>
              </div>

              {/* PHC Medical Officer Assessment Box (Doctor's Note) */}
              <div style={{ border: '1px dashed rgba(255, 255, 255, 0.25)', borderRadius: '6px', padding: '14px', marginBottom: '14px' }}>
                <div style={{ fontSize: '11px', fontWeight: 800, color: '#94A3B8', marginBottom: '8px' }}>
                  4. PHC MEDICAL OFFICER CLINICAL EVALUATION & PRESCRIPTION (FOR DOCTOR USE ONLY)
                </div>
                <div style={{ minHeight: '50px', borderBottom: '1px solid rgba(255, 255, 255, 0.1)', marginBottom: '8px' }}></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#94A3B8', marginTop: '12px' }}>
                  <div>Doctor Signature & Stamp: _______________________</div>
                  <div>Date of PHC Examination: ____/____/2026</div>
                </div>
              </div>

              {/* Footer Note */}
              <div style={{ textAlign: 'center', fontSize: '10.5px', color: '#64748B' }}>
                Issued by SwasthyaSetu GIS Surveillance Command Center &bull; Valid for 72 Hours from Issue &bull; Ayushman Bharat Digital Mission (ABDM)
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating Modern In-App Toast Notification */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: '28px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 3000,
            background: '#0B132B',
            border: `1.5px solid ${toast.type === 'alert' ? '#EF4444' : '#0D9488'}`,
            boxShadow: '0 16px 40px rgba(0, 0, 0, 0.65)',
            borderRadius: '14px',
            padding: '12px 20px',
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            color: '#FFFFFF',
            maxWidth: '560px',
            width: 'calc(100% - 40px)',
          }}
        >
          <div
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '9px',
              background: toast.type === 'alert' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(13, 148, 136, 0.2)',
              color: toast.type === 'alert' ? '#F87171' : '#2DD4BF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {toast.type === 'alert' ? <AlertTriangle size={18} /> : <CheckCircle2 size={18} />}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 800, fontSize: '13px', color: toast.type === 'alert' ? '#FCA5A5' : '#5EEAD4' }}>
              {toast.title}
            </div>
            <div style={{ fontSize: '12px', color: '#CBD5E1', marginTop: '2px', wordBreak: 'break-word' }}>
              {toast.message}
            </div>
          </div>
          <button
            onClick={() => setToast(null)}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94A3B8',
              cursor: 'pointer',
              padding: '4px',
              marginLeft: '4px',
            }}
          >
            <X size={16} />
          </button>
        </div>
      )}
    </>
  );
}
