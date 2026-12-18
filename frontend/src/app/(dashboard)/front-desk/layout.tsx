// src/app/(dashboard)/front-desk/layout.tsx
import RoleGuard from '@/components/auth/RoleGuard';

const FrontDeskLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <RoleGuard allowedUserTypes={['STAFF']} allowedRoles={['Admin', 'GM', 'FrontDesk']}>
      {children}
    </RoleGuard>
  )
}

export default FrontDeskLayout;
