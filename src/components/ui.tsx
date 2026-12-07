import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

type ButtonVariant = 'primary' | 'secondary' | 'dark' | 'ghost' | 'danger' | 'emerald';
type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

const buttonVariants: Record<ButtonVariant, string> = {
  primary: 'bg-brand text-white hover:bg-brand-dark shadow-sm',
  secondary: 'bg-white text-ink border border-line hover:bg-sand-100',
  dark: 'bg-ink text-white hover:bg-brand',
  ghost: 'text-muted hover:text-ink hover:bg-sand-100',
  danger: 'text-danger hover:bg-danger-tint',
  emerald: 'bg-elected text-white hover:bg-elected-dark',
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-xs gap-1.5',
  md: 'px-4 py-2 text-sm gap-2',
  lg: 'px-5 py-2.5 text-sm gap-2',
  icon: 'h-8 w-8 p-0',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center rounded-full font-semibold transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50',
        buttonVariants[variant],
        buttonSizes[size],
        className,
      )}
      {...props}
    />
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn('rounded-2xl border border-line bg-white p-5 shadow-card md:p-6', className)}>
      {children}
    </div>
  );
}

type BadgeTone = 'neutral' | 'blue' | 'emerald' | 'violet' | 'danger' | 'dark' | 'sand';

const badgeTones: Record<BadgeTone, string> = {
  neutral: 'bg-white text-muted border border-line',
  blue: 'bg-brand-tint text-brand-ink',
  emerald: 'bg-elected-tint text-elected-ink',
  violet: 'bg-cifra-tint text-cifra-ink',
  danger: 'bg-danger-tint text-danger-ink',
  dark: 'bg-ink text-white',
  sand: 'bg-sand-100 text-muted border border-line',
};

export function Badge({
  tone = 'neutral',
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold leading-none',
        badgeTones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Dot({ color, className }: { color: string; className?: string }) {
  return (
    <span
      className={cn('inline-block h-2.5 w-2.5 shrink-0 rounded-sm', className)}
      style={{ backgroundColor: color }}
      aria-hidden
    />
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
  tone = 'blue',
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  description?: string;
  tone?: 'blue' | 'violet' | 'emerald';
}) {
  const active = {
    blue: 'bg-brand',
    violet: 'bg-cifra',
    emerald: 'bg-elected',
  }[tone];
  return (
    <label className="flex cursor-pointer items-start gap-2.5 select-none">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative mt-0.5 h-5 w-9 shrink-0 rounded-full border transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
          checked ? cn(active, 'border-transparent') : 'border-line bg-sand-200',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform duration-150',
            checked ? 'translate-x-[18px]' : 'translate-x-0.5',
          )}
        />
      </button>
      <span className="flex flex-col gap-0.5">
        <span className="text-xs font-semibold leading-tight text-ink">{label}</span>
        {description ? <span className="text-[11px] leading-snug text-muted">{description}</span> : null}
      </span>
    </label>
  );
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'w-full rounded-xl border border-line bg-white px-3 py-2 text-sm text-ink placeholder:text-muted/60 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20',
        className,
      )}
      {...props}
    />
  );
}

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        'w-full rounded-xl border border-line bg-white px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20',
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        'w-full rounded-xl border border-line bg-sand-50 px-3 py-2 font-mono text-xs leading-relaxed text-ink placeholder:text-muted/60 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20',
        className,
      )}
      {...props}
    />
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  eyebrow?: ReactNode;
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-wrap items-start justify-between gap-4', className)}>
      <div className="max-w-2xl">
        {eyebrow ? <div className="mb-2">{eyebrow}</div> : null}
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink md:text-3xl">{title}</h1>
        {description ? <p className="mt-1.5 text-sm leading-relaxed text-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function Stat({
  label,
  value,
  hint,
  tone = 'white',
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: 'white' | 'violet' | 'emerald' | 'blue';
}) {
  const tones = {
    white: 'bg-white border-line',
    violet: 'bg-cifra-tint border-cifra/30',
    emerald: 'bg-elected-tint border-elected/30',
    blue: 'bg-brand-tint border-brand/20',
  };
  const labelTones = {
    white: 'text-muted',
    violet: 'text-cifra-ink',
    emerald: 'text-elected-ink',
    blue: 'text-brand-ink',
  };
  const valueTones = {
    white: 'text-ink',
    violet: 'text-cifra-ink',
    emerald: 'text-elected-ink',
    blue: 'text-brand-ink',
  };
  return (
    <div className={cn('flex flex-col gap-1 rounded-xl border p-4', tones[tone])}>
      <span className={cn('text-[10px] font-semibold uppercase tracking-wider', labelTones[tone])}>{label}</span>
      <span className={cn('font-mono text-xl font-semibold tabular-nums leading-tight', valueTones[tone])}>{value}</span>
      {hint ? <span className={cn('text-[11px] leading-snug', labelTones[tone])}>{hint}</span> : null}
    </div>
  );
}

export function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-line bg-sand-50 px-4 py-8 text-center">
      <span className="text-sm font-semibold text-ink">{title}</span>
      {description ? <span className="max-w-md text-xs text-muted">{description}</span> : null}
    </div>
  );
}
