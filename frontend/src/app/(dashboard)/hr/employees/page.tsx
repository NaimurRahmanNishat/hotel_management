// src/app/(dashboard)/hr/employees/page.tsx
'use client';
import { FormEvent, useState } from 'react';
import {
  useCreateDepartmentMutation,
  useCreateEmployeeMutation,
  useGetDepartmentsQuery,
  useGetEmployeesQuery,
} from '@/redux/api/hrApi';

const EmployeesPage = () => {
  const { data: departments = [] } = useGetDepartmentsQuery();
  const { data: employees = [], isLoading: loadingEmployees } = useGetEmployeesQuery();
  const [createDepartment, { isLoading: savingDept }] = useCreateDepartmentMutation();
  const [createEmployee, { isLoading: savingEmp }] = useCreateEmployeeMutation();

  const [deptName, setDeptName] = useState('');
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState({
    email: '',
    password: '',
    role: 'FrontDesk',
    department_id: '',
    employee_code: '',
    designation: '',
    base_salary: '',
    joining_date: '',
    nid: '',
    bank_account: '',
  });

  const handleCreateDept = async (e: FormEvent) => {
    e.preventDefault();
    if (!deptName.trim()) return;
    setMsg('');
    try {
      await createDepartment({ name: deptName.trim() }).unwrap();
      setDeptName('');
      setMsg('Department added!');
    } catch {
      setMsg('Failed to add department (name may already exist).');
    }
  };

  const handleCreateStaff = async (e: FormEvent) => {
    e.preventDefault();
    setMsg('');
    try {
      await createEmployee({
        ...form,
        department_id: Number(form.department_id),
      }).unwrap();
      setMsg('Staff account created successfully!');
      setForm({
        email: '',
        password: '',
        role: 'FrontDesk',
        department_id: '',
        employee_code: '',
        designation: '',
        base_salary: '',
        joining_date: '',
        nid: '',
        bank_account: '',
      });
    } catch (err: unknown) {
      const apiErr = err as { data?: { detail?: unknown } };
      setMsg(
        typeof apiErr?.data?.detail === 'string'
          ? apiErr.data.detail
          : 'Failed to create staff. Check email, unique employee code, or password (min 10 chars).'
      );
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-amber-400">HR Staff &amp; Departments</h1>
        {msg && (
          <span className="rounded-lg border border-amber-400/40 bg-amber-500/10 px-4 py-1.5 text-sm text-amber-300">
            {msg}
          </span>
        )}
      </div>

      {/* Add Department */}
      <form
        onSubmit={handleCreateDept}
        className="flex flex-wrap gap-3 rounded-xl border border-slate-800 bg-slate-900 p-5"
      >
        <input
          type="text"
          required
          placeholder="New Department (e.g. Front Office, F&B, Housekeeping)"
          value={deptName}
          onChange={(e) => setDeptName(e.target.value)}
          className="flex-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        />
        <button
          type="submit"
          disabled={savingDept}
          className="rounded-lg bg-amber-500 px-5 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400"
        >
          {savingDept ? 'Adding...' : 'Add Department'}
        </button>
      </form>

      {/* Create Staff Form */}
      <form
        onSubmit={handleCreateStaff}
        className="grid gap-4 rounded-xl border border-slate-800 bg-slate-900 p-6 md:grid-cols-3"
      >
        <h2 className="text-base font-semibold text-white md:col-span-3">Onboard New Staff</h2>

        <input
          type="email"
          required
          placeholder="Staff Email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        />
        <input
          type="password"
          required
          placeholder="Password (min 10 chars)"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        />
        <select
          value={form.role}
          onChange={(e) => setForm({ ...form, role: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        >
          <option value="GM">GM</option>
          <option value="HR">HR</option>
          <option value="FrontDesk">FrontDesk</option>
          <option value="HK">Housekeeping (HK)</option>
          <option value="Chef">Chef</option>
          <option value="Accountant">Accountant</option>
        </select>

        <select
          required
          value={form.department_id}
          onChange={(e) => setForm({ ...form, department_id: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        >
          <option value="">Select Department</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        <input
          type="text"
          required
          placeholder="Employee Code (e.g. EMP-101)"
          value={form.employee_code}
          onChange={(e) => setForm({ ...form, employee_code: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        />
        <input
          type="text"
          required
          placeholder="Designation (e.g. Front Desk Officer)"
          value={form.designation}
          onChange={(e) => setForm({ ...form, designation: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        />
        <input
          type="number"
          required
          placeholder="Base Salary (BDT)"
          value={form.base_salary}
          onChange={(e) => setForm({ ...form, base_salary: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        />
        <input
          type="date"
          required
          value={form.joining_date}
          onChange={(e) => setForm({ ...form, joining_date: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        />
        <input
          type="text"
          placeholder="NID Number (Encrypted in DB)"
          value={form.nid}
          onChange={(e) => setForm({ ...form, nid: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
        />
        <input
          type="text"
          placeholder="Bank Account (Encrypted in DB)"
          value={form.bank_account}
          onChange={(e) => setForm({ ...form, bank_account: e.target.value })}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white md:col-span-2"
        />

        <button
          type="submit"
          disabled={savingEmp}
          className="rounded-lg bg-amber-500 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400"
        >
          {savingEmp ? 'Creating...' : 'Create Staff Account'}
        </button>
      </form>

      {/* Staff Directory Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900">
        {loadingEmployees ? (
          <p className="p-6 text-sm text-slate-400">Loading staff directory...</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 text-slate-400">
              <tr>
                <th className="p-4">Code</th>
                <th className="p-4">Email</th>
                <th className="p-4">Role</th>
                <th className="p-4">Department</th>
                <th className="p-4">Designation</th>
                <th className="p-4">NID (Masked)</th>
                <th className="p-4">Status</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((emp) => (
                <tr key={emp.id} className="border-b border-slate-800/50">
                  <td className="p-4 font-mono text-amber-400">{emp.employee_code}</td>
                  <td className="p-4">{emp.email}</td>
                  <td className="p-4">{emp.role}</td>
                  <td className="p-4">{emp.department_name}</td>
                  <td className="p-4 text-slate-300">{emp.designation}</td>
                  <td className="p-4 font-mono text-slate-400">{emp.masked_nid || '-'}</td>
                  <td className="p-4">{emp.employment_status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default EmployeesPage;
