import { getSupabaseClient } from '../../lib/supabase/client';
import { PREAUTHORIZED_TEACHER_WHITELIST } from '../auth/staff/staffAuthService';
import type {
  AssignStaffInput,
  AssignStaffResult,
  RevokeStaffResult,
  StaffMember,
  StaffRoleCode,
} from './staffManagementTypes';

function mergePreauthorizedStaff(list: StaffMember[], targetSchoolId?: string | null): StaffMember[] {
  const result = [...list];
  for (const [email, entry] of Object.entries(PREAUTHORIZED_TEACHER_WHITELIST)) {
    if (targetSchoolId && entry.schoolId !== targetSchoolId) continue;
    const exists = result.some((m) => m.email?.toLowerCase() === email.toLowerCase());
    if (!exists) {
      result.push({
        userId: 'pre-' + email,
        email,
        fullName: entry.defaultName,
        roleCode: (entry.roleCode === 'admin' ? 'system_admin' : entry.roleCode) as StaffRoleCode,
        roleName: 'Giáo viên kiểm duyệt',
        assignedAt: '2026-09-09T00:00:00.000Z',
        status: 'Đã ủy quyền (Sẵn sàng đăng nhập)',
      });
    }
  }
  return result;
}

export async function listSchoolStaff(schoolId?: string | null): Promise<StaffMember[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('list_school_staff', {
    p_school_id: schoolId || null,
  });

  if (!error && data && data.length > 0) {
    const rpcList: StaffMember[] = data.map((row: any) => ({
      userId: row.user_id,
      email: row.email,
      fullName: row.full_name,
      roleCode: row.role_code,
      roleName: row.role_name,
      assignedAt: row.assigned_at,
      status: row.status,
    }));
    return mergePreauthorizedStaff(rpcList, schoolId);
  }

  // Fallback: query user_roles table (public.profiles uses account_status, not status)
  const { data: roleData } = await supabase
    .from('user_roles')
    .select('user_id, assigned_at, roles(code, name), profiles(full_name, account_status)')
    .order('assigned_at', { ascending: false });

  const list: StaffMember[] = [];

  if (roleData) {
    for (const row of roleData) {
      list.push({
        userId: row.user_id,
        email: '',
        fullName: (row.profiles as any)?.full_name || 'Cán bộ trường',
        roleCode: (row.roles as any)?.code || 'teacher_moderator',
        roleName: (row.roles as any)?.name || 'Giáo viên kiểm duyệt',
        assignedAt: row.assigned_at,
        status: (row.profiles as any)?.account_status || 'approved',
      });
    }
  }

  return mergePreauthorizedStaff(list, schoolId);
}

export async function assignSchoolStaff(input: AssignStaffInput): Promise<AssignStaffResult> {
  const supabase = getSupabaseClient();
  const cleanEmail = input.email.trim().toLowerCase();

  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('Vui lòng nhập địa chỉ email hợp lệ.');
  }

  const { data, error } = await supabase.rpc('assign_school_staff', {
    p_email: cleanEmail,
    p_role_code: input.roleCode,
    p_school_id: input.schoolId || null,
  });

  if (error) {
    if (error.message.includes('Could not find the function') || error.message.includes('schema cache')) {
      throw new Error('Chức năng phân quyền giáo viên (RPC assign_school_staff) chưa được triển khai trên máy chủ Supabase.');
    }
    throw new Error(`Không thể cấp quyền: ${error.message}`);
  }

  const res = data as any;
  return {
    success: true,
    isPreauthorized: Boolean(res?.is_preauthorized),
    userId: res?.user_id,
    email: res?.email || cleanEmail,
    roleCode: res?.role_code || input.roleCode,
    roleName: res?.role_name || input.roleCode,
    message: res?.message || 'Đã cấp quyền thành công.',
  };
}

export async function revokeSchoolStaff(
  userId: string,
  roleCode: string,
  schoolId?: string | null
): Promise<RevokeStaffResult> {
  const supabase = getSupabaseClient();

  const { data, error } = await supabase.rpc('revoke_school_staff', {
    p_user_id: userId,
    p_role_code: roleCode,
    p_school_id: schoolId || null,
  });

  if (error) {
    if (error.message.includes('Could not find the function') || error.message.includes('schema cache')) {
      throw new Error('Chức năng thu hồi quyền giáo viên (RPC revoke_school_staff) chưa được triển khai trên máy chủ Supabase.');
    }
    throw new Error(`Không thể thu hồi quyền: ${error.message}`);
  }

  const res = data as any;
  return {
    success: true,
    userId: res.user_id,
    roleCode: res.role_code,
    message: res.message || 'Đã thu hồi quyền thành công.',
  };
}
