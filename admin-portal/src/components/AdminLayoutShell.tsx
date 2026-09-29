'use client';

import React, { useState, createContext, useContext } from 'react';
import { usePathname } from 'next/navigation';
import Sidebar from '@/components/Sidebar';

interface MobileNavContextType {
  isOpen: boolean;
  open: () => void;
  close: () => void;
  toggle: () => void;
}

export const MobileNavContext = createContext<MobileNavContextType>({
  isOpen: false,
  open: () => {},
  close: () => {},
  toggle: () => {},
});

export const useMobileNav = () => useContext(MobileNavContext);

export default function AdminLayoutShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isLoginPage = pathname === '/login';
  const [isOpen, setIsOpen] = useState(false);

  const open = () => setIsOpen(true);
  const close = () => setIsOpen(false);
  const toggle = () => setIsOpen((prev) => !prev);

  if (isLoginPage) {
    return <main className="auth-viewport-container">{children}</main>;
  }

  return (
    <MobileNavContext.Provider value={{ isOpen, open, close, toggle }}>
      <div className="app-container">
        <Sidebar />
        {isOpen && <div className="sidebar-backdrop" onClick={close} />}
        <div className="main-wrapper">{children}</div>
      </div>
    </MobileNavContext.Provider>
  );
}
