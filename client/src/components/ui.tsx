import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { LoaderCircle, Sparkles } from 'lucide-react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'white' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  children: ReactNode;
  icon?: ReactNode;
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  icon,
  disabled,
  ...props
}: ButtonProps) {
  const sizeClasses = {
    sm: 'min-h-[34px] px-3 text-xs gap-1.5 rounded-lg',
    md: 'min-h-[42px] px-4 text-sm gap-2 rounded-xl',
    lg: 'min-h-[48px] px-6 text-base gap-2.5 rounded-xl button-large',
  }[size];

  return (
    <button
      className={`button button-${variant} ${sizeClasses} ${className}`}
      disabled={disabled}
      {...props}
    >
      {icon && <span className="inline-flex shrink-0 items-center justify-center" aria-hidden="true">{icon}</span>}
      <span>{children}</span>
    </button>
  );
}

export function Card({
  children,
  className = '',
  interactive = false,
  as: Component = 'section',
}: {
  children: ReactNode;
  className?: string;
  interactive?: boolean;
  as?: 'section' | 'article' | 'div';
}) {
  return (
    <Component
      className={`card ${interactive ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-md transition-all duration-200' : ''} ${className}`}
    >
      {children}
    </Component>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <header className="page-header flex flex-col sm:flex-row sm:items-end justify-between gap-4">
      <div className="max-w-2xl">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="tracking-tight text-ink font-bold">{title}</h1>
        {description && <p className="page-description max-w-prose">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}

export function Badge({
  children,
  variant = 'default',
  icon,
}: {
  children: ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'brand';
  icon?: ReactNode;
}) {
  const variantStyles = {
    default: 'bg-[#faf4ed] text-ink border-[#eadccd]',
    brand: 'bg-[#fdf3e7] text-[#790b13] border-[#f4dec6]',
    success: 'bg-[#edf8f2] text-[#1e6945] border-[#ccebd9]',
    warning: 'bg-[#fff6e8] text-[#c5852c] border-[#fae0b8]',
  }[variant];

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full border ${variantStyles}`}>
      {icon && <span className="inline-flex shrink-0">{icon}</span>}
      {children}
    </span>
  );
}

export function LoadingState({ label = 'Loading your workspace…' }: { label?: string }) {
  return (
    <div className="loading-state" role="status" aria-live="polite">
      <LoaderCircle className="spin text-brand" size={20} aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function ErrorState({ message }: { message: string }) {
  return (
    <div className="alert alert-error" role="alert">
      <span>{message}</span>
    </div>
  );
}

export function EmptyState({
  title,
  children,
  icon,
}: {
  title: string;
  children?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <div className="empty-icon" aria-hidden="true">
        {icon ?? <Sparkles size={18} />}
      </div>
      <h3 className="font-semibold text-ink tracking-tight">{title}</h3>
      {children && <div className="empty-description max-w-prose">{children}</div>}
    </div>
  );
}

export function ProgressBar({ value, label }: { value: number; label?: string }) {
  const bounded = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="w-full">
      {label && (
        <div className="flex justify-between text-xs text-muted mb-1 font-medium">
          <span>{label}</span>
          <span className="font-bold text-ink">{bounded}%</span>
        </div>
      )}
      <div
        className="progress-track"
        role="progressbar"
        aria-valuenow={bounded}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? 'Progress'}
      >
        <span style={{ width: `${bounded}%` }} />
      </div>
    </div>
  );
}

export function Field({ label, children, hint, error }: { label: string; children: ReactNode; hint?: string; error?: string }) {
  return (
    <label className="field">
      <span className="flex items-center justify-between">
        <span>{label}</span>
        {hint && <small className="text-muted font-normal">{hint}</small>}
      </span>
      {children}
      {error && <small className="text-[#8a131a] font-medium">{error}</small>}
    </label>
  );
}

export {
  FloatingAIContainer,
  FloatingAIAssistant,
  FloatingVoiceChat,
  FloatingAI,
  FloatingVoiceTutor,
} from './FloatingAIContainer';
export type { FloatingAIContainerProps } from './FloatingAIContainer';
