// src/app/(dashboard)/finance/layout.tsx
import RoleGuard from '@/components/auth/RoleGuard';

const FinanceLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <RoleGuard allowedUserTypes={['STAFF']} allowedRoles={['Admin', 'GM', 'Accountant']}>
      {children}
    </RoleGuard>
  )
}

export default FinanceLayout;
