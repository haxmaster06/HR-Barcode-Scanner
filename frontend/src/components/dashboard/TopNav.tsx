'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Popover, PopoverButton, PopoverPanel } from '@headlessui/react';
import { formatDistanceToNow } from 'date-fns';
import { id as localeId } from 'date-fns/locale';
import { getApplicantsChannel } from '@/lib/echo';
import { useConfirm } from '@/components/ui/ConfirmProvider';

interface Notification {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  applicant_id?: string | number;
  created_at: string;
}

interface ApiNotification {
  id: number | string;
  title: string;
  message: string;
  read_at: string | null;
  data?: { applicant_id?: string | number };
  created_at: string;
}

/** Bilah atas: logo + notifikasi. Menu, pengaturan & keluar ada di Sidebar (desktop) / "Lainnya" (HP). */
export default function TopNav() {
  const confirm = useConfirm();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);

  // Fetch initial data & setup Echo
  useEffect(() => {
    const fetchInitialNotifications = async () => {
      try {
        const token = localStorage.getItem('admin_token');
        if (!token) return;

        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/api/notifications`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json'
          }
        });
        const result = await response.json();
        
        if (result?.data) {
          const mapped = result.data.map((notif: ApiNotification) => ({
            id: notif.id.toString(),
            title: notif.title,
            message: notif.message,
            time: 'Baru saja',
            read: notif.read_at !== null,
            applicant_id: notif.data?.applicant_id,
            created_at: notif.created_at
          }));
          setNotifications(mapped);
          setUnreadCount(result.unread_count || 0);
        }
      } catch (error) {
        console.error('Failed fetching notifs:', error);
      }
    };

    fetchInitialNotifications();

    const channel = getApplicantsChannel();
    if (!channel) return;

    const handleApplicantApplied = () => {
        fetchInitialNotifications();
    };

    channel.listen('.applicant.applied', handleApplicantApplied);

    return () => {
      channel.stopListening('.applicant.applied', handleApplicantApplied);
    };
  }, []);

  const handleMarkAllAsRead = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const token = localStorage.getItem('admin_token');
      await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/api/notifications/mark-all-read`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        }
      });
      setUnreadCount(0);
      setNotifications(prev => prev.map(n => ({...n, read: true})));
    } catch (err) {
      console.error(err);
    }
  };

  const handleClearAll = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const token = localStorage.getItem('admin_token');
      if (!(await confirm({ title: 'Hapus semua notifikasi?', message: 'Notifikasi yang dihapus tidak bisa dikembalikan.', confirmLabel: 'Hapus semua', tone: 'danger' }))) return;
      
      await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/api/notifications/clear-all/all`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        }
      });
      setUnreadCount(0);
      setNotifications([]);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteNotif = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    e.preventDefault();
    setIsDeleting(id);
    try {
      const token = localStorage.getItem('admin_token');
      await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/api/notifications/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        }
      });
      setNotifications(prev => {
        const target = prev.find(n => n.id === id);
        if (target && !target.read) {
          setUnreadCount(c => Math.max(0, c - 1));
        }
        return prev.filter(n => n.id !== id);
      });
    } catch (err) {
      console.error(err);
    } finally {
      setIsDeleting(null);
    }
  };

  const router = useRouter();

  const handleNotifClick = async (notif: Notification, close: () => void) => {
    if (notif.applicant_id) {
      router.push(`/dashboard/applicants?id=${notif.applicant_id}`);
    } else {
      router.push('/dashboard/applicants');
    }
    close();

    if (notif.read) return;

    try {
      const token = localStorage.getItem('admin_token');
      await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7100'}/api/notifications/${notif.id}/read`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        }
      });
      
      setNotifications(prev => prev.map(n => {
        if (n.id === notif.id && !n.read) {
          setUnreadCount(c => Math.max(0, c - 1));
          return { ...n, read: true };
        }
        return n;
      }));
    } catch (err) {
      console.error(err);
    }
  };

  const relativeTime = (iso: string) => {
    const d = new Date(iso);
    return isNaN(d.getTime()) ? '' : formatDistanceToNow(d, { addSuffix: true, locale: localeId });
  };

  return (
    <nav className="fixed top-0 w-full z-50 flex justify-between items-center px-4 md:px-6 h-16 glass-card border-b border-outline-variant/25 print:hidden">
      <Link href="/dashboard" className="flex items-center gap-3 group">
        <Image
          src="/logo-hbm-corp.png"
          alt="HBM Corp Logo"
          width={75}
          height={30}
          className="h-5 w-auto object-contain group-hover:scale-[1.02] transition-transform"
          priority
        />
      </Link>

      <Popover className="relative">
        <PopoverButton
          aria-label={`Notifikasi${unreadCount ? `, ${unreadCount} belum dibaca` : ''}`}
          className="relative flex h-11 w-11 items-center justify-center rounded-xl text-on-surface-variant transition-colors hover:bg-primary/5 hover:text-primary focus:outline-none data-[open]:bg-primary/10 data-[open]:text-primary"
        >
          <span className="material-symbols-outlined">notifications</span>
          {unreadCount > 0 && (
            <span className="absolute top-1.5 right-1.5 flex items-center justify-center min-w-[18px] h-[18px] px-1 bg-error text-white text-[10px] font-black rounded-full ring-2 ring-white animate-in zoom-in">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </PopoverButton>

        <PopoverPanel
          anchor={{ to: 'bottom end', gap: 8, padding: 12 }}
          transition
          className="z-[55] w-[calc(100vw-1.5rem)] sm:w-96 rounded-2xl bg-white shadow-float-hover ring-1 ring-outline-variant/25 origin-top-right transition duration-200 ease-out data-[closed]:scale-95 data-[closed]:opacity-0 focus:outline-none"
        >
          {({ close }) => (
            <>
              <div className="flex items-center justify-between gap-3 border-b border-outline-variant/25 px-4 py-3">
                <div>
                  <h3 className="font-headline text-base font-extrabold text-on-surface">Notifikasi</h3>
                  <p className="text-xs text-on-surface-variant">{unreadCount > 0 ? `${unreadCount} belum dibaca` : 'Semua sudah dibaca'}</p>
                </div>
                {notifications.length > 0 && (
                  <div className="flex items-center gap-1">
                    {unreadCount > 0 && (
                      <button onClick={handleMarkAllAsRead} className="min-h-9 rounded-lg px-2.5 text-xs font-bold text-primary hover:bg-primary/5 transition-colors">
                        Tandai dibaca
                      </button>
                    )}
                    <button onClick={handleClearAll} aria-label="Hapus semua notifikasi" className="flex h-9 w-9 items-center justify-center rounded-lg text-on-surface-variant hover:bg-error/8 hover:text-error transition-colors">
                      <span className="material-symbols-outlined text-[20px]">delete_sweep</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="max-h-[60dvh] sm:max-h-[360px] overflow-y-auto overscroll-contain">
                {notifications.length === 0 ? (
                  <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/8 text-primary">
                      <span className="material-symbols-outlined">notifications_off</span>
                    </span>
                    <p className="text-sm font-semibold text-on-surface">Belum ada notifikasi</p>
                    <p className="text-xs text-on-surface-variant">Lamaran baru akan muncul di sini secara realtime.</p>
                  </div>
                ) : (
                  <ul className="divide-y divide-outline-variant/20">
                    {notifications.map((notif) => (
                      <li key={notif.id} className="group relative">
                        <button
                          type="button"
                          onClick={() => handleNotifClick(notif, close)}
                          className={`flex w-full gap-3 px-4 py-3.5 pr-14 text-left transition-colors hover:bg-primary/[0.03] ${!notif.read ? 'bg-primary/[0.04]' : ''}`}
                        >
                          <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${!notif.read ? 'bg-primary' : 'bg-transparent'}`} />
                          <span className="min-w-0 flex-1">
                            <span className={`block truncate text-sm ${!notif.read ? 'font-bold text-on-surface' : 'font-semibold text-on-surface-variant'}`}>{notif.title}</span>
                            <span className="mt-0.5 block text-xs leading-relaxed text-on-surface-variant line-clamp-2">{notif.message}</span>
                            <span className="mt-1.5 block text-[11px] font-medium text-outline">{relativeTime(notif.created_at)}</span>
                          </span>
                        </button>
                        <button
                          onClick={(e) => handleDeleteNotif(e, notif.id)}
                          disabled={isDeleting === notif.id}
                          className="absolute right-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full text-outline hover:text-error hover:bg-error/10 transition-all md:opacity-0 md:group-hover:opacity-100 focus:opacity-100"
                          aria-label="Hapus notifikasi"
                        >
                          <span className="material-symbols-outlined text-[18px]">close</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <Link
                href="/dashboard/applicants"
                onClick={() => close()}
                className="flex min-h-12 items-center justify-center gap-1 border-t border-outline-variant/25 text-sm font-bold text-primary hover:bg-primary/[0.03] transition-colors rounded-b-2xl"
              >
                Lihat semua pelamar <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </Link>
            </>
          )}
        </PopoverPanel>
      </Popover>
    </nav>
  );
}
