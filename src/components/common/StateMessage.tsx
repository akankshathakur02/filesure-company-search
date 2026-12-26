import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

export type StateMessageTone = 'neutral' | 'loading' | 'warning' | 'error';

interface StateMessageProps {
  icon: LucideIcon;
  tone?: StateMessageTone;
  title: string;
  description: string;
  detail?: string | null;
  actions?: ReactNode;
  role?: 'status' | 'alert';
}

const ICON_CONTAINER_STYLES: Record<StateMessageTone, string> = {
  neutral: 'border-line bg-canvas text-muted',
  loading: 'border-line bg-canvas text-accent',
  warning: 'border-amber-200 bg-amber-50 text-amber-700',
  error: 'border-red-200 bg-red-50 text-red-700',
};

export function StateMessage({
  icon: Icon,
  tone = 'neutral',
  title,
  description,
  detail,
  actions,
  role,
}: StateMessageProps) {
  return (
    <div
      role={role}
      aria-live={role === 'status' ? 'polite' : undefined}
      className="flex flex-col items-center justify-center px-5 py-14 text-center sm:px-6 sm:py-16"
    >
      <span
        className={`flex h-14 w-14 items-center justify-center rounded-2xl border ${ICON_CONTAINER_STYLES[tone]}`}
      >
        <Icon
          className={tone === 'loading' ? 'h-6 w-6 animate-spin' : 'h-6 w-6'}
          aria-hidden="true"
        />
      </span>
      <h3 className="mt-4 text-base font-semibold text-ink">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted">
        {description}
      </p>
      {detail && (
        <p className="mt-2 max-w-md rounded-lg border border-line bg-canvas px-3 py-1.5 text-xs text-muted break-words">
          {detail}
        </p>
      )}
      {actions && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {actions}
        </div>
      )}
    </div>
  );
}
