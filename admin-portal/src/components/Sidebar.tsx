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
  Coins,
  Baby,
} from 'lucide-react';
import { useMobileNav } from '@/components/AdminLayoutShell';

type NavItem = {
  href: string;
  label: string;
  icon: any;
  badge?: string;
};

const WORKFLOW_NAV_ITEMS: NavItem[] = [
  { href: '/', label: 'Command Center', icon: LayoutDashboard },
  { href: '/requests', label: '1. Visit Requests', icon: CalendarCheck2, badge: 'BOOKINGS' },
  { href: '/allocation', label: '2. Smart Dispatch', icon: GitPullRequest, badge: 'ASSIGN' },
  { href: '/visits', label: '3. Completed Visits & Audit', icon: ShieldCheck, badge: 'APPROVE' },
  { href: '/incentives', label: '4. Incentive Ledger', icon: Wallet, badge: 'PAYOUTS' },
];

const REGISTRY_NAV_ITEMS: NavItem[] = [
  { href: '/surveillance', label: 'Disease Outbreak GIS Map', icon: Activity, badge: 'LIVE' },
  { href: '/nutrition', label: 'Newborn & Child Nutrition', icon: Baby, badge: 'CHILD' },
  { href: '/citizens', label: 'Citizens & Family Roster', icon: Home },
  { href: '/workers', label: 'Worker Approvals & Roster', icon: UserCheck },
  { href: '/incentive-rates', label: 'Worker Income & Rates', icon: Coins, badge: 'PRICING' },
  { href: '/vaccines', label: 'Immunization & Vaccines', icon: Syringe },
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
          <img src="/logo.png" alt="SwasthSetu Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h2 className="brand-title">SwasthSetu</h2>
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
        {/* Section 1: End-to-End Field Visit Lifecycle */}
        <span className="nav-section-label">Field Visit Lifecycle</span>
        {WORKFLOW_NAV_ITEMS.map((item) => {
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

        {/* Section 2: Clinical Registries & GIS */}
        <span className="nav-section-label" style={{ marginTop: '16px' }}>
          Clinical Registries & GIS
        </span>
        {REGISTRY_NAV_ITEMS.map((item) => {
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
