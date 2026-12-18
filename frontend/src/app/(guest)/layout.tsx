// src/app/(guest)/layout.tsx
import RoleGuard from '@/components/auth/RoleGuard';
import React from 'react'

const Layout = ({ children }: { children: React.ReactNode }) => {
  return (
    <RoleGuard allowedUserTypes={['GUEST', 'STAFF']}>
      <div className="min-h-screen bg-slate-950 text-white">{children}</div>
    </RoleGuard>
  )
}

export default Layout;
