// src/app/(dashboard)/housekeeping/tasks/page.tsx
'use client';
import { useState } from 'react';
import {
  useGetHousekeepingTasksQuery,
  useUpdateHousekeepingTaskMutation,
} from '@/redux/api/operationsApi';

const HousekeepingTasksPage = () => {
  const [statusFilter, setStatusFilter] = useState('');
  const { data: tasks = [], isLoading } = useGetHousekeepingTasksQuery(statusFilter || undefined);
  const [updateTask] = useUpdateHousekeepingTaskMutation();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-amber-400">Housekeeping Tasks</h1>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
        >
          <option value="">All Tasks</option>
          <option value="Pending">Pending</option>
          <option value="In_Progress">In Progress</option>
          <option value="Clean">Clean</option>
          <option value="Inspected">Inspected</option>
        </select>
      </div>

      {isLoading ? (
        <p className="text-sm text-slate-400">Loading tasks...</p>
      ) : tasks.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-8 text-center text-sm text-slate-400">
          No housekeeping tasks right now. Checkout cleans appear here automatically!
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {tasks.map((task) => (
            <div key={task.id} className="rounded-xl border border-slate-800 bg-slate-900 p-5">
              <div className="flex items-center justify-between">
                <span className="text-lg font-bold text-white">Room {task.room_number}</span>
                <span className="rounded bg-amber-500/20 px-2 py-0.5 text-xs text-amber-300">
                  {task.task_type}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-400">Floor {task.floor}</p>
              {task.notes && <p className="mt-2 text-xs text-slate-300">{task.notes}</p>}

              <div className="mt-4 flex items-center justify-between">
                <span className="text-xs text-slate-400">
                  {task.inspected_by_code ? `Inspected by ${task.inspected_by_code}` : task.status}
                </span>
                <select
                  value={task.status}
                  onChange={(e) => updateTask({ id: task.id, status: e.target.value })}
                  className="rounded border border-slate-700 bg-slate-800 px-2 py-1 text-xs text-white"
                >
                  <option value="Pending">Pending (Dirty)</option>
                  <option value="In_Progress">In Progress (Cleaning)</option>
                  <option value="Clean">Clean</option>
                  <option value="Inspected">Inspected (Ready)</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default HousekeepingTasksPage;
