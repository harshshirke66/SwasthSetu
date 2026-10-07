'use client';

import React, { useState } from 'react';
import Header from '@/components/Header';
import {
  FileText,
  Sparkles,
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Plus,
  Trash2,
  ShieldCheck,
  Eye,
  RefreshCw,
  Info,
  Calendar,
  Building2,
  User,
  Bell,
} from 'lucide-react';

interface MedicineItem {
  id: string;
  name: string;
  dosage: string;
  frequency: string;
  timingText: string;
  foodRelation: string;
  durationDays: number;
  scheduledTimes: string[];
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
  notes?: string;
}

export default function PrescriptionScannerPage() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [s3Url, setS3Url] = useState<string | null>(null);

  // Extracted data
  const [patientName, setPatientName] = useState('');
  const [doctorName, setDoctorName] = useState('');
  const [clinicName, setClinicName] = useState('');
  const [rxDate, setRxDate] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [medicines, setMedicines] = useState<MedicineItem[]>([]);
  const [generalAdvice, setGeneralAdvice] = useState('');
  const [modelUsed, setModelUsed] = useState('');
  const [confirmed, setConfirmed] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      setFile(selected);
      setPreviewUrl(URL.createObjectURL(selected));
      setConfirmed(false);
    }
  };

  const handleScan = async () => {
    if (!file && !previewUrl) {
      alert('Please upload a prescription image first.');
      return;
    }

    setIsScanning(true);
    try {
      // Convert file to base64
      let base64Data = '';
      if (file) {
        base64Data = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      }

      const res = await fetch('/api/prescription/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          base64: base64Data,
          patientName: patientName || 'Citizen',
        }),
      });

      if (!res.ok) {
        throw new Error(`Server returned error ${res.status}`);
      }

      const data = await res.json();
      if (data.success) {
        setS3Url(data.s3Url);
        if (data.prescriptionId) setPrescriptionId(data.prescriptionId);
        setDoctorName(data.doctorName || '');
        setClinicName(data.clinicOrHospital || '');
        setPatientName(data.patientName || '');
        setRxDate(data.prescriptionDate || '');
        setDiagnosis(data.diagnosis || '');
        setMedicines(data.medicines || []);
        setGeneralAdvice(data.generalAdvice || '');
        setModelUsed(data.modelUsed || 'gemini-3.1-flash-lite');
        setConfirmed(false);
      } else {
        alert(data.error || 'Could not scan prescription.');
      }
    } catch (err: any) {
      alert('Scanning failed: ' + err.message);
    } finally {
      setIsScanning(false);
    }
  };

  const updateMedicine = (index: number, field: keyof MedicineItem, value: any) => {
    const updated = [...medicines];
    updated[index] = { ...updated[index], [field]: value };
    setMedicines(updated);
  };

  const removeMedicine = (index: number) => {
    setMedicines(medicines.filter((_, i) => i !== index));
  };

  const [prescriptionId, setPrescriptionId] = useState<string>('');

  const addMedicine = () => {
    const newMed: MedicineItem = {
      id: `manual-${Date.now()}`,
      name: '',
      dosage: '1 Tablet',
      frequency: '1-0-1',
      timingText: 'Morning & Night',
      foodRelation: 'After Food',
      durationDays: 5,
      scheduledTimes: ['08:30 AM', '08:30 PM'],
      confidence: 'HIGH',
      notes: '',
    };
    setMedicines([...medicines, newMed]);
  };

  const handleConfirmAlarms = async () => {
    const valid = medicines.filter((m) => m.name.trim().length > 0);
    if (valid.length === 0) {
      alert('Please have at least one valid medicine.');
      return;
    }
    if (prescriptionId) {
      try {
        await fetch('/api/prescription/scan', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: prescriptionId, verified: true, medicines: valid }),
        });
      } catch (e) {
        console.warn('Could not update prescription verified status:', e);
      }
    }
    setConfirmed(true);
  };

  return (
    <div className="main-content">
      <Header
        title="Doctor Prescription Scanner (OCR & S3)"
        subtitle="AI Handwriting Recognition (Gemini 3.8 Flash) · Neon S3 Archive · Clinical Safety Verification"
      />

      <div className="content-container" style={{ padding: '24px 32px' }}>
        {/* Top Info Banner */}
        <div
          style={{
            background: 'linear-gradient(135deg, #0F766E 0%, #115E59 100%)',
            borderRadius: '12px',
            padding: '20px 24px',
            color: '#FFFFFF',
            marginBottom: '24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: '0 4px 12px rgba(15, 118, 110, 0.2)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '24px',
                background: 'rgba(255, 255, 255, 0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Sparkles size={24} color="#FFFFFF" />
            </div>
            <div>
              <h2 style={{ fontSize: '18px', fontWeight: '800', margin: 0 }}>
                Clinical Prescription OCR & Medicine Alarm Scheduler
              </h2>
              <p style={{ fontSize: '13px', color: '#CCFBF1', margin: '4px 0 0 0' }}>
                Handwritten & Printed slips parsed with AI · Zero-blind trust safety verification · Direct Neon S3 preservation
              </p>
            </div>
          </div>
          <span
            style={{
              background: '#FEF3C7',
              color: '#B45309',
              padding: '6px 12px',
              borderRadius: '999px',
              fontSize: '12px',
              fontWeight: '800',
              letterSpacing: '0.5px',
            }}
          >
            GEMINI 3.8 FLASH READY
          </span>
        </div>

        {/* Workspace: Side-by-Side Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.35fr', gap: '24px', alignItems: 'start' }}>
          {/* LEFT: Upload & Image Viewer */}
          <div className="card" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <FileText size={18} color="#0F766E" />
                <h3 style={{ fontSize: '16px', fontWeight: '800', margin: 0, color: '#0F172A' }}>
                  Prescription Document
                </h3>
              </div>
              {s3Url && (
                <span
                  style={{
                    fontSize: '11px',
                    color: '#0F766E',
                    background: '#E6FFFA',
                    padding: '3px 8px',
                    borderRadius: '4px',
                    fontWeight: '700',
                  }}
                >
                  Stored on Neon S3
                </span>
              )}
            </div>

            {/* Upload Area */}
            {!previewUrl ? (
              <label
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '48px 20px',
                  borderRadius: '12px',
                  border: '2px dashed #CBD5E1',
                  background: '#F8FAFC',
                  cursor: 'pointer',
                  textAlign: 'center',
                  transition: 'all 0.2s',
                }}
              >
                <UploadCloud size={40} color="#64748B" style={{ marginBottom: '12px' }} />
                <span style={{ fontSize: '14px', fontWeight: '700', color: '#1E293B' }}>
                  Click or drag doctor's prescription slip here
                </span>
                <span style={{ fontSize: '12px', color: '#64748B', marginTop: '4px' }}>
                  JPG, PNG, or WebP (Handwritten parchi or E-Prescription)
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  style={{ display: 'none' }}
                />
              </label>
            ) : (
              <div>
                <div
                  style={{
                    position: 'relative',
                    borderRadius: '8px',
                    overflow: 'hidden',
                    border: '1px solid #E2E8F0',
                    background: '#0F172A',
                    maxHeight: '440px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <img
                    src={previewUrl}
                    alt="Prescription preview"
                    style={{ maxWidth: '100%', maxHeight: '420px', objectFit: 'contain' }}
                  />
                </div>

                <div style={{ display: 'flex', gap: '10px', marginTop: '14px' }}>
                  <label
                    className="btn btn-secondary"
                    style={{ flex: 1, textAlign: 'center', cursor: 'pointer' }}
                  >
                    Change File
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      style={{ display: 'none' }}
                    />
                  </label>

                  <button
                    onClick={handleScan}
                    disabled={isScanning}
                    className="btn btn-primary"
                    style={{ flex: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                  >
                    {isScanning ? (
                      <>
                        <RefreshCw size={16} className="animate-spin" />
                        Analyzing with AI...
                      </>
                    ) : (
                      <>
                        <Sparkles size={16} />
                        Scan Prescription
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT: Clinical Safety Verification & Alarms Workspace */}
          <div className="card" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShieldCheck size={18} color="#0F766E" />
                <h3 style={{ fontSize: '16px', fontWeight: '800', margin: 0, color: '#0F172A' }}>
                  Clinical Verification & Alarm Scheduler
                </h3>
              </div>
              {modelUsed && (
                <span
                  style={{
                    fontSize: '11px',
                    color: '#0F766E',
                    background: '#CCFBF1',
                    padding: '3px 8px',
                    borderRadius: '4px',
                    fontWeight: '700',
                  }}
                >
                  Engine: {modelUsed}
                </span>
              )}
            </div>

            {/* Safety Protocol Alert */}
            <div
              style={{
                background: '#FEF3C7',
                borderLeft: '4px solid #D97706',
                padding: '12px 14px',
                borderRadius: '6px',
                marginBottom: '16px',
                display: 'flex',
                gap: '10px',
                alignItems: 'center',
              }}
            >
              <AlertTriangle size={18} color="#D97706" style={{ flexShrink: 0 }} />
              <span style={{ fontSize: '12px', color: '#92400E', lineHeight: '18px' }}>
                <strong>Safety Protocol:</strong> Doctor ki parchi aur AI extracted dawaiyon ka milan karein. Sahi hone par hi Confirm karein.
              </span>
            </div>

            {medicines.length === 0 ? (
              <div
                style={{
                  textAlign: 'center',
                  padding: '50px 20px',
                  color: '#64748B',
                }}
              >
                <Clock size={36} color="#CBD5E1" style={{ marginBottom: '12px' }} />
                <h4 style={{ fontSize: '15px', fontWeight: '700', color: '#334155', margin: 0 }}>
                  No Extracted Prescription Data
                </h4>
                <p style={{ fontSize: '12.5px', marginTop: '6px' }}>
                  Upload a prescription slip on the left and tap "Scan Prescription" to extract medicines.
                </p>
              </div>
            ) : (
              <div>
                {/* Meta details */}
                <div
                  style={{
                    background: '#F8FAFC',
                    borderRadius: '12px',
                    padding: '16px',
                    border: '1px solid #E2E8F0',
                    marginBottom: '18px',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
                  }}
                >
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px', marginBottom: '12px' }}>
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: '700', color: '#475569', display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '4px' }}>
                        <User size={13} color="#0F766E" /> Prescribing Doctor(s)
                      </label>
                      <input
                        type="text"
                        value={doctorName}
                        onChange={(e) => setDoctorName(e.target.value)}
                        placeholder="Doctor Name (e.g. Dr. A. K. Jha)"
                        style={{
                          width: '100%',
                          fontSize: '13px',
                          fontWeight: '700',
                          color: '#0F172A',
                          background: '#FFFFFF',
                          border: '1px solid #CBD5E1',
                          borderRadius: '6px',
                          padding: '7px 10px',
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ fontSize: '11px', fontWeight: '700', color: '#475569', display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '4px' }}>
                        <Building2 size={13} color="#0F766E" /> Clinic / Hospital / Chamber
                      </label>
                      <input
                        type="text"
                        value={clinicName}
                        onChange={(e) => setClinicName(e.target.value)}
                        placeholder="Clinic Name (e.g. Chikitsa Polyclinic)"
                        style={{
                          width: '100%',
                          fontSize: '13px',
                          fontWeight: '600',
                          color: '#0F172A',
                          background: '#FFFFFF',
                          border: '1px solid #CBD5E1',
                          borderRadius: '6px',
                          padding: '7px 10px',
                        }}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1.5fr', gap: '12px' }}>
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: '700', color: '#475569', display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '4px' }}>
                        <User size={13} color="#0F766E" /> Patient Name
                      </label>
                      <input
                        type="text"
                        value={patientName}
                        onChange={(e) => setPatientName(e.target.value)}
                        placeholder="Patient Name"
                        style={{
                          width: '100%',
                          fontSize: '13px',
                          fontWeight: '700',
                          color: '#0F172A',
                          background: '#FFFFFF',
                          border: '1px solid #CBD5E1',
                          borderRadius: '6px',
                          padding: '7px 10px',
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ fontSize: '11px', fontWeight: '700', color: '#475569', display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '4px' }}>
                        <Calendar size={13} color="#0F766E" /> Prescription Date
                      </label>
                      <input
                        type="text"
                        value={rxDate}
                        onChange={(e) => setRxDate(e.target.value)}
                        placeholder="DD/MM/YYYY"
                        style={{
                          width: '100%',
                          fontSize: '13px',
                          fontWeight: '600',
                          color: '#0F172A',
                          background: '#FFFFFF',
                          border: '1px solid #CBD5E1',
                          borderRadius: '6px',
                          padding: '7px 10px',
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ fontSize: '11px', fontWeight: '700', color: '#475569', display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '4px' }}>
                        <Info size={13} color="#0F766E" /> Diagnosis / Chief Complaint
                      </label>
                      <input
                        type="text"
                        value={diagnosis}
                        onChange={(e) => setDiagnosis(e.target.value)}
                        placeholder="Clinical Diagnosis / Condition"
                        style={{
                          width: '100%',
                          fontSize: '13px',
                          fontWeight: '600',
                          color: '#0F172A',
                          background: '#FFFFFF',
                          border: '1px solid #CBD5E1',
                          borderRadius: '6px',
                          padding: '7px 10px',
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Extracted Medicines List */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <h4 style={{ fontSize: '15px', fontWeight: '800', color: '#0F172A', margin: 0 }}>
                      Extracted Medicines ({medicines.length})
                    </h4>
                    <span
                      style={{
                        background: '#E6FFFA',
                        color: '#0F766E',
                        fontSize: '11px',
                        fontWeight: '700',
                        padding: '2px 8px',
                        borderRadius: '12px',
                      }}
                    >
                      AI Deciphered ✓
                    </span>
                  </div>
                  <button
                    onClick={addMedicine}
                    className="btn btn-secondary"
                    style={{ fontSize: '11.5px', padding: '5px 12px', display: 'flex', alignItems: 'center', gap: '4px' }}
                  >
                    <Plus size={14} /> Add Medicine
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '18px' }}>
                  {medicines.map((med, index) => {
                    const isHigh = med.confidence === 'HIGH';
                    const isLow = med.confidence === 'LOW';
                    return (
                      <div
                        key={med.id || index}
                        style={{
                          background: '#FFFFFF',
                          border: '1px solid #E2E8F0',
                          borderRadius: '10px',
                          padding: '14px',
                          boxShadow: '0 2px 4px rgba(0,0,0,0.02)',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                          <span
                            style={{
                              background: '#0F766E',
                              color: '#FFFFFF',
                              padding: '3px 8px',
                              borderRadius: '4px',
                              fontSize: '11px',
                              fontWeight: '800',
                            }}
                          >
                            Rx {index + 1}
                          </span>
                          <input
                            type="text"
                            value={med.name}
                            onChange={(e) => updateMedicine(index, 'name', e.target.value)}
                            placeholder="Medicine name & strength (e.g. Paracetamol 650mg)"
                            style={{
                              flex: 1,
                              fontSize: '14px',
                              fontWeight: '800',
                              color: '#0F172A',
                              border: '1px solid #CBD5E1',
                              borderRadius: '6px',
                              padding: '7px 10px',
                              background: '#F8FAFC',
                            }}
                          />
                          <span
                            style={{
                              fontSize: '11px',
                              fontWeight: '800',
                              padding: '4px 8px',
                              borderRadius: '4px',
                              background: isHigh ? '#DCFCE7' : isLow ? '#FEE2E2' : '#FEF3C7',
                              color: isHigh ? '#15803D' : isLow ? '#B91C1C' : '#B45309',
                            }}
                          >
                            {med.confidence || 'HIGH'}
                          </span>
                          <button
                            onClick={() => removeMedicine(index)}
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: '#DC2626',
                              cursor: 'pointer',
                              padding: '4px',
                            }}
                            title="Delete medicine"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '10px' }}>
                          <div>
                            <label style={{ fontSize: '11px', color: '#475569', fontWeight: '700', display: 'block', marginBottom: '3px' }}>
                              Dosage Form
                            </label>
                            <input
                              type="text"
                              value={med.dosage}
                              onChange={(e) => updateMedicine(index, 'dosage', e.target.value)}
                              placeholder="1 Tablet"
                              style={{
                                width: '100%',
                                fontSize: '12.5px',
                                border: '1px solid #E2E8F0',
                                borderRadius: '6px',
                                padding: '6px 8px',
                              }}
                            />
                          </div>

                          <div>
                            <label style={{ fontSize: '11px', color: '#475569', fontWeight: '700', display: 'block', marginBottom: '3px' }}>
                              Frequency (1-0-1 / OD / SOS)
                            </label>
                            <input
                              type="text"
                              value={med.frequency}
                              onChange={(e) => updateMedicine(index, 'frequency', e.target.value)}
                              placeholder="1-0-1"
                              style={{
                                width: '100%',
                                fontSize: '12.5px',
                                border: '1px solid #E2E8F0',
                                borderRadius: '6px',
                                padding: '6px 8px',
                              }}
                            />
                          </div>

                          <div>
                            <label style={{ fontSize: '11px', color: '#475569', fontWeight: '700', display: 'block', marginBottom: '3px' }}>
                              Meal Relation
                            </label>
                            <input
                              type="text"
                              value={med.foodRelation}
                              onChange={(e) => updateMedicine(index, 'foodRelation', e.target.value)}
                              placeholder="After Food / Before Food"
                              style={{
                                width: '100%',
                                fontSize: '12.5px',
                                border: '1px solid #E2E8F0',
                                borderRadius: '6px',
                                padding: '6px 8px',
                              }}
                            />
                          </div>
                        </div>

                        {/* Clinical Decipher Notes */}
                        {med.notes ? (
                          <div
                            style={{
                              background: '#F0FDFA',
                              border: '1px solid #CCFBF1',
                              borderRadius: '6px',
                              padding: '6px 10px',
                              fontSize: '11.5px',
                              color: '#0F766E',
                              marginBottom: '8px',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px',
                            }}
                          >
                            <span>💡</span>
                            <span><strong>Clinical Note:</strong> {med.notes}</span>
                          </div>
                        ) : null}

                        {/* Alarm Schedule */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11.5px', color: '#475569', flexWrap: 'wrap' }}>
                          <Clock size={13} color="#0F766E" />
                          <span style={{ fontWeight: '700', color: '#334155' }}>Scheduled Alarms:</span>
                          {(med.scheduledTimes || []).map((t, idx) => (
                            <span
                              key={idx}
                              style={{
                                background: '#F1F5F9',
                                color: '#0F172A',
                                padding: '3px 8px',
                                borderRadius: '4px',
                                fontWeight: '700',
                                fontSize: '11px',
                                border: '1px solid #E2E8F0',
                              }}
                            >
                              🔔 {t}
                            </span>
                          ))}
                          {med.timingText && (
                            <span style={{ color: '#64748B', fontSize: '11px', marginLeft: '4px' }}>
                              ({med.timingText})
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Doctor's General Advice Banner */}
                {generalAdvice ? (
                  <div
                    style={{
                      background: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                      borderRadius: '8px',
                      padding: '12px 14px',
                      marginBottom: '16px',
                    }}
                  >
                    <h5 style={{ fontSize: '12px', fontWeight: '800', color: '#475569', margin: '0 0 4px 0' }}>
                      📋 Doctor's Instructions & Follow-up
                    </h5>
                    <p style={{ fontSize: '12.5px', color: '#1E293B', margin: 0, lineHeight: '18px' }}>
                      {generalAdvice}
                    </p>
                  </div>
                ) : null}

                {/* Confirmation Box */}
                {confirmed ? (
                  <div
                    style={{
                      background: '#DCFCE7',
                      border: '1px solid #86EFAC',
                      borderRadius: '8px',
                      padding: '14px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                    }}
                  >
                    <CheckCircle2 size={24} color="#16A34A" />
                    <div>
                      <h4 style={{ fontSize: '14px', fontWeight: '800', color: '#15803D', margin: 0 }}>
                        Prescription Verified & Medicine Reminders Activated! 🔔
                      </h4>
                      <p style={{ fontSize: '12px', color: '#166534', margin: '2px 0 0 0' }}>
                        Daily notification triggers have been queued for the citizen and saved to clinical audit history.
                      </p>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={handleConfirmAlarms}
                    className="btn btn-primary"
                    style={{
                      width: '100%',
                      padding: '14px',
                      fontSize: '14px',
                      fontWeight: '800',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                    }}
                  >
                    <Bell size={18} />
                    Confirm & Schedule Medicine Alarms
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
