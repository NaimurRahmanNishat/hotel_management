// src/app/(dashboard)/inventory/layout.tsx
import RoleGuard from '@/components/auth/RoleGuard';

const InventoryLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <RoleGuard
      allowedUserTypes={['STAFF']}
      allowedRoles={['Admin', 'GM', 'Accountant', 'Chef', 'HK']}
    >
      {children}
    </RoleGuard>
  )
}

export default InventoryLayout;
