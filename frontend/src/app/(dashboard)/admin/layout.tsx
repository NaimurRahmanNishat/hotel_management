// src/app/(dashboard)/admin/layout.tsx
import RoleGuard from '@/components/auth/RoleGuard';

const AdminLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <RoleGuard allowedUserTypes={['STAFF']} allowedRoles={['Admin', 'GM']}>
      {children}
    </RoleGuard>
  );
}

export default AdminLayout;
