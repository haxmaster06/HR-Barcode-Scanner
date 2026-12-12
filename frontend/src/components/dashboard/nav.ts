/** Satu sumber menu dashboard — dipakai Sidebar (desktop), MobileNav & sheet "Lainnya". */
export interface NavItem {
  label: string;
  href: string;
  icon: string;
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'Beranda', href: '/dashboard', icon: 'grid_view' },
  { label: 'Kampanye', href: '/dashboard/campaigns', icon: 'qr_code_scanner' },
  { label: 'Pelamar', href: '/dashboard/applicants', icon: 'groups' },
  { label: 'Template', href: '/dashboard/templates', icon: 'description' },
  { label: 'Template Pesan', href: '/dashboard/message-templates', icon: 'forum' },
  { label: 'Master Data', href: '/dashboard/master-data', icon: 'database' },
  { label: 'Audit Log', href: '/dashboard/audit-logs', icon: 'monitor_heart' },
];

export const SETTINGS_ITEM: NavItem = { label: 'Pengaturan', href: '/dashboard/settings', icon: 'settings' };

/** Aktif juga di sub-route (mis. /dashboard/campaigns/123); Beranda hanya persis. */
export function isNavActive(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  return href === '/dashboard' ? pathname === href : pathname === href || pathname.startsWith(href + '/');
}

/** Satu-satunya jalur keluar sesi — membersihkan semua token lalu ke /login. */
export function logout(): void {
  localStorage.removeItem('admin_token');
  localStorage.removeItem('admin_user');
  localStorage.removeItem('token');
  window.location.href = '/login';
}
