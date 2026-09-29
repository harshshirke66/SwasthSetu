'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  Bell,
  LogOut,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Inbox,
  Menu,
} from 'lucide-react';
import { useMobileNav } from '@/components/AdminLayoutShell';

interface RealAlertItem {
  id: string;
  type: string;
  title: string;
  time: string;
  desc: string;
}

export default function Header({
  title = 'Executive Command Center',
  subtitle = 'Real-time overview of community health surveillance, household visits & field workforce',
}: {
  title?: string;
  subtitle?: string;
}) {
  const router = useRouter();
  const { toggle } = useMobileNav();
  const [showNotifs, setShowNotifs] = useState(false);
  const [alerts, setAlerts] = useState<RealAlertItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [currentTime, setCurrentTime] = useState<string>('');

  const notifRef = useRef<HTMLDivElement>(null);

  // Live timer ticker
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Fetch real alerts from live database
  const fetchAlerts = async () => {
    try {
      const res = await fetch('/api/admin/alerts');
      const data = await res.json();
      if (data.success && Array.isArray(data.alerts)) {
        setAlerts(data.alerts);
        setUnreadCount(data.alerts.length);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 30000);
    return () => clearInterval(interval);
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotifs(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    router.push('/login');
    router.refresh();
  };

  return (
    <header className="top-navbar">
      <div className="page-title-group">
        <button
          type="button"
          onClick={toggle}
          className="mobile-menu-trigger"
          title="Open navigation menu"
          aria-label="Open navigation menu"
        >
          <Menu size={20} color="#0F766E" />
        </button>
        <div className="title-text-col">
          <div className="title-row">
            <h1>{title}</h1>
          </div>
          <p>{subtitle}</p>
        </div>
      </div>

      <div className="top-actions-group">
        {/* Live Timer Status Pill */}
        <div className="system-status-pill">
          <span className="status-dot-pulse" />
          <span className="status-label">LIVE GRID</span>
          {currentTime && <span className="status-time">• {currentTime}</span>}
        </div>

        {/* Real Live Notification Bell */}
        <div className="notif-dropdown-wrapper" ref={notifRef}>
          <button
            onClick={() => {
              setShowNotifs(!showNotifs);
              if (!showNotifs) setUnreadCount(0);
            }}
            className={`header-icon-btn ${showNotifs ? 'active' : ''}`}
            title="Operational Alerts"
          >
            <Bell size={18} color="#0F766E" />
            {unreadCount > 0 && <span className="notif-badge">{unreadCount}</span>}
          </button>

          {showNotifs && (
            <div className="notif-popover">
              <div className="notif-popover-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <strong>Real-Time Alerts</strong>
                  <span className="notif-live-badge">Live DB</span>
                </div>
                {alerts.length > 0 && (
                  <button onClick={() => setUnreadCount(0)} className="mark-read-btn">
                    Mark Read
                  </button>
                )}
              </div>

              <div className="notif-list">
                {alerts.length > 0 ? (
                  alerts.map((n) => (
                    <div key={n.id} className={`notif-item notif-${n.type}`}>
                      <div className="notif-icon-col">
                        {n.type === 'urgent' ? (
                          <AlertTriangle size={16} color="#DC2626" />
                        ) : n.type === 'warning' ? (
                          <Clock size={16} color="#D97706" />
                        ) : (
                          <CheckCircle2 size={16} color="#059669" />
                        )}
                      </div>
                      <div className="notif-text-col">
                        <div className="notif-item-title-row">
                          <span className="notif-item-title">{n.title}</span>
                          <span className="notif-item-time">{n.time}</span>
                        </div>
                        <p className="notif-item-desc">{n.desc}</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div style={{ padding: '36px 20px', textAlign: 'center', color: '#64748B' }}>
                    <Inbox
                      size={32}
                      color="#94A3B8"
                      style={{ margin: '0 auto 10px auto', display: 'block' }}
                    />
                    <strong style={{ fontSize: '13.5px', color: '#1E293B', display: 'block' }}>
                      No Active Alerts
                    </strong>
                    <p style={{ fontSize: '12px', marginTop: '4px', lineHeight: '1.4' }}>
                      All doorstep requests and worker approvals in the database are currently clear.
                    </p>
                  </div>
                )}
              </div>

              <div className="notif-popover-footer">
                <span>Real-time feed connected to Neon PostgreSQL</span>
              </div>
            </div>
          )}
        </div>

        {/* Clean Sign Out Button */}
        <button
          onClick={handleLogout}
          className="header-logout-btn"
          title="Sign Out of Portal"
        >
          <LogOut size={15} />
          <span className="header-logout-text">Sign Out</span>
        </button>
      </div>
    </header>
  );
}
