// src/redux/api/hrApi.ts
import { baseApi } from './baseApi';

export interface Department {
  id: number;
  name: string;
  head_of_dept: string | null;
}

export interface EmployeeProfile {
  id: string;
  employee_code: string;
  email: string;
  role: string;
  department_name: string;
  designation: string;
  joining_date: string;
  employment_status: string;
  is_active: boolean;
  masked_nid: string | null;
}

export interface CreateStaffRequest {
  email: string;
  password: string;
  role: string;
  department_id: number;
  employee_code: string;
  designation: string;
  base_salary: string;
  joining_date: string;
  nid?: string;
  bank_account?: string;
}

export interface Shift {
  id: number;
  name: string;
  start_time: string;
  end_time: string;
}

export interface Roster {
  id: string;
  employee: string;
  employee_code: string;
  shift: number;
  shift_name: string;
  work_date: string;
  is_off_day: boolean;
}

export interface Attendance {
  id: string;
  employee: string;
  employee_code: string;
  date: string;
  check_in: string | null;
  check_out: string | null;
  biometric_device_ref: string | null;
  status: 'Present' | 'Late' | 'Half_Day' | 'Absent';
  overtime_hours: string;
}

export interface LeaveRequest {
  id: string;
  employee: string;
  employee_code: string;
  leave_type: 'Annual' | 'Sick' | 'Casual' | 'Unpaid';
  start_date: string;
  end_date: string;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  approved_by_code: string | null;
}

export interface Payroll {
  id: string;
  employee: string;
  employee_code: string;
  designation: string;
  month: number;
  year: number;
  base_pay: string;
  service_charge_share: string;
  overtime_pay: string;
  deductions: string;
  net_salary: string;
  status: 'Draft' | 'Approved' | 'Paid';
  paid_at: string | null;
}

export const hrApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // Departments & Employees
    getDepartments: builder.query<Department[], void>({
      query: () => '/hr/departments/',
      providesTags: ['Employee'],
    }),
    createDepartment: builder.mutation<Department, { name: string }>({
      query: (body) => ({
        url: '/hr/departments/',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Employee'],
    }),
    getEmployees: builder.query<EmployeeProfile[], void>({
      query: () => '/hr/employees/',
      providesTags: ['Employee'],
      keepUnusedDataFor: 0, // সংবেদনশীল PII ক্যাশে না রাখা
    }),
    createEmployee: builder.mutation<EmployeeProfile, CreateStaffRequest>({
      query: (body) => ({
        url: '/hr/employees/',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Employee'],
    }),

    // Shifts & Rosters
    getShifts: builder.query<Shift[], void>({
      query: () => '/hr/shifts/',
      providesTags: ['Roster'],
    }),
    createShift: builder.mutation<Shift, { name: string; start_time: string; end_time: string }>({
      query: (body) => ({ url: '/hr/shifts/', method: 'POST', body }),
      invalidatesTags: ['Roster'],
    }),
    getRosters: builder.query<Roster[], void>({
      query: () => '/hr/rosters/',
      providesTags: ['Roster'],
    }),
    createRoster: builder.mutation<
      Roster,
      { employee: string; shift: number; work_date: string; is_off_day?: boolean }
    >({
      query: (body) => ({ url: '/hr/rosters/', method: 'POST', body }),
      invalidatesTags: ['Roster'],
    }),

    // Attendance
    getAttendances: builder.query<Attendance[], void>({
      query: () => '/hr/attendances/',
      providesTags: ['Attendance'],
    }),
    createAttendance: builder.mutation<
      Attendance,
      { employee: string; date: string; status: string; overtime_hours?: string }
    >({
      query: (body) => ({ url: '/hr/attendances/', method: 'POST', body }),
      invalidatesTags: ['Attendance'],
    }),

    // Leave Requests
    getLeaveRequests: builder.query<LeaveRequest[], void>({
      query: () => '/hr/leaves/',
      providesTags: ['Employee'],
    }),
    createLeaveRequest: builder.mutation<
      LeaveRequest,
      { employee: string; leave_type: string; start_date: string; end_date: string; reason: string }
    >({
      query: (body) => ({ url: '/hr/leaves/', method: 'POST', body }),
      invalidatesTags: ['Employee'],
    }),
    actionLeaveRequest: builder.mutation<LeaveRequest, { id: string; status: 'Approved' | 'Rejected' }>({
      query: ({ id, status }) => ({
        url: `/hr/leaves/${id}/action/`,
        method: 'PATCH',
        body: { status },
      }),
      invalidatesTags: ['Employee'],
    }),

    // Payroll (10% Service Charge Distribution)
    getPayrolls: builder.query<Payroll[], void>({
      query: () => '/hr/payrolls/',
      providesTags: ['Payroll'],
      keepUnusedDataFor: 0, // বেতন সংক্রান্ত ডেটা র‍্যামে ক্যাশ না রাখা
    }),
    generatePayroll: builder.mutation<Payroll[], { month: number; year: number }>({
      query: (body) => ({ url: '/hr/payrolls/', method: 'POST', body }),
      invalidatesTags: ['Payroll'],
    }),
    markPayrollPaid: builder.mutation<Payroll, string>({
      query: (id) => ({ url: `/hr/payrolls/${id}/pay/`, method: 'POST' }),
      invalidatesTags: ['Payroll'],
    }),
  }),
});

export const {
  useGetDepartmentsQuery,
  useCreateDepartmentMutation,
  useGetEmployeesQuery,
  useCreateEmployeeMutation,
  useGetShiftsQuery,
  useCreateShiftMutation,
  useGetRostersQuery,
  useCreateRosterMutation,
  useGetAttendancesQuery,
  useCreateAttendanceMutation,
  useGetLeaveRequestsQuery,
  useCreateLeaveRequestMutation,
  useActionLeaveRequestMutation,
  useGetPayrollsQuery,
  useGeneratePayrollMutation,
  useMarkPayrollPaidMutation,
} = hrApi;
