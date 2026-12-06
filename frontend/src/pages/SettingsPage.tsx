import React, { useState } from 'react';
import { Bell, Palette, Sliders, User } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input, SelectField, Textarea } from '@/components/ui/Input';
import { useWorkspace } from '@/context/WorkspaceContext';
import { ThemePreset } from '@/types';
import { cn } from '@/utils/cn';

const THEME_OPTIONS: {
  id: ThemePreset;
  name: string;
  description: string;
  swatches: [string, string, string];
}[] = [
  {
    id: 'aura-obsidian',
    name: 'AURA Obsidian (Default)',
    description: 'Deep black, charcoal surfaces, orange primary, lavender highlights.',
    swatches: ['#0B0B0D', '#FF8A24', '#B99AFF'],
  },
  {
    id: 'aura-slate',
    name: 'AURA Midnight Slate',
    description: 'Cool dark slate surfaces with balanced orange & lavender contrast.',
    swatches: ['#0E1015', '#FF8A24', '#B99AFF'],
  },
  {
    id: 'aura-contrast',
    name: 'AURA High Contrast',
    description: 'True obsidian canvas with crisp elevated borders for bright rooms.',
    swatches: ['#050507', '#FF9B42', '#B99AFF'],
  },
];

export function SettingsPage() {
  const { settings, updateSettings } = useWorkspace();

  const [name, setName] = useState(settings.profile.name);
  const [role, setRole] = useState(settings.profile.role);
  const [email, setEmail] = useState(settings.profile.email);
  const [bio, setBio] = useState(settings.profile.bio);

  const [workspaceName, setWorkspaceName] = useState(settings.workspace.name);
  const [defaultProjectView, setDefaultProjectView] = useState(
    settings.workspace.defaultProjectView
  );
  const [defaultTaskView, setDefaultTaskView] = useState(
    settings.workspace.defaultTaskView
  );
  const [aiAutoSuggest, setAiAutoSuggest] = useState(
    settings.workspace.aiAutoSuggest
  );

  const [notifications, setNotifications] = useState(settings.notifications);
  const [theme, setTheme] = useState<ThemePreset>(settings.appearance.theme);

  const saveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      profile: { name, role, email, bio },
    });
  };

  const saveWorkspace = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      workspace: {
        name: workspaceName,
        defaultProjectView,
        defaultTaskView,
        aiAutoSuggest,
      },
    });
  };

  const toggleNotif = (key: keyof typeof notifications) => {
    const next = { ...notifications, [key]: !notifications[key] };
    setNotifications(next);
    updateSettings({ notifications: next });
  };

  const handleThemeChange = (nextTheme: ThemePreset) => {
    setTheme(nextTheme);
    updateSettings({
      appearance: {
        ...settings.appearance,
        theme: nextTheme,
      },
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-aura-text">
          Settings
        </h1>
        <p className="mt-1 text-sm text-aura-text-secondary">
          Configure your profile, workspace defaults, notifications, and AURA
          appearance.
        </p>
      </div>

      {/* Profile Settings */}
      <form
        onSubmit={saveProfile}
        className="rounded-card border border-aura-border bg-aura-card p-6"
      >
        <div className="mb-4 flex items-center gap-2">
          <User className="h-4 w-4 text-aura-orange" />
          <h2 className="text-base font-semibold text-aura-text">
            Profile Settings
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-aura-text-secondary">
              Full Name
            </label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-aura-text-secondary">
              Role Label
            </label>
            <Input value={role} onChange={(e) => setRole(e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-aura-text-secondary">
              Email Address
            </label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-aura-text-secondary">
              Bio
            </label>
            <Textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <Button type="submit" variant="primary" size="sm">
            Save Profile
          </Button>
        </div>
      </form>

      {/* Workspace Settings */}
      <form
        onSubmit={saveWorkspace}
        className="rounded-card border border-aura-border bg-aura-card p-6"
      >
        <div className="mb-4 flex items-center gap-2">
          <Sliders className="h-4 w-4 text-aura-lavender" />
          <h2 className="text-base font-semibold text-aura-text">
            Workspace Settings
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-aura-text-secondary">
              Workspace Name
            </label>
            <Input
              value={workspaceName}
              onChange={(e) => setWorkspaceName(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-aura-text-secondary">
              Default Projects View
            </label>
            <SelectField
              value={defaultProjectView}
              onChange={(e) =>
                setDefaultProjectView(e.target.value as 'grid' | 'list')
              }
            >
              <option value="grid">Grid</option>
              <option value="list">List</option>
            </SelectField>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-aura-text-secondary">
              Default Tasks View
            </label>
            <SelectField
              value={defaultTaskView}
              onChange={(e) =>
                setDefaultTaskView(e.target.value as 'list' | 'kanban')
              }
            >
              <option value="list">List</option>
              <option value="kanban">Kanban Board</option>
            </SelectField>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between rounded-xl border border-aura-border bg-aura-card-secondary/50 px-4 py-3">
          <div>
            <div className="text-xs font-medium text-aura-text">
              Proactive AURA Prompt Suggestions
            </div>
            <div className="text-[11px] text-aura-text-muted">
              Show context-aware prompts in AI Assistant workspace
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={aiAutoSuggest}
            onClick={() => setAiAutoSuggest((prev) => !prev)}
            className={cn(
              'relative h-6 w-11 rounded-full transition-colors',
              aiAutoSuggest ? 'bg-aura-orange' : 'bg-aura-border'
            )}
          >
            <span
              className={cn(
                'block h-5 w-5 translate-y-0.5 rounded-full bg-white transition-transform',
                aiAutoSuggest ? 'translate-x-[22px]' : 'translate-x-0.5'
              )}
            />
          </button>
        </div>

        <div className="mt-4 flex justify-end">
          <Button type="submit" variant="primary" size="sm">
            Save Workspace
          </Button>
        </div>
      </form>

      {/* Notification Preferences */}
      <div className="rounded-card border border-aura-border bg-aura-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <Bell className="h-4 w-4 text-aura-orange" />
          <h2 className="text-base font-semibold text-aura-text">
            Notification Preferences
          </h2>
        </div>

        <div className="space-y-2.5">
          {[
            {
              key: 'taskAssignments' as const,
              title: 'Task Assignments',
              desc: 'Notify when a task is assigned or status changes',
            },
            {
              key: 'dailyAiDigest' as const,
              title: 'Daily AURA Digest',
              desc: 'Receive automated morning project briefing summaries',
            },
            {
              key: 'overdueAlerts' as const,
              title: 'Overdue Task Alerts',
              desc: 'Highlight tasks approaching or past their target date',
            },
            {
              key: 'mentions' as const,
              title: 'Team Mentions',
              desc: 'Alert when teammates reference you in activity updates',
            },
          ].map((item) => {
            const enabled = notifications[item.key];
            return (
              <div
                key={item.key}
                className="flex items-center justify-between rounded-xl border border-aura-border bg-aura-card-secondary/50 px-4 py-3"
              >
                <div>
                  <div className="text-xs font-medium text-aura-text">
                    {item.title}
                  </div>
                  <div className="text-[11px] text-aura-text-muted">
                    {item.desc}
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() => toggleNotif(item.key)}
                  className={cn(
                    'relative h-6 w-11 rounded-full transition-colors',
                    enabled ? 'bg-aura-orange' : 'bg-aura-border'
                  )}
                >
                  <span
                    className={cn(
                      'block h-5 w-5 translate-y-0.5 rounded-full bg-white transition-transform',
                      enabled ? 'translate-x-[22px]' : 'translate-x-0.5'
                    )}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Appearance Settings */}
      <div className="rounded-card border border-aura-border bg-aura-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <Palette className="h-4 w-4 text-aura-lavender" />
          <h2 className="text-base font-semibold text-aura-text">
            Appearance &amp; Theme
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {THEME_OPTIONS.map((preset) => {
            const selected = theme === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleThemeChange(preset.id)}
                className={cn(
                  'rounded-xl border p-4 text-left transition-colors',
                  selected
                    ? 'border-aura-orange bg-aura-orange/10'
                    : 'border-aura-border bg-aura-card-secondary/50 hover:border-[#3A3A44]'
                )}
              >
                <div className="flex items-center gap-1.5">
                  {preset.swatches.map((hex) => (
                    <span
                      key={hex}
                      className="h-4 w-4 rounded-full border border-white/15"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
                <div className="mt-3 text-xs font-semibold text-aura-text">
                  {preset.name}
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-aura-text-secondary">
                  {preset.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
