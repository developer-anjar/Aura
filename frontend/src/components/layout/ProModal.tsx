import { Check, Crown } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { useWorkspace } from '@/context/WorkspaceContext';

const PRO_FEATURES = [
  'Unlimited autonomous workflow rules & Slack digests',
  'Live Supabase PostgreSQL & custom LLM API connectors',
  'Executive weekly delivery forecasts & workload balancing',
  'Role-based permissions and audit trails',
];

export function ProModal() {
  const { isProModalOpen, setProModalOpen, addToast } = useWorkspace();

  return (
    <Modal
      open={isProModalOpen}
      onClose={() => setProModalOpen(false)}
      title="AURA Pro"
      description="Advanced AI operations orchestration for scaling teams."
      maxWidthClass="max-w-md"
    >
      <div className="space-y-4">
        <div className="rounded-xl border border-aura-lavender/30 bg-aura-lavender-bg/40 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Crown className="h-4 w-4 text-aura-orange" />
              <span className="text-sm font-semibold text-aura-text">
                Team Operations Plan
              </span>
            </div>
            <span className="text-sm font-bold text-aura-text">
              $19 <span className="text-xs font-normal text-aura-text-muted">/ seat</span>
            </span>
          </div>
          <ul className="mt-3 space-y-2">
            {PRO_FEATURES.map((feat) => (
              <li
                key={feat}
                className="flex items-start gap-2 text-xs text-aura-text-secondary"
              >
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-aura-orange" />
                <span>{feat}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => setProModalOpen(false)}
          >
            Maybe Later
          </Button>
          <Button
            type="button"
            variant="primary"
            onClick={() => {
              setProModalOpen(false);
              addToast({
                title: '14-day Pro trial activated',
                description: 'All AURA Pro workflow previews are unlocked in this demo.',
                variant: 'success',
              });
            }}
          >
            Start 14-Day Trial
          </Button>
        </div>
      </div>
    </Modal>
  );
}
