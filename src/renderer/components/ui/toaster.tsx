import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useApp } from '../../state/AppState';
import { cn } from '../../lib/cn';

export function Toaster(): React.ReactElement {
  const { toasts, dismissToast } = useApp();

  return (
    <div className="pointer-events-none fixed bottom-12 right-5 z-50 flex w-[330px] flex-col gap-2">
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            layout
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className={cn(
              'pointer-events-auto flex items-start gap-2.5 rounded-[var(--radius-control)] border bg-surface-3 p-3 shadow-xl',
              toast.tone === 'error' ? 'border-danger/30' : toast.tone === 'success' ? 'border-accent/30' : 'border-line',
            )}
          >
            <span
              className={cn(
                'mt-0.5 shrink-0',
                toast.tone === 'error' ? 'text-danger' : toast.tone === 'success' ? 'text-accent' : 'text-muted',
              )}
            >
              {toast.tone === 'error' ? (
                <AlertCircle className="size-4" />
              ) : toast.tone === 'success' ? (
                <CheckCircle2 className="size-4" />
              ) : (
                <Info className="size-4" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-medium text-fg">{toast.title}</p>
              {toast.description ? (
                <p className="mt-0.5 break-words text-[11.5px] leading-relaxed text-muted">{toast.description}</p>
              ) : null}
            </div>
            <button
              type="button"
              aria-label="Dismiss"
              onClick={() => dismissToast(toast.id)}
              className="rounded p-0.5 text-muted transition-colors hover:text-fg"
            >
              <X className="size-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
