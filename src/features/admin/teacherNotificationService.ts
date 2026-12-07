import { getSupabaseClient } from '../../lib/supabase/client';
import type {
  StaffNotification,
  StaffNotificationListResult,
  StaffNotificationType,
} from './teacherNotificationTypes';

interface RawNotificationRow {
  id: string;
  type: string;
  title: string;
  body: string;
  link_target?: string | null;
  entity_type?: string | null;
  entity_id?: string | null;
  metadata?: Record<string, unknown> | null;
  created_at: string;
  read_at?: string | null;
}

function mapRawNotification(row: RawNotificationRow): StaffNotification {
  const derivedTarget = row.link_target
    ? String(row.link_target)
    : row.entity_type
    ? '/?page=admin'
    : null;
  return {
    id: String(row.id),
    type: (row.type as StaffNotificationType) || 'staff_alert',
    title: String(row.title || 'Thông báo quản trị'),
    body: String(row.body || ''),
    linkTarget: derivedTarget,
    metadata: row.metadata || (row.entity_type && row.entity_id ? { entityType: row.entity_type, entityId: row.entity_id } : null),
    createdAt: String(row.created_at || new Date().toISOString()),
    readAt: row.read_at ? String(row.read_at) : null,
  };
}

export async function listSchoolStaffNotifications(options: {
  limit?: number;
} = {}): Promise<StaffNotificationListResult> {
  const supabase = getSupabaseClient();
  const limit = Math.min(Math.max(options.limit || 30, 1), 100);

  // 1. Try RPC first
  try {
    const { data, error } = await supabase.rpc(
      'list_school_staff_notifications',
      {
        p_limit: limit,
      },
    );

    if (!error && data && typeof data === 'object') {
      const payload = data as {
        items?: RawNotificationRow[];
        unread_count?: number;
      };
      const items = (payload.items || []).map(mapRawNotification);
      const unreadCount = Number(payload.unread_count ?? 0);
      return { items, unreadCount };
    }
  } catch {
    // Fall back to direct table query
  }

  // 2. Direct table fallback (matches public.notifications schema: recipient_id, entity_type, entity_id)
  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData.session?.user.id;
  if (!userId) {
    return { items: [], unreadCount: 0 };
  }

  const { data: rows, error: rowsError } = await supabase
    .from('notifications')
    .select('id, type, title, body, entity_type, entity_id, created_at, read_at')
    .eq('recipient_id', userId)
    .in('type', ['student_registration', 'post_created', 'post_reported', 'staff_alert'])
    .order('created_at', { ascending: false })
    .limit(limit);

  if (rowsError || !rows) {
    return { items: [], unreadCount: 0 };
  }

  const items = (rows as RawNotificationRow[]).map(mapRawNotification);
  const unreadCount = items.filter((item) => !item.readAt).length;

  return { items, unreadCount };
}

export async function markStaffNotificationAsRead(
  notificationId: string,
): Promise<void> {
  const supabase = getSupabaseClient();
  await supabase.rpc('mark_my_notifications_read', {
    p_notification_ids: [notificationId],
  });
}

export async function markAllStaffNotificationsAsRead(): Promise<void> {
  const supabase = getSupabaseClient();
  await supabase.rpc('mark_my_notifications_read', {
    p_notification_ids: null,
  });
}
