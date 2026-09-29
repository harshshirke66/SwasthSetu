'use client';

import React, { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  HeartPulse,
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const from = searchParams.get('from') || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          password: password.trim(),
          rememberMe,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Authentication rejected. Please check your credentials.');
      }

      router.push(from);
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'Failed to authenticate. Please verify credentials.');
      setLoading(false);
    }
  };

  return (
    <div className="portal-auth-card">
      {/* Official Government Header Banner */}
      <div className="auth-card-topbar">
        <div className="auth-brand-cluster">
          <div className="auth-brand-icon" style={{ background: '#FFFFFF', padding: '4px', overflow: 'hidden' }}>
            <img src="/logo.png" alt="SwasthyaSetu Official Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          </div>
          <div>
            <h1 className="auth-brand-title">SwasthyaSetu</h1>
            <span className="auth-brand-caption">District Health Command Center</span>
          </div>
        </div>

        <div className="auth-status-badge">
          <span className="status-dot-pulse" />
          <span>OFFICIAL GOV CONSOLE</span>
        </div>
      </div>

      {/* Main Authentication Form */}
      <div className="auth-card-body">
        <div className="auth-form-heading">
          <div className="auth-pill-clearance">
            <ShieldCheck size={13} color="#0F766E" />
            <span>LEVEL-4 ADMINISTRATIVE CLEARANCE</span>
          </div>
          <h2>Officer Authentication</h2>
          <p>Provide your designated credentials to access the central operations grid.</p>
        </div>

        {error && (
          <div className="login-error-alert">
            <AlertCircle size={17} color="#EF4444" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label htmlFor="admin-email" className="form-label">
              Official Email / Officer ID
            </label>
            <div className="input-with-icon">
              <Mail size={18} className="field-icon" />
              <input
                id="admin-email"
                type="text"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. admin@swasthyasetu.gov.in"
                className="form-input"
                autoComplete="username"
              />
            </div>
          </div>

          <div className="form-group">
            <div className="label-row">
              <label htmlFor="admin-password" className="form-label">
                Security Passcode
              </label>
              <span className="password-hint">Case-sensitive</span>
            </div>
            <div className="input-with-icon">
              <Lock size={18} className="field-icon" />
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter security key"
                className="form-input"
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="password-toggle-btn"
                tabIndex={-1}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div className="form-options-row">
            <label className="remember-checkbox-label">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              <span>Keep terminal session active</span>
            </label>
            <span className="secure-badge">
              <CheckCircle2 size={13} color="#10B981" /> 256-Bit SSL
            </span>
          </div>

          <button type="submit" disabled={loading} className="login-submit-btn">
            {loading ? (
              <div className="btn-spinner-row">
                <div className="spinner-dots" />
                <span>Verifying Clearance...</span>
              </div>
            ) : (
              <>
                <span>Enter Command Center</span>
                <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>

        <div className="auth-card-footer">
          <p>
            National Health Mission (NHM) • Directorate of Public Health & Family Welfare
          </p>
          <span className="compliance-sub">
            Adherence to Digital Personal Data Protection Act (DPDP) mandated
          </span>
        </div>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <div className="login-page-container">
      {/* Background ambient lighting */}
      <div className="login-bg-glow glow-1" />
      <div className="login-bg-glow glow-2" />

      <Suspense
        fallback={
          <div className="portal-auth-card" style={{ padding: '60px', textAlign: 'center' }}>
            <div
              className="spinner-dots"
              style={{
                width: '32px',
                height: '32px',
                borderColor: '#0F766E',
                borderTopColor: 'transparent',
                margin: '0 auto',
              }}
            />
          </div>
        }
      >
        <LoginForm />
      </Suspense>
    </div>
  );
}
