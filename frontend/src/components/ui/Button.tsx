import { forwardRef, type ButtonHTMLAttributes } from 'react';
import clsx from 'clsx';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'md' | 'sm';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  /** Nama Material Symbol di kiri label. */
  icon?: string;
  loading?: boolean;
}

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-primary text-on-primary shadow-md shadow-primary/25 hover:bg-primary-dim hover:shadow-lg hover:shadow-primary/30',
  secondary: 'bg-white text-on-surface border border-outline-variant/60 hover:border-primary/50 hover:text-primary',
  ghost: 'text-on-surface-variant hover:text-primary hover:bg-primary/5',
  danger: 'bg-error text-on-error shadow-md shadow-error/25 hover:brightness-110',
};

const SIZES: Record<Size, string> = {
  md: 'min-h-11 px-4 type-body gap-2 rounded-xl',
  sm: 'min-h-9 px-3 type-meta gap-1.5 rounded-lg',
};

/** Tombol standar dashboard & area kandidat. Efek tekan via transform (murah di HP). */
const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant = 'primary', size = 'md', icon, loading, disabled, className, children, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={clsx(
        'inline-flex items-center justify-center font-bold transition-all duration-200 active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50 disabled:pointer-events-none select-none',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...rest}
    >
      {loading ? (
        <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>
      ) : (
        icon && <span className="material-symbols-outlined text-[18px]">{icon}</span>
      )}
      {children}
    </button>
  );
});

export default Button;
