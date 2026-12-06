import { useRef, useState } from 'react';
import { Mic, Paperclip, Send } from 'lucide-react';
import { useWorkspace } from '@/context/WorkspaceContext';
import { cn } from '@/utils/cn';

interface ChatInputProps {
  onSend: (text: string) => boolean | void | Promise<boolean | void>;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
}

export function ChatInput({
  onSend,
  disabled = false,
  placeholder = 'Ask AURA anything...',
  className,
}: ChatInputProps) {
  const [value, setValue] = useState('');
  const [attachedName, setAttachedName] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const { addToast } = useWorkspace();

  const submit = async () => {
    const trimmed = value.trim();
    if (!trimmed || disabled || isSubmitting) return;
    const finalPrompt = attachedName
      ? `${trimmed} (attached: ${attachedName})`
      : trimmed;
    setSubmitError('');
    setIsSubmitting(true);
    try {
      const sent = await onSend(finalPrompt);
      if (sent === false) {
        setSubmitError('Message not sent. Your prompt is still here; check the notification and try again.');
        return;
      }
      setValue('');
      setAttachedName(null);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Message not sent. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className={cn(
        'rounded-2xl border border-aura-border bg-aura-input p-2 transition-colors focus-within:border-aura-orange/60',
        className
      )}
    >
      {attachedName && (
        <div className="mb-1.5 flex items-center justify-between rounded-lg border border-aura-border bg-aura-card-secondary px-2.5 py-1 text-xs text-aura-text-secondary">
          <span className="truncate">Attached: {attachedName}</span>
          <button
            type="button"
            onClick={() => setAttachedName(null)}
            className="ml-2 text-aura-text-muted hover:text-aura-text"
          >
            Remove
          </button>
        </div>
      )}

      {submitError && (
        <p role="alert" className="mb-2 px-2 text-xs text-red-400">
          {submitError}
        </p>
      )}

      <div className="flex items-center gap-2">
        <input
          ref={fileRef}
          type="file"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              setAttachedName(file.name);
              addToast({
                title: 'Context attached',
                description: `${file.name} queued with your prompt.`,
              });
            }
          }}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          title="Attach file context"
          aria-label="Attach file"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-btn text-aura-text-muted transition-colors hover:bg-aura-card-secondary hover:text-aura-text"
        >
          <Paperclip className="h-4 w-4" />
        </button>

        <input
          type="text"
          value={value}
          disabled={disabled || isSubmitting}
          onChange={(e) => {
            setValue(e.target.value);
            setSubmitError('');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              void submit();
            }
          }}
          placeholder={placeholder}
          className="h-9 min-w-0 flex-1 bg-transparent text-sm text-aura-text placeholder:text-aura-text-muted focus:outline-none"
        />

        <button
          type="button"
          onClick={() =>
            addToast({
              title: 'Voice input coming soon',
              description:
                'Microphone capture is staged for the next backend release.',
            })
          }
          title="Voice input (upcoming)"
          aria-label="Voice input"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-btn text-aura-text-muted transition-colors hover:bg-aura-card-secondary hover:text-aura-lavender"
        >
          <Mic className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => void submit()}
          disabled={disabled || isSubmitting || !value.trim()}
          aria-label="Send message"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-btn bg-aura-orange text-[#0B0B0D] transition-colors hover:bg-aura-orange-hover disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Send className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
