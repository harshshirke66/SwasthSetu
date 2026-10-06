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
} from 'lucide-react';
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

  const [points] = useState<SurveillancePoint[]>(initialPoints);
  const [riskFilter, setRiskFilter] = useState<'ALL' | 'CRITICAL' | 'MODERATE' | 'NORMAL'>('ALL');
  const [selectedLocality, setSelectedLocality] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [selectedPoint, setSelectedPoint] = useState<SurveillancePoint | null>(null);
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

  // Initialize Leaflet Map
  useEffect(() => {
    let isMounted = true;

    async function initMap() {
      if (!mapContainerRef.current || leafletMapRef.current) return;

      const L = (await import('leaflet')).default;

      // Center around Virar / Nallasopara district
      const map = L.map(mapContainerRef.current, {
        center: [19.45, 72.815],
        zoom: 12,
        zoomControl: false,
      });

      L.control.zoom({ position: 'bottomright' }).addTo(map);

      // ESRI ArcGIS World Dark Gray Base (Free, No API Key Required, Pristine Command-Center Look)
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

      // Add high-risk cluster outbreak circle overlays
      const outbreakHotspots = [
        { lat: 19.4588, lng: 72.8122, radius: 600, label: 'Dengue Outbreak Zone (Ward 2)' },
        { lat: 19.4215, lng: 72.8030, radius: 450, label: 'High Maternal Risk Cluster (Ward 1)' },
      ];

      outbreakHotspots.forEach((spot) => {
        L.circle([spot.lat, spot.lng], {
          radius: spot.radius,
          color: '#EF4444',
          fillColor: '#EF4444',
          fillOpacity: 0.15,
          weight: 1.5,
          dashArray: '4, 6',
        }).addTo(map);
      });

      if (isMounted) {
        leafletMapRef.current = map;
        renderMarkers(L, map, filteredPoints);
      }
    }

    initMap();

    return () => {
      isMounted = false;
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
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
        map.flyTo([point.latitude, point.longitude], 14, { duration: 0.8 });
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
            <div className="stat-info-sub" style={{ color: '#F87171', fontWeight: 600 }}>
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

      {/* Outbreak Alert Banner */}
      {criticalCount > 0 && (
        <div
          style={{
            background: 'linear-gradient(90deg, rgba(239, 68, 68, 0.15) 0%, rgba(15, 23, 42, 0.4) 100%)',
            border: '1px solid rgba(239, 68, 68, 0.35)',
            borderRadius: '12px',
            padding: '12px 18px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                background: '#EF4444',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AlertTriangle size={18} />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '13.5px', color: '#FCA5A5' }}>
                EPIDEMIC CLUSTER DETECTED: 2 Acute Febrile & Suspected Dengue Cases in Ward 2 (Virar Rural)
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                Coordinates clustered within 350 meters. ASHA Worker <strong>Sunita Deshmukh</strong> alerted for rapid anti-larval spray.
              </div>
            </div>
          </div>

          <button
            className="btn btn-primary"
            style={{
              padding: '6px 14px',
              fontSize: '12px',
              background: '#EF4444',
              borderColor: '#EF4444',
              gap: '6px',
            }}
            onClick={() => {
              setRiskFilter('CRITICAL');
              if (leafletMapRef.current) {
                leafletMapRef.current.flyTo([19.4588, 72.8122], 14, { duration: 1 });
              }
            }}
          >
            Focus Outbreak Zone
          </button>
        </div>
      )}

      {/* Filter and Control Bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '14px',
          flexWrap: 'wrap',
          marginBottom: '16px',
        }}
      >
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', flex: 1, minWidth: '300px' }}>
          {/* Search */}
          <div style={{ position: 'relative', width: '260px' }}>
            <Search
              size={15}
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
              placeholder="Search patient, disease, or ABHA..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '36px', height: '38px', fontSize: '12.5px' }}
            />
          </div>

          {/* Locality Dropdown */}
          <select
            className="input-field"
            value={selectedLocality}
            onChange={(e) => setSelectedLocality(e.target.value)}
            style={{ width: 'auto', height: '38px', fontSize: '12.5px', fontWeight: 600 }}
          >
            <option value="ALL">All Wards / Localities ({points.length})</option>
            {localities.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </div>

        {/* Risk Level Filter Buttons */}
        <div style={{ display: 'flex', gap: '8px' }}>
          {(['ALL', 'CRITICAL', 'MODERATE', 'NORMAL'] as const).map((level) => (
            <button
              key={level}
              onClick={() => setRiskFilter(level)}
              className="btn"
              style={{
                fontSize: '11.5px',
                padding: '6px 12px',
                fontWeight: 700,
                background:
                  riskFilter === level
                    ? level === 'CRITICAL'
                      ? '#EF4444'
                      : level === 'MODERATE'
                      ? '#F59E0B'
                      : level === 'NORMAL'
                      ? '#10B981'
                      : 'var(--primary)'
                    : 'rgba(255, 255, 255, 0.05)',
                color: riskFilter === level ? '#FFFFFF' : 'var(--text-muted)',
                borderColor: riskFilter === level ? 'transparent' : 'rgba(255, 255, 255, 0.1)',
              }}
            >
              {level === 'ALL' && `All (${points.length})`}
              {level === 'CRITICAL' && `🔴 Outbreak (${criticalCount})`}
              {level === 'MODERATE' && `🟡 Moderate (${moderateCount})`}
              {level === 'NORMAL' && `🟢 Normal (${normalCount})`}
            </button>
          ))}
        </div>
      </div>

      {/* Main Map Viewport Container */}
      <div className="gis-radar-container">
        <div ref={mapContainerRef} className="gis-map-viewport" />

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
                  src={selectedPoint.photoUrl}
                  alt="Field Visit Proof"
                  style={{ width: '100%', maxHeight: '260px', objectFit: 'contain', display: 'block' }}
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
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', alignItems: 'center' }}>
              <button
                className="btn btn-secondary"
                onClick={() => {
                  const loc = selectedPoint.locality;
                  setSelectedPoint(null);
                  showToast(
                    'Ward Inspection Order Dispatched',
                    `Anti-larval spraying team & medical supervisor deployed to ${loc}.`,
                    'success'
                  );
                }}
                style={{ fontSize: '12.5px', gap: '6px' }}
              >
                <ShieldCheck size={14} /> Dispatch Ward Inspection
              </button>

              <button
                className="btn btn-primary"
                onClick={() => {
                  const pt = selectedPoint;
                  setSelectedPoint(null);
                  showToast(
                    'Emergency 108 Telemetry Dispatched',
                    `Priority medical escalation sent for ${pt.patientName} at GPS [${pt.latitude.toFixed(4)}, ${pt.longitude.toFixed(4)}].`,
                    'alert'
                  );
                }}
                style={{
                  fontSize: '12.5px',
                  gap: '6px',
                  background: selectedPoint.riskLevel === 'CRITICAL' ? '#EF4444' : 'var(--primary)',
                  borderColor: selectedPoint.riskLevel === 'CRITICAL' ? '#EF4444' : 'var(--primary)',
                }}
              >
                <PhoneCall size={14} /> Alert PHC Medical Officer
              </button>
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
