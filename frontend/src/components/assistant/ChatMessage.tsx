import { useNavigate } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { ChatMessage as ChatMessageType } from '@/types';
import { AuraLogo } from '@/components/brand/AuraLogo';
import { useWorkspace } from '@/context/WorkspaceContext';
import { cn } from '@/utils/cn';

interface ChatMessageProps {
  message: ChatMessageType;
  compact?: boolean;
}

export function ChatMessage({ message, compact = false }: ChatMessageProps) {
  const navigate = useNavigate();
  const { openCreateTaskModal, generateReport } = useWorkspace();
  const isUser = message.role === 'user';

  const handleAction = (action: NonNullable<ChatMessageType['actions']>[number]) => {
    if (action.type === 'navigate' && action.payload) {
      navigate(action.payload);
    } else if (action.type === 'open-report') {
      generateReport();
    } else if (action.type === 'create-task') {
      openCreateTaskModal({
        assigneeId: action.payload,
        projectId: message.projectId,
      });
    }
  };

  return (
    <div
      className={cn(
        'flex w-full gap-3',
        isUser ? 'justify-end' : 'justify-start'
      )}
    >
      {!isUser && (
        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-aura-lavender/30 bg-aura-lavender-bg">
          <AuraLogo size={16} />
        </div>
      )}

      <div
        className={cn(
          'max-w-[85%] rounded-2xl border px-4 py-3 text-sm leading-relaxed',
          compact && 'px-3.5 py-2.5 text-xs',
          isUser
            ? 'border-aura-orange/35 bg-aura-orange/15 text-aura-text'
            : 'border-aura-border bg-aura-card-secondary text-aura-text'
        )}
      >
        <div className="whitespace-pre-line">{message.content}</div>

        {message.highlights && message.highlights.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {message.highlights.map((item) => (
              <div
                key={item.label}
                className="rounded-lg border border-aura-border bg-aura-card px-2.5 py-1.5 text-xs"
              >
                <span className="text-aura-text-muted">{item.label}: </span>
                <span className="font-medium text-aura-text">{item.value}</span>
              </div>
            ))}
          </div>
        )}

        {message.actions && message.actions.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {message.actions.map((action) => (
              <button
                key={action.label}
                type="button"
                onClick={() => handleAction(action)}
                className="inline-flex items-center gap-1 rounded-btn border border-aura-lavender/35 bg-aura-lavender-bg/70 px-2.5 py-1 text-xs font-medium text-aura-lavender transition-colors hover:border-aura-lavender/70 hover:bg-aura-lavender-bg"
              >
                <span>{action.label}</span>
                <ArrowUpRight className="h-3 w-3" />
              </button>
            ))}
          </div>
        )}

        <div className="mt-1.5 text-[10px] text-aura-text-muted">
          {message.timestamp}
        </div>
      </div>
    </div>
  );
}
