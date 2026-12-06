import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info, AlertTriangle, XCircle, X } from 'lucide-react';
import { useWorkspace } from '@/context/WorkspaceContext';
import { cn } from '@/utils/cn';

export function ToastContainer() {
  const { toasts, dismissToast } = useWorkspace();

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0">
      <AnimatePresence>
        {toasts.map((toast) => {
          const Icon =
            toast.variant === 'success'
              ? CheckCircle2
              : toast.variant === 'warning'
                ? AlertTriangle
                : toast.variant === 'error'
                  ? XCircle
                  : Info;

          const iconColor =
            toast.variant === 'success'
              ? 'text-aura-success'
              : toast.variant === 'warning'
                ? 'text-aura-warning'
                : toast.variant === 'error'
                  ? 'text-aura-error'
                  : 'text-aura-lavender';

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.16 }}
              className={cn(
                'pointer-events-auto flex items-start gap-3 rounded-xl border border-aura-border bg-aura-card p-3.5 shadow-2xl'
              )}
            >
              <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', iconColor)} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-aura-text">{toast.title}</p>
                {toast.description && (
                  <p className="mt-0.5 text-xs text-aura-text-secondary">
                    {toast.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="rounded p-1 text-aura-text-muted hover:bg-aura-card-secondary hover:text-aura-text"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
