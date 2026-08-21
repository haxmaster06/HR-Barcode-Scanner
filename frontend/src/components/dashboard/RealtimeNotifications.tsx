'use client';

import { useEffect, useState } from 'react';
import { getApplicantsChannel } from '@/lib/echo';
import { Bell, Info, X, ChevronRight } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useRouter } from 'next/navigation';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface Toast {
  id: string;
  title: string;
  message: string;
  type: 'success' | 'info';
  applicantId?: number | string;
}

export default function RealtimeNotifications() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const router = useRouter();

  useEffect(() => {
    const channel = getApplicantsChannel();
    if (!channel) return;

    const handleApplicantApplied = (data: any) => {
      // console.log('New application received:', data);
      
      const newToast: Toast = {
        id: Math.random().toString(36).substring(2, 9),
        title: 'Kandidat Baru!',
        message: `${data.applicant.name} baru saja mendaftar untuk ${data.applicant.campaign?.title || 'Posisi Terbuka'}.`,
        type: 'success',
        applicantId: data.applicant.id,
      };

      setToasts(prev => [newToast, ...prev].slice(0, 3));

      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== newToast.id));
      }, 7000);
    };

    channel.listen('.applicant.applied', handleApplicantApplied);

    return () => {
      channel.stopListening('.applicant.applied', handleApplicantApplied);
    };
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-8 max-md:bottom-24 right-8 max-md:right-4 z-[100] flex flex-col gap-3">
      {toasts.map((toast) => (
        <div 
          key={toast.id}
          className="bg-surface-container-lowest border border-outline-variant/20 p-4 rounded-2xl shadow-2xl min-w-[340px] max-w-[420px] flex gap-4 animate-in slide-in-from-right duration-300 ring-1 ring-primary/10 overflow-hidden relative group"
        >
          <div className="bg-primary/10 p-3 rounded-xl h-fit shrink-0">
            <Bell className="w-5 h-5 text-primary" />
          </div>
          <div className="flex-grow pr-4 flex flex-col justify-center">
            <h5 className="text-sm font-black text-on-surface tracking-tight">{toast.title}</h5>
            <p className="text-[11px] text-on-surface-variant mt-1 leading-relaxed font-medium">{toast.message}</p>
            
            {toast.applicantId && (
              <button 
                onClick={() => {
                  router.push(`/dashboard/applicants?id=${toast.applicantId}`);
                  setToasts(prev => prev.filter(t => t.id !== toast.id));
                }}
                className="mt-3 flex items-center gap-1 text-[10px] uppercase font-bold text-primary hover:text-primary/80 transition-colors w-fit bg-primary/5 px-2.5 py-1.5 rounded-lg"
              >
                Cek Kandidat <ChevronRight className="w-3 h-3" />
              </button>
            )}
          </div>
          <button 
            onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))}
            className="absolute top-3 right-3 p-1.5 bg-surface-container-lowest hover:bg-surface-container-high rounded-lg transition-colors text-outline-variant hover:text-on-surface opacity-0 group-hover:opacity-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
