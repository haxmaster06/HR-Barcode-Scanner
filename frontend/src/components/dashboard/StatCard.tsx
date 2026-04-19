import { ReactNode } from 'react';

interface StatCardProps {
  title: string;
  value: string;
  trend?: string;
  icon: string;
  colorClass: string;
}

export default function StatCard({ title, value, trend, icon, colorClass }: StatCardProps) {
  return (
    <div className="bg-surface-container-lowest p-6 rounded-xxl ambient-shadow">
      <div className="flex justify-between items-start mb-4">
        <div className={`p-3 rounded-xl ${colorClass}`}>
          <span className="material-symbols-outlined">{icon}</span>
        </div>
        {trend && (
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ring-1 ring-inset ${
            trend.includes('+') || trend.includes('Match') 
              ? 'text-on-primary-container bg-primary-container ring-primary/10' 
              : 'text-error bg-error/5 ring-error/10'
          }`}>
            {trend}
          </span>
        )}
      </div>
      <p className="text-on-surface-variant text-xs font-label uppercase tracking-widest mb-1">{title}</p>
      <h3 className="text-3xl font-headline font-extrabold text-on-background">{value}</h3>
    </div>
  );
}
