export type Role = 'TIER1_GLOBAL_ADMIN' | 'TIER2_BRAND_MANAGER' | 'TIER3_EMPLOYEE';
export type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type LeaveType = 'VACATION' | 'SICK' | 'PERSONAL' | 'UNPAID';
export type AttendanceStatus = 'PRESENT' | 'LATE' | 'ABSENT';
export type ChatRoomType = 'ANNOUNCEMENT' | 'GENERAL' | 'DIRECT';
export type MessageStatus = 'SENT' | 'DELIVERED' | 'READ';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  jobTitle: string | null;
  avatarUrl: string | null;
  brandId: string | null;
  brand?: { id: string; name: string } | null;
  isActive: boolean;
  onLeaveToday?: boolean;
  createdAt: string;
}

export interface Brand {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  _count?: { users: number };
}

export interface AttendanceRecord {
  id: string;
  userId: string;
  date: string;
  checkIn: string | null;
  checkOut: string | null;
  status: AttendanceStatus;
  note: string | null;
  user?: Pick<User, 'id' | 'firstName' | 'lastName' | 'email'>;
}

export type AttendanceDayStatus = AttendanceStatus | 'ON_LEAVE' | 'OFF' | 'PENDING';

export interface WorkPolicy {
  id: string | null;
  brandId: string | null;
  workdayStartMin: number;
  lateAfterMin: number;
  workdayEndMin: number;
  standardMinutes: number;
  workdays: number[];
  annualLeaveDays: number;
  sickDays: number;
}

export interface UserAttendanceProfile {
  user: User;
  policy: WorkPolicy;
  days: {
    date: string;
    status: AttendanceDayStatus;
    checkIn: string | null;
    checkOut: string | null;
    workedMinutes: number;
    earlyDeparture: boolean;
    note: string | null;
  }[];
}

export interface LeaveRequest {
  id: string;
  userId: string;
  brandId: string;
  type: LeaveType;
  status: LeaveStatus;
  startDate: string;
  endDate: string;
  reason: string;
  reviewNote: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
  user?: Pick<User, 'id' | 'firstName' | 'lastName' | 'email'>;
  reviewer?: Pick<User, 'id' | 'firstName' | 'lastName'> | null;
}

export interface ChatRoom {
  id: string;
  name: string;
  type: ChatRoomType;
  isDefault: boolean;
  brandId: string | null;
  _count?: { messages: number };
  members?: {
    userId: string;
    lastReadAt: string | null;
    user: Pick<User, 'id' | 'firstName' | 'lastName' | 'email'>;
  }[];
}

export interface Message {
  id: string;
  content: string;
  chatRoomId: string;
  senderId: string;
  status: MessageStatus;
  createdAt: string;
  editedAt: string | null;
  sender: {
    id: string;
    firstName: string;
    lastName: string;
    avatarUrl: string | null;
  };
}

export interface PaginatedResponse<T> {
  records?: T[];
  messages?: T[];
  total: number;
  page: number;
  limit: number;
  totalPages?: number;
}

export interface GroupAttendanceStats {
  totalEmployees: number;
  presentToday: number;
  lateToday: number;
  absentToday: number;
  onLeaveToday: number;
  totalMinutesToday: number;
  checkedIn: {
    id: string;
    name: string;
    email: string;
    checkIn: string | null;
    status: string;
  }[];
  notCheckedIn: {
    id: string;
    name: string;
    email: string;
    status: string;
  }[];
}

export interface ApiError {
  message: string;
  errors?: { field: string; message: string }[];
}

// ── Analytics ──────────────────────────────────────────────────

export interface EmployeeSummary {
  today: {
    status: AttendanceStatus;
    checkIn: string | null;
    checkOut: string | null;
    workedMinutes: number;
    earlyDeparture: boolean;
  } | null;
  weekMinutes: number;
  month: {
    workedMinutes: number;
    overtimeMinutes: number;
    missingMinutes: number;
    presentDays: number;
    lateDays: number;
  };
  leave: {
    annualAllowance: number;
    vacationUsed: number;
    vacationRemaining: number;
    upcoming: {
      id: string;
      type: LeaveType;
      startDate: string;
      endDate: string;
      days: number;
    }[];
  };
  policy: {
    standardMinutes: number;
    workdayStartMin: number;
    workdayEndMin: number;
  };
  dailySeries: { date: string; workedMinutes: number; status: AttendanceStatus }[];
}

export interface AdminDashboard {
  stats: {
    totalEmployees: number;
    presentToday: number;
    absentToday: number;
    lateToday: number;
    onLeaveToday: number;
    totalMinutesToday: number;
    totalMinutesMonth: number;
    pendingLeave: number;
  };
  trend: { date: string; present: number; late: number; absent: number }[];
  departmentBreakdown: { name: string; headcount: number; presentToday: number }[];
  overtimeLeaders: { userId: string; name: string; minutes: number }[];
  onLeaveList: { name: string; type: LeaveType; until: string }[];
  upcomingLeave: { name: string; type: LeaveType; startDate: string; endDate: string }[];
}
