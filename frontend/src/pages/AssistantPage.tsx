import { useEffect, useRef, useState } from 'react';
import {
  FolderKanban,
  MessageSquarePlus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AuraLogo } from '@/components/brand/AuraLogo';
import { ChatMessage } from '@/components/assistant/ChatMessage';
import { ChatInput } from '@/components/assistant/ChatInput';
import { Button } from '@/components/ui/Button';
import { useWorkspace } from '@/context/WorkspaceContext';
import { cn } from '@/utils/cn';

const SUGGESTED_PROMPTS = [
  'Summarize my project status.',
  'Show overdue tasks.',
  'Assign a task to a team member.',
  "Generate today's standup report.",
];

export function AssistantPage() {
  const {
    projects,
    conversations,
    activeConversationId,
    setActiveConversationId,
    createConversation,
    clearConversation,
    sendAssistantMessage,
    isAiThinking,
    isConversationHistoryLoading,
    conversationHistoryError,
  } = useWorkspace();

  const activeConversation =
    conversations.find((c) => c.id === activeConversationId) ?? conversations[0];

  const [selectedProjectId, setSelectedProjectId] = useState<string | 'all'>(
    activeConversation?.projectId ?? 'all'
  );
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSelectedProjectId(activeConversation?.projectId ?? 'all');
  }, [activeConversation?.id, activeConversation?.projectId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConversation?.messages.length, isAiThinking]);

  const handleSend = (prompt: string) => {
    return sendAssistantMessage(prompt, selectedProjectId);
  };

  return (
    <div className="grid h-[calc(100vh-7.5rem)] min-h-[540px] grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Conversation History Panel */}
      <aside className="flex flex-col rounded-card border border-aura-border bg-aura-card p-4 lg:col-span-4 xl:col-span-3">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-aura-text">Conversations</h2>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => createConversation(selectedProjectId)}
          >
            <MessageSquarePlus className="h-3.5 w-3.5" />
            New Chat
          </Button>
        </div>

        <div className="flex-1 space-y-1.5 overflow-y-auto pr-1">
          {isConversationHistoryLoading && (
            <p className="px-2 py-2 text-xs text-aura-text-muted">Loading saved conversations...</p>
          )}
          {conversationHistoryError && (
            <p role="alert" className="px-2 py-2 text-xs text-red-400">
              {conversationHistoryError}
            </p>
          )}
          {conversations.map((conv) => {
            const active = conv.id === activeConversation?.id;
            return (
              <button
                key={conv.id}
                type="button"
                onClick={() => setActiveConversationId(conv.id)}
                className={cn(
                  'w-full rounded-xl border px-3 py-2.5 text-left transition-colors',
                  active
                    ? 'border-aura-orange/35 bg-aura-orange/10'
                    : 'border-transparent bg-aura-card-secondary/40 hover:border-aura-border hover:bg-aura-card-secondary'
                )}
              >
                <div className="truncate text-xs font-medium text-aura-text">
                  {conv.title}
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] text-aura-text-muted">
                  <span>{conv.messages.length} messages</span>
                  <span>{conv.updatedAt}</span>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-3 rounded-xl border border-aura-border bg-aura-card-secondary/50 p-3">
          <div className="flex items-center gap-1.5 text-xs font-medium text-aura-lavender">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Context Mode</span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-aura-text-secondary">
            AURA scopes answers to your selected project and live workspace tasks.
          </p>
        </div>
      </aside>

      {/* Main Chat Workspace */}
      <section className="flex flex-col overflow-hidden rounded-card border border-aura-border bg-aura-card lg:col-span-8 xl:col-span-9">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-aura-border px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-aura-lavender/30 bg-aura-lavender-bg">
              <AuraLogo size={18} />
            </div>
            <div>
              <h1 className="text-sm font-semibold text-aura-text">
                AURA Operations Assistant
              </h1>
              <p className="text-xs text-aura-text-secondary">
                Ready for project queries, task routing, and reporting
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 rounded-btn border border-aura-border bg-aura-input px-2.5 py-1.5">
              <FolderKanban className="h-3.5 w-3.5 text-aura-orange" />
              <select
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                aria-label="Select project context"
                className="bg-transparent text-xs text-aura-text focus:outline-none"
              >
                <option value="all" className="bg-aura-card">
                  All Projects
                </option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id} className="bg-aura-card">
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() =>
                activeConversation && clearConversation(activeConversation.id)
              }
              disabled={!activeConversation || activeConversation.messages.length === 0}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear
            </Button>
          </div>
        </div>

        {/* Messages Stream */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {!activeConversation || activeConversation.messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-aura-lavender/30 bg-aura-lavender-bg">
                <AuraLogo size={24} />
              </div>
              <h2 className="text-base font-semibold text-aura-text">
                How can AURA assist your team?
              </h2>
              <p className="mt-1 max-w-md text-xs text-aura-text-secondary">
                Choose a prompt below or ask anything about active projects,
                deadlines, or team workload.
              </p>

              <div className="mt-5 grid w-full max-w-xl grid-cols-1 gap-2 sm:grid-cols-2">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => handleSend(prompt)}
                    className="rounded-xl border border-aura-border bg-aura-card-secondary px-3.5 py-2.5 text-left text-xs font-medium text-aura-text-secondary transition-colors hover:border-aura-lavender/50 hover:text-aura-text"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {activeConversation.messages.map((msg) => (
                <ChatMessage key={msg.id} message={msg} />
              ))}
              {isAiThinking && (
                <div className="flex items-center gap-3 text-xs text-aura-lavender">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-aura-lavender/30 bg-aura-lavender-bg">
                    <AuraLogo size={14} />
                  </div>
                  <div className="rounded-xl border border-aura-border bg-aura-card-secondary px-3.5 py-2 text-aura-text-secondary">
                    AURA is drafting a response...
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </>
          )}
        </div>

        {/* Bottom Prompt Bar + Compact Suggestions */}
        <div className="border-t border-aura-border bg-aura-sidebar/70 p-4">
          {activeConversation && activeConversation.messages.length > 0 && (
            <div className="mb-2.5 flex flex-wrap gap-1.5">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => handleSend(prompt)}
                  className="rounded-full border border-aura-border bg-aura-card-secondary px-2.5 py-1 text-[11px] text-aura-text-secondary transition-colors hover:border-aura-orange/50 hover:text-aura-text"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          <ChatInput
            onSend={handleSend}
            disabled={isAiThinking || isConversationHistoryLoading}
            placeholder="Ask AURA to summarize status, flag overdue work, or assign tasks..."
          />
        </div>
      </section>
    </div>
  );
}
