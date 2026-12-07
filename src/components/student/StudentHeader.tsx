import { useEffect, useState } from 'react';
import { navigateLegacy, type LegacyPage } from '../../app/legacyRouter';
import { useStudentAuth } from '../../features/auth/session/AuthSessionProvider';
import { formatNotificationDate } from '../../features/notifications/notificationModel';
import { listMyNotifications, markMyNotificationsRead } from '../../features/notifications/notificationService';
import type { AppNotification } from '../../features/notifications/types';
import { inspectExistingStaffSession, PREAUTHORIZED_TEACHER_WHITELIST } from '../../features/auth/staff/staffAuthService';

interface HeaderNotification { id:string; title:string; message:string; date:string; read:boolean }

interface StudentHeaderProps {
  activePage: LegacyPage;
  user?: { name?:string; email?:string; avatarUrl?:string };
  notifications?: HeaderNotification[];
}

export default function StudentHeader({ activePage, user, notifications }: StudentHeaderProps) {
  const auth = useStudentAuth();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [liveNotifications, setLiveNotifications] = useState<AppNotification[]>([]);
  const [liveUnreadCount, setLiveUnreadCount] = useState(0);
  const [markingRead, setMarkingRead] = useState(false);
  const [isStaffUser, setIsStaffUser] = useState(false);

  const authUser = auth.session ? {
    name: auth.profile?.fullName || 'Học sinh',
    email: auth.session.user.email || '',
    avatarUrl: undefined as string | undefined,
  } : null;
  const resolvedUser = user ?? authUser ?? { name:'Học sinh', email:'', avatarUrl:undefined };

  const isHomePage = ['index', 'detail', 'add'].includes(activePage);
  const isMyPostsPage = ['myPosts', 'myDetail', 'editPost'].includes(activePage);
  const isProfilePage = activePage === 'profile';

  useEffect(() => {
    if (notifications) return;
    if (!auth.session) {
      setLiveNotifications([]);
      setLiveUnreadCount(0);
      return;
    }

    let isMounted = true;
    listMyNotifications({ limit: 10 })
      .then((res) => {
        if (isMounted) {
          setLiveNotifications(res.items);
          setLiveUnreadCount(res.unreadCount);
        }
      })
      .catch((err) => {
        console.warn('Could not load notifications', err);
      });

    return () => {
      isMounted = false;
    };
  }, [auth.session, notifications]);

  useEffect(() => {
    if (!auth.session) {
      setIsStaffUser(false);
      return;
    }

    const name = (auth.profile?.fullName || resolvedUser.name || '').toLowerCase();
    const email = (auth.session.user.email || '').toLowerCase();

    if (
      name.includes('teacher') ||
      name.includes('thầy') ||
      name.includes('cô') ||
      name.includes('giáo viên') ||
      name.includes('hiệu trưởng') ||
      email.includes('teacher') ||
      Boolean(PREAUTHORIZED_TEACHER_WHITELIST[email])
    ) {
      setIsStaffUser(true);
    }

    inspectExistingStaffSession()
      .then((state) => {
        if (state.kind === 'staff') {
          setIsStaffUser(true);
        }
      })
      .catch(() => {});
  }, [auth.session, auth.profile?.fullName, resolvedUser.name]);

  const handleMarkAllRead = async () => {
    if (markingRead) return;
    setMarkingRead(true);
    try {
      await markMyNotificationsRead();
      setLiveUnreadCount(0);
      setLiveNotifications((prev) =>
        prev.map((n) => ({ ...n, readAt: n.readAt || new Date().toISOString() }))
      );
    } catch (err) {
      console.error('Failed to mark notifications read', err);
    } finally {
      setMarkingRead(false);
    }
  };

  const resolvedNotifications: HeaderNotification[] = notifications ?? (liveNotifications.length ? liveNotifications.map((n) => ({
    id: n.id,
    title: n.title,
    message: n.body,
    date: formatNotificationDate(n.createdAt),
    read: Boolean(n.readAt),
  })) : notifications ?? []);

  const unreadCount = notifications ? notifications.filter((item) => !item.read).length : liveUnreadCount;

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);

    try {
      await auth.signOut();
      navigateLegacy('landing');
    } catch (error) {
      console.error('EDU SHARE+ sign out failed', error);
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <>
      <header className="app-header student-app-header">
        <button className="brand" type="button" onClick={() => navigateLegacy('index')}>
          <span className="brand-mark">E+</span>
          <span className="brand-title-wrap">
            <span className="brand-name-line">Edu Share+ <span className="brand-audience-badge">{isStaffUser ? 'GIÁO VIÊN' : 'HỌC SINH'}</span></span>
            <small>Sàn trao đổi &amp; chia sẻ đồ dùng học tập #1</small>
          </span>
        </button>

        <div className="nav-actions">
          {!auth.session ? (
            <button
              className="btn primary student-login-header-btn"
              type="button"
              onClick={() => navigateLegacy('loginStudent')}
              style={{ minHeight: '34px', padding: '0 14px', fontSize: '12.5px', borderRadius: '8px', fontWeight: 750, background: '#0F766E', border: '1px solid #0F766E', color: '#fff' }}
            >
              Đăng nhập
            </button>
          ) : (
            <>
              <button className="hello student-user-summary profile-trigger" type="button" title="Mở hồ sơ cá nhân" onClick={() => navigateLegacy('profile')}>
                <span className={`avatar${resolvedUser.avatarUrl ? ' has-photo' : ''}`} style={resolvedUser.avatarUrl ? { backgroundImage:`url("${resolvedUser.avatarUrl}")` } : undefined}>{resolvedUser.avatarUrl ? '' : '?'}</span>
                <span className="header-user-copy">
                  <strong className="header-user-name">{resolvedUser.name || 'Học sinh'}</strong>
                  <small className="header-user-email">{resolvedUser.email || ''}</small>
                </span>
              </button>

              <button className="nav-btn notify-btn student-notify-btn" type="button" title="Thông báo" aria-label="Thông báo" aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen((value) => !value)}>
                <span className="notify-badge" style={{ display:unreadCount ? 'inline-flex' : 'none', background: '#EAB308', color: '#0A0A0B' }}>{unreadCount || ''}</span>
              </button>

              <button
                className="nav-btn student-logout-btn student-quick-logout-btn"
                type="button"
                title="Đăng xuất khỏi tài khoản"
                disabled={loggingOut}
                onClick={() => void handleLogout()}
                style={{
                  minHeight: '32px',
                  padding: '4px 10px',
                  fontSize: '11.5px',
                  borderRadius: '8px',
                  border: '1px solid #E2E8F0',
                  backgroundColor: '#FFFFFF',
                  color: '#475569',
                  fontWeight: 750,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                {loggingOut ? '...' : 'Đăng xuất'}
              </button>
            </>
          )}

          {isStaffUser && (
            <button
              className="nav-btn student-nav-link admin-nav-btn"
              type="button"
              onClick={() => navigateLegacy('admin')}
              style={{
                backgroundColor: '#F0FDFA',
                color: '#0F766E',
                fontWeight: 750,
                border: '1px solid #99F6E4',
                borderRadius: '8px',
              }}
            >
              Trang Quản trị
            </button>
          )}
          <button className={`nav-btn student-nav-link profile-nav-btn${isProfilePage ? ' active' : ''}`} type="button" onClick={() => navigateLegacy('profile')}>Hồ sơ</button>
          <button className={`nav-btn student-nav-link${isHomePage ? ' active' : ''}`} type="button" onClick={() => navigateLegacy('index')}>Trang chủ</button>
          <button className={`nav-btn student-nav-link${isMyPostsPage ? ' active' : ''}`} type="button" onClick={() => navigateLegacy('myPosts')}>Bài của tôi</button>
        </div>
      </header>

      <aside className="notify-panel" style={{ display: notificationsOpen ? 'block' : 'none' }} aria-hidden={!notificationsOpen}>
        <div className="notify-head">
          <span>Thông báo</span>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            {unreadCount > 0 && (
              <button
                type="button"
                className="btn-mark-read"
                style={{ background: 'none', border: 'none', color: '#0F766E', cursor: 'pointer', fontSize: '12px', fontWeight: 650 }}
                onClick={handleMarkAllRead}
                disabled={markingRead}
              >
                {markingRead ? 'Đang lưu...' : 'Đọc tất cả'}
              </button>
            )}
            <button type="button" onClick={() => setNotificationsOpen(false)}>Đóng</button>
          </div>
        </div>
        <div className="notify-list">
          {resolvedNotifications.length ? resolvedNotifications.slice(0,8).map((item) => (
            <div className={`notify-item${item.read ? '' : ' unread'}`} key={item.id}>
              <div className="notify-title">{item.title}</div>
              <div className="notify-msg">{item.message}</div>
              <div className="notify-date">{item.date}</div>
            </div>
          )) : <div className="notify-empty">Chưa có thông báo mới.</div>}
        </div>
      </aside>

      {/* Mobile Bottom Navigation Bar (Active on Mobile / Tablet <= 768px) */}
      <nav className="mobile-bottom-nav" aria-label="Thanh điều hướng di động">
        <button
          type="button"
          className={`mobile-nav-item${isHomePage ? ' active' : ''}`}
          onClick={() => navigateLegacy('index')}
        >
          <span className="mobile-nav-icon" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              <path d="M9 22V12h6v10" />
            </svg>
          </span>
          <span className="mobile-nav-label">Chợ</span>
        </button>

        <button
          type="button"
          className="mobile-nav-item mobile-nav-add"
          onClick={() => navigateLegacy('add')}
          title="Đăng đồ dùng mới"
        >
          <span className="mobile-nav-icon-add" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </span>
          <span className="mobile-nav-label">Đăng bài</span>
        </button>

        <button
          type="button"
          className={`mobile-nav-item${isMyPostsPage ? ' active' : ''}`}
          onClick={() => navigateLegacy('myPosts')}
        >
          <span className="mobile-nav-icon" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
              <path d="M14 2v4a2 2 0 0 0 2 2h4M16 13H8M16 17H8" />
            </svg>
          </span>
          <span className="mobile-nav-label">Bài của tôi</span>
        </button>

        <button
          type="button"
          className={`mobile-nav-item${isProfilePage ? ' active' : ''}`}
          onClick={() => navigateLegacy('profile')}
        >
          <span className="mobile-nav-icon" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          </span>
          <span className="mobile-nav-label">Hồ sơ</span>
        </button>
      </nav>
    </>
  );
}
