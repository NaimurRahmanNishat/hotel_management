// src/app/(dashboard)/housekeeping/layout.tsx
import RoleGuard from '@/components/auth/RoleGuard';

const HousekeepingLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <RoleGuard allowedUserTypes={['STAFF']} allowedRoles={['Admin', 'GM', 'FrontDesk', 'HK']}>
      {children}
    </RoleGuard>
  )
}

export default HousekeepingLayout
