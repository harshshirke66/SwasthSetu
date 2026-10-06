'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  GitPullRequest,
  ShieldCheck,
  Wallet,
  Home,
  CalendarCheck2,
  Syringe,
  UserCheck,
  LogOut,
  X,
  Activity,
  FileText,
} from 'lucide-react';
import { useMobileNav } from '@/components/AdminLayoutShell';

type NavItem = {
  href: string;
  label: string;
  icon: any;
  badge?: string;
};

const CITIZEN_NAV_ITEMS: NavItem[] = [
  { href: '/', label: 'Executive Command Center', icon: LayoutDashboard },
  { href: '/surveillance', label: 'Disease Outbreak GIS Map', icon: Activity, badge: 'LIVE' },
  { href: '/citizens', label: 'Citizens & Family Roster', icon: Home },
  { href: '/requests', label: 'Doorstep Visit Requests', icon: CalendarCheck2 },
  { href: '/vaccines', label: 'Immunization & Vaccines', icon: Syringe },
  { href: '/prescriptions', label: 'Doctor Prescription OCR', icon: FileText, badge: 'AI' },
];

const WORKER_NAV_ITEMS: NavItem[] = [
  { href: '/workers', label: 'Worker Approvals & Roster', icon: UserCheck },
  { href: '/allocation', label: 'Smart Allocation Engine', icon: GitPullRequest },
  { href: '/visits', label: 'Geofenced Visit Proofs', icon: ShieldCheck },
  { href: '/incentives', label: 'Incentive Ledger', icon: Wallet },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { isOpen, close } = useMobileNav();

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
    <aside className={`sidebar ${isOpen ? 'mobile-open' : ''}`}>
      <div className="sidebar-header">
        <div className="brand-icon-box" style={{ background: '#FFFFFF', padding: '4px', overflow: 'hidden' }}>
          <img src="/logo.png" alt="SwasthyaSetu Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h2 className="brand-title">SwasthyaSetu</h2>
          <span className="brand-sub">District Health Command</span>
        </div>
        <button
          onClick={close}
          className="sidebar-close-btn"
          title="Close navigation menu"
          aria-label="Close navigation menu"
        >
          <X size={18} />
        </button>
      </div>

      <nav className="sidebar-nav">
        {/* Section 1: Citizens & Household Health */}
        <span className="nav-section-label">Citizen & Family Health</span>
        {CITIZEN_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={close}
              className={`nav-item ${isActive ? 'active' : ''}`}
            >
              <Icon size={18} />
              <span>{item.label}</span>
              {item.badge && <span className="nav-badge">{item.badge}</span>}
            </Link>
          );
        })}

        {/* Section 2: Field Healthcare Operations */}
        <span className="nav-section-label" style={{ marginTop: '16px' }}>
          Field Healthcare Workforce
        </span>
        {WORKER_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={close}
              className={`nav-item ${isActive ? 'active' : ''}`}
            >
              <Icon size={18} />
              <span>{item.label}</span>
              {item.badge && <span className="nav-badge">{item.badge}</span>}
            </Link>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div className="admin-avatar">AD</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="admin-info-name">Administrator</div>
          <div className="admin-info-role">Central Command</div>
        </div>
        <button
          onClick={handleLogout}
          className="sidebar-logout-btn"
          title="Sign Out of Portal"
        >
          <LogOut size={16} />
        </button>
      </div>
    </aside>
  );
}
