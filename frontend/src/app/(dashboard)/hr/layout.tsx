// src/app/(dashboard)/hr/layout.tsx
import RoleGuard from '@/components/auth/RoleGuard';

const HRLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <RoleGuard allowedUserTypes={['STAFF']} allowedRoles={['Admin', 'GM', 'HR']}>
      {children}
    </RoleGuard>
  );
}

export default HRLayout;
