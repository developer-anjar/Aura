import React, { useState } from 'react';
import { BookOpen, Keyboard, LifeBuoy, Send } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { useWorkspace } from '@/context/WorkspaceContext';

const SHORTCUTS = [
  { keys: '⌘ K / Ctrl K', action: 'Focus global search across projects, tasks & AURA' },
  { keys: 'Enter', action: 'Send prompt to AURA in chat input' },
  { keys: 'Esc', action: 'Close open modals or dropdown menus' },
];

const GUIDES = [
  {
    title: 'Conversational Task Routing',
    desc: 'Ask AURA to summarize project status, list overdue deliverables, or stage new assignments for teammates.',
  },
  {
    title: 'Kanban & List Sync',
    desc: 'Switch between List and Kanban views on the Tasks page. Drag cards between To Do, In Progress, Review, and Completed.',
  },
  {
    title: 'Backend Ready Architecture',
    desc: 'State mutations and assistant calls flow through src/services/, ready for Node.js, Express, Supabase PostgreSQL, and a live LLM API.',
  },
];

export function HelpPage() {
  const { addToast } = useWorkspace();
  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !details.trim()) {
      addToast({
        title: 'Complete all fields',
        description: 'Enter a subject and description before sending.',
        variant: 'warning',
      });
      return;
    }
    setSubject('');
    setDetails('');
    addToast({
      title: 'Support request logged',
      description: 'Our operations team will review your message shortly.',
      variant: 'success',
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-aura-text">
          Help &amp; Support
        </h1>
        <p className="mt-1 text-sm text-aura-text-secondary">
          Shortcuts, workflow guides, and direct support for your AURA workspace.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="rounded-card border border-aura-border bg-aura-card p-5">
          <div className="mb-3 flex items-center gap-2">
            <Keyboard className="h-4 w-4 text-aura-orange" />
            <h2 className="text-sm font-semibold text-aura-text">
              Keyboard Shortcuts
            </h2>
          </div>
          <div className="space-y-2.5">
            {SHORTCUTS.map((s) => (
              <div
                key={s.keys}
                className="flex items-center justify-between gap-3 rounded-xl border border-aura-border bg-aura-card-secondary/50 px-3.5 py-2.5"
              >
                <span className="text-xs text-aura-text-secondary">{s.action}</span>
                <kbd className="shrink-0 rounded border border-aura-border bg-aura-input px-2 py-0.5 font-mono text-[11px] text-aura-text">
                  {s.keys}
                </kbd>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-card border border-aura-border bg-aura-card p-5">
          <div className="mb-3 flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-aura-lavender" />
            <h2 className="text-sm font-semibold text-aura-text">
              Workspace Guides
            </h2>
          </div>
          <div className="space-y-2.5">
            {GUIDES.map((g) => (
              <div
                key={g.title}
                className="rounded-xl border border-aura-border bg-aura-card-secondary/50 p-3"
              >
                <div className="text-xs font-semibold text-aura-text">{g.title}</div>
                <p className="mt-1 text-[11px] leading-relaxed text-aura-text-secondary">
                  {g.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-card border border-aura-border bg-aura-card p-6"
      >
        <div className="mb-4 flex items-center gap-2">
          <LifeBuoy className="h-4 w-4 text-aura-orange" />
          <h2 className="text-base font-semibold text-aura-text">
            Send Feedback or Report an Issue
          </h2>
        </div>

        <div className="space-y-3.5">
          <Input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject (e.g., Custom Supabase webhook setup)"
          />
          <Textarea
            rows={3}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Describe your question or workflow request..."
          />
          <div className="flex justify-end">
            <Button type="submit" variant="primary" size="sm">
              <Send className="h-3.5 w-3.5" />
              Submit Request
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
