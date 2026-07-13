'use client';

import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import echo, { getApplicantsChannel } from '@/lib/echo';

interface Notification {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  applicant_id?: string | number;
  created_at: string;
}

interface TopNavProps {
  onMenuClick?: () => void;
}

export default function TopNav({ onMenuClick }: TopNavProps) {
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsNotifOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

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
          const mapped = result.data.map((notif: any) => ({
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

    const handleApplicantApplied = (data: any) => {
        fetchInitialNotifications();
    };

    channel.listen('.applicant.applied', handleApplicantApplied);

    return () => {
      channel.stopListening('.applicant.applied', handleApplicantApplied);
    };
  }, []);

  const handleOpenNotifications = () => {
    setIsNotifOpen(!isNotifOpen);
  };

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
      if (!window.confirm('Hapus semua notifikasi?')) return;
      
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

  const handleNotifClick = async (notif: Notification) => {
    if (notif.applicant_id) {
      router.push(`/dashboard/applicants?id=${notif.applicant_id}`);
    } else {
      router.push('/dashboard/applicants');
    }
    setIsNotifOpen(false);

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

  return (
    <nav className="fixed top-0 w-full z-50 flex justify-between items-center px-6 h-16 glass-card border-b border-outline-variant/30 shadow-sm print:hidden">
      <div className="flex items-center gap-4">
        <button 
          onClick={onMenuClick}
          className="md:hidden p-2 text-on-surface-variant hover:bg-surface-container rounded-lg"
        >
          <span className="material-symbols-outlined">menu</span>
        </button>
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
      </div>

      <div className="flex items-center gap-4">
        <div className="relative" ref={dropdownRef}>
          <button 
            onClick={handleOpenNotifications}
            className={`p-2 transition-colors relative rounded-lg ${isNotifOpen ? 'bg-primary/5 text-primary' : 'text-outline hover:text-primary hover:bg-surface-container-high'}`}
          >
            <span className="material-symbols-outlined">notifications</span>
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 flex items-center justify-center min-w-[18px] h-[18px] px-1 bg-error text-white text-[9px] font-black rounded-full outline outline-2 outline-surface-container-lowest animate-in zoom-in">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          {isNotifOpen && (
            <div className="absolute right-0 mt-2 w-[calc(100vw-2rem)] sm:w-96 bg-surface-container-lowest rounded-2xl shadow-xl border border-outline-variant/20 overflow-hidden transform origin-top-right transition-all animate-in fade-in zoom-in-95 duration-200">
              <div className="p-4 border-b border-outline-variant/20 flex flex-col gap-3 bg-surface-container-low/50">
                <div className="flex justify-between items-center">
                  <h3 className="font-bold text-on-surface font-headline text-sm">Notifikasi</h3>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-primary bg-primary-container/30 px-2.5 py-1 rounded-full">{unreadCount} Belum Dibaca</span>
                </div>
                {notifications.length > 0 && (
                  <div className="flex justify-between items-center bg-surface-container-lowest p-1 rounded-lg border border-outline-variant/10">
                    <button onClick={handleMarkAllAsRead} className="px-3 py-1.5 text-[10px] uppercase font-bold text-on-surface-variant hover:text-primary hover:bg-primary/5 rounded-md transition-colors flex-1">
                      Tandai Dibaca
                    </button>
                    <div className="w-[1px] h-3 bg-surface-container-high"></div>
                    <button onClick={handleClearAll} className="px-3 py-1.5 text-[10px] uppercase font-bold text-error/70 hover:text-error hover:bg-error/5 rounded-md transition-colors flex-1">
                      Hapus Semua
                    </button>
                  </div>
                )}
              </div>
              <div className="max-h-[350px] overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="p-8 text-center flex flex-col items-center gap-2">
                    <span className="material-symbols-outlined text-4xl text-outline-variant/50">notifications_off</span>
                    <p className="text-on-surface-variant text-sm font-medium text-outline-variant">Belum ada notifikasi baru.</p>
                  </div>
                ) : (
                  <div className="flex flex-col">
                    {notifications.map((notif) => (
                      <div 
                        role="button" 
                        tabIndex={0} 
                        onClick={() => handleNotifClick(notif)} 
                        key={notif.id} 
                        className={`p-4 border-b border-outline-variant/10 hover:bg-surface-container-low transition-colors flex gap-3 group relative cursor-pointer ${!notif.read ? 'bg-primary/5' : ''}`}
                      >
                        <div className={`mt-1.5 w-2 h-2 rounded-full flex-shrink-0 transition-colors ${!notif.read ? 'bg-primary' : 'bg-transparent'}`}></div>
                        <div className="flex-1 min-w-0 pr-8">
                          <p className={`text-sm font-bold truncate ${!notif.read ? 'text-on-surface' : 'text-on-surface-variant'}`}>{notif.title}</p>
                          <p className="text-xs text-on-surface-variant mt-1 leading-relaxed line-clamp-2">{notif.message}</p>
                          <p className="text-[10px] text-outline-variant font-medium mt-2">{new Date(notif.created_at).toLocaleTimeString('id-id', { hour: '2-digit', minute: '2-digit' })}</p>
                        </div>
                        <button 
                          onClick={(e) => handleDeleteNotif(e, notif.id)}
                          disabled={isDeleting === notif.id}
                          className="absolute right-4 top-1/2 -translate-y-1/2 p-2 bg-surface-container-lowest text-outline-variant hover:text-error hover:bg-error/10 rounded-full opacity-0 group-hover:opacity-100 transition-all shadow-sm border border-outline-variant/15"
                          title="Hapus"
                        >
                          <span className="material-symbols-outlined text-[16px]">delete</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="p-3 border-t border-outline-variant/20 text-center bg-surface-container-low">
                <Link href="/dashboard/applicants" className="text-[11px] font-bold text-primary hover:text-primary/80 transition-colors uppercase tracking-widest flex items-center justify-center gap-1">
                  Lihat Semua Pelamar <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                </Link>
              </div>
            </div>
          )}
        </div>

        <Link href="/dashboard/settings" className="p-2 text-outline hover:text-primary hover:bg-surface-container-high rounded-lg transition-colors">
          <span className="material-symbols-outlined">settings</span>
        </Link>
        <button 
          onClick={() => {
            if (window.confirm('Yakin ingin keluar?')) {
              localStorage.removeItem('admin_token');
              localStorage.removeItem('admin_user');
              window.location.href = '/login';
            }
          }}
          className="p-2 text-error/70 hover:text-error hover:bg-error/10 rounded-lg transition-colors"
          title="Keluar / Logout"
        >
          <span className="material-symbols-outlined">logout</span>
        </button>
      </div>
    </nav>
  );
}
