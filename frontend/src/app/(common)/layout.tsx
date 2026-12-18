// src/app/(common)/layout.tsx
import PublicFooter from '@/components/layout/PublicFooter';
import PublicNavbar from '@/components/layout/PublicNavbar';
import React from 'react'

const Layout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div>
      <PublicNavbar />
      <main>{children}</main>
      <PublicFooter />
    </div>
  )
}

export default Layout;
