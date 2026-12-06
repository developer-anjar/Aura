import { useNavigate } from 'react-router-dom';
import {
  Activity,
  FileText,
  Maximize2,
  Plus,
  RotateCcw,
  UserPlus,
  Zap,
} from 'lucide-react';
import { AuraLogo, SubtleAuraWave } from '@/components/brand/AuraLogo';
import { ChatInput } from '@/components/assistant/ChatInput';
import { ChatMessage } from '@/components/assistant/ChatMessage';
import { useWorkspace } from '@/context/WorkspaceContext';

export function AssistantHero() {
  const navigate = useNavigate();
  const {
    dashboardMessages,
    isDashboardThinking,
    sendDashboardMessage,
    clearDashboardMessages,
    openCreateTaskModal,
    generateReport,
  } = useWorkspace();

  const quickActions = [
    {
      label: 'Project Status',
      icon: Activity,
      onClick: () => void sendDashboardMessage('Summarize my project status.'),
    },
    {
      label: 'Create a Task',
      icon: Plus,
      highlight: true,
      onClick: () => openCreateTaskModal(),
    },
    {
      label: 'Daily Report',
      icon: FileText,
      onClick: () => generateReport(),
    },
    {
      label: 'Assign Work',
      icon: UserPlus,
      onClick: () =>
        openCreateTaskModal({
          assigneeId: 'member-atharv',
          priority: 'medium',
        }),
    },
    {
      label: 'Automate',
      icon: Zap,
      onClick: () => navigate('/integrations'),
    },
  ];

  return (
    <section className="relative overflow-hidden rounded-card border border-aura-border bg-aura-card p-5 sm:p-6">
      {/* Subtle minimal SVG wave header backdrop */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-32 overflow-hidden opacity-80">
        <SubtleAuraWave className="h-full w-full" />
      </div>

      {/* Top right controls when conversation active */}
      <div className="relative z-10 flex items-center justify-end gap-2">
        {dashboardMessages.length > 0 && (
          <button
            type="button"
            onClick={clearDashboardMessages}
            className="inline-flex items-center gap-1 rounded-lg border border-aura-border bg-aura-card-secondary px-2.5 py-1 text-[11px] font-medium text-aura-text-secondary hover:text-aura-text"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => navigate('/assistant')}
          className="inline-flex items-center gap-1 rounded-lg border border-aura-border bg-aura-card-secondary px-2.5 py-1 text-[11px] font-medium text-aura-text-secondary hover:border-aura-lavender/40 hover:text-aura-lavender"
        >
          <Maximize2 className="h-3 w-3" />
          <span>Full Workspace</span>
        </button>
      </div>

      {/* Hero Center */}
      <div className="relative z-10 mx-auto max-w-2xl text-center">
        <div className="mx-auto mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl border border-aura-lavender/30 bg-aura-lavender-bg">
          <AuraLogo size={26} />
        </div>

        <h2 className="text-xl font-semibold tracking-tight text-aura-text sm:text-2xl">
          Ask <span className="text-aura-lavender">AURA</span> anything
        </h2>
        <p className="mx-auto mt-1.5 max-w-lg text-xs leading-relaxed text-aura-text-secondary sm:text-sm">
          Manage tasks, get project updates, generate reports, or automate your
          team&apos;s workflow.
        </p>
      </div>

      {/* Inline Conversation Feed */}
      {(dashboardMessages.length > 0 || isDashboardThinking) && (
        <div className="relative z-10 mx-auto mt-5 max-h-72 max-w-2xl space-y-3 overflow-y-auto rounded-xl border border-aura-border bg-aura-bg/70 p-3.5">
          {dashboardMessages.map((msg) => (
            <ChatMessage key={msg.id} message={msg} compact />
          ))}
          {isDashboardThinking && (
            <div className="flex items-center gap-2.5 text-xs text-aura-lavender">
              <div className="flex h-6 w-6 items-center justify-center rounded-md border border-aura-lavender/30 bg-aura-lavender-bg">
                <AuraLogo size={12} />
              </div>
              <span>AURA is analyzing workspace context...</span>
              <span className="flex gap-1">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-aura-lavender" />
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-aura-orange" />
              </span>
            </div>
          )}
        </div>
      )}

      {/* Chat Input */}
      <div className="relative z-10 mx-auto mt-5 max-w-2xl">
        <ChatInput
          onSend={(text) => sendDashboardMessage(text)}
          disabled={isDashboardThinking}
          placeholder="Ask AURA anything..."
        />

        {/* Quick Actions */}
        <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.label}
                type="button"
                onClick={action.onClick}
                className={
                  action.highlight
                    ? 'inline-flex items-center gap-1.5 rounded-full border border-aura-lavender/45 bg-aura-lavender-bg px-3 py-1.5 text-xs font-medium text-aura-text transition-colors hover:border-aura-lavender/80'
                    : 'inline-flex items-center gap-1.5 rounded-full border border-aura-border bg-aura-card-secondary px-3 py-1.5 text-xs font-medium text-aura-text-secondary transition-colors hover:border-[#3A3A44] hover:text-aura-text'
                }
              >
                <Icon
                  className={
                    action.highlight
                      ? 'h-3.5 w-3.5 text-aura-lavender'
                      : 'h-3.5 w-3.5 text-aura-text-muted'
                  }
                />
                <span>{action.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
