// src/app/(dashboard)/layout.tsx
'use client';
import { useState } from 'react';
import RoleGuard from '@/components/auth/RoleGuard';
import DashboardSidebar from '@/components/layout/DashboardSidebar';
import DashboardTopbar from '@/components/layout/DashboardTopbar';
import HotelWebSocketListener from '@/components/layout/HotelWebSocketListener';

const DashboardLayout = ({ children }: { children: React.ReactNode }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <RoleGuard allowedUserTypes={['STAFF']}>
      <HotelWebSocketListener />
      <div className="flex h-screen overflow-hidden bg-slate-950 text-white">
        <DashboardSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <DashboardTopbar onMenuClick={() => setSidebarOpen(true)} />
          <main className="flex-1 overflow-y-auto p-6">{children}</main>
        </div>
      </div>
    </RoleGuard>
  );
};

export default DashboardLayout;
