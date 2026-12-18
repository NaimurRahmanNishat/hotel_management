// src/app/(dashboard)/pos/layout.tsx
import RoleGuard from '@/components/auth/RoleGuard';

const POSLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <RoleGuard allowedUserTypes={['STAFF']} allowedRoles={['Admin', 'GM', 'Chef', 'FrontDesk']}>
      {children}
    </RoleGuard>
  )
}

export default POSLayout;
