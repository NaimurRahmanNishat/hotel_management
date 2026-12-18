// src/app/(dashboard)/admin/audit-logs/page.tsx
'use client';
import { useState } from 'react';
import { useGetAuditLogsQuery } from '@/redux/api/operationsApi';

const AuditLogsPage = () => {
  const [actionFilter, setActionFilter] = useState('');
  const { data: logs = [], isLoading } = useGetAuditLogsQuery({
    action: actionFilter || undefined,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-amber-400">Security Audit Logs</h1>
          <p className="text-sm text-slate-400">Immutable compliance trail (PII Views, Voids, Payments)</p>
        </div>
        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
        >
          <option value="">All Actions</option>
          <option value="VIEW_PII">VIEW_PII</option>
          <option value="VOID">VOID</option>
          <option value="CREATE">CREATE</option>
          <option value="UPDATE">UPDATE</option>
          <option value="LOGIN_FAIL">LOGIN_FAIL</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900">
        {isLoading ? (
          <p className="p-6 text-sm text-slate-400">Loading audit trail...</p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 text-slate-400">
              <tr>
                <th className="p-4">Timestamp</th>
                <th className="p-4">User</th>
                <th className="p-4">Action</th>
                <th className="p-4">Table</th>
                <th className="p-4">IP Address</th>
                <th className="p-4">Payload</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id} className="border-b border-slate-800/50">
                  <td className="p-4 text-slate-400">{new Date(log.timestamp).toLocaleString()}</td>
                  <td className="p-4 text-white">{log.user_email || 'System'}</td>
                  <td className="p-4">
                    <span className="rounded bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-300">
                      {log.action}
                    </span>
                  </td>
                  <td className="p-4 font-mono">{log.table_name}</td>
                  <td className="p-4 font-mono text-slate-400">{log.ip_address || '-'}</td>
                  <td className="max-w-xs truncate p-4 font-mono text-slate-300">
                    {JSON.stringify(log.old_and_new_data)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default AuditLogsPage;
