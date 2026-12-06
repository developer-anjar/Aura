import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckSquare,
  ChevronDown,
  FolderKanban,
  LogOut,
  Menu,
  Search,
  Settings,
  Sparkles,
  User,
} from 'lucide-react';
import { useWorkspace } from '@/context/WorkspaceContext';
import { useAuth } from '@/context/AuthContext';
import { Dropdown } from '@/components/ui/Dropdown';
import { cn } from '@/utils/cn';

interface TopbarProps {
  onOpenMobileMenu: () => void;
}

export function Topbar({ onOpenMobileMenu }: TopbarProps) {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const {
    projects,
    tasks,
    notifications,
    settings,
    searchQuery,
    setSearchQuery,
    markNotificationRead,
    markAllNotificationsRead,
    openTaskDetail,
    sendAssistantMessage,
    addToast,
  } = useWorkspace();

  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  // Cmd/Ctrl + K focus shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchRef.current?.focus();
        setSearchFocused(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Close popovers on outside click
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { projects: [], tasks: [] };

    return {
      projects: projects
        .filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q)
        )
        .slice(0, 3),
      tasks: tasks
        .filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            t.description.toLowerCase().includes(q)
        )
        .slice(0, 4),
    };
  }, [searchQuery, projects, tasks]);

  const showSearchResults = searchFocused && searchQuery.trim().length > 0;

  const initials = settings.profile.name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-aura-border bg-aura-bg/95 px-4 backdrop-blur-sm sm:px-6">
      {/* Left: Mobile Menu + Global Search */}
      <div className="flex flex-1 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="inline-flex h-9 w-9 items-center justify-center rounded-btn border border-aura-border bg-aura-card text-aura-text-secondary hover:text-aura-text lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div ref={searchBoxRef} className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-aura-text-muted" />
          <input
            ref={searchRef}
            type="text"
            value={searchQuery}
            onFocus={() => setSearchFocused(true)}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search projects, tasks, or ask AURA..."
            className="h-10 w-full rounded-btn border border-aura-border bg-aura-input pl-10 pr-16 text-sm text-aura-text placeholder:text-aura-text-muted transition-colors focus:border-aura-orange/60 focus:outline-none"
          />
          <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 items-center gap-1 rounded border border-aura-border bg-aura-card-secondary px-1.5 py-0.5 font-mono text-[10px] text-aura-text-muted sm:inline-flex">
            ⌘ K
          </kbd>

          {showSearchResults && (
            <div className="absolute left-0 right-0 top-12 z-50 rounded-card border border-aura-border bg-aura-card p-2 shadow-2xl">
              {searchResults.projects.length === 0 && searchResults.tasks.length === 0 ? (
                <div className="px-3 py-3 text-xs text-aura-text-secondary">
                  No direct matches for "{searchQuery}".
                </div>
              ) : (
                <>
                  {searchResults.projects.length > 0 && (
                    <div className="mb-2">
                      <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-aura-text-muted">
                        Projects
                      </div>
                      {searchResults.projects.map((project) => (
                        <button
                          key={project.id}
                          type="button"
                          onClick={() => {
                            navigate(`/projects/${project.id}`);
                            setSearchFocused(false);
                          }}
                          className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm text-aura-text hover:bg-aura-card-secondary"
                        >
                          <span className="flex items-center gap-2.5">
                            <FolderKanban className="h-4 w-4 text-aura-orange" />
                            <span>{project.name}</span>
                          </span>
                          <span className="text-xs text-aura-text-muted">
                            {project.progress}%
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults.tasks.length > 0 && (
                    <div className="mb-1">
                      <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-aura-text-muted">
                        Tasks
                      </div>
                      {searchResults.tasks.map((task) => (
                        <button
                          key={task.id}
                          type="button"
                          onClick={() => {
                            openTaskDetail(task);
                            setSearchFocused(false);
                          }}
                          className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm text-aura-text hover:bg-aura-card-secondary"
                        >
                          <span className="flex items-center gap-2.5 truncate">
                            <CheckSquare className="h-4 w-4 shrink-0 text-aura-lavender" />
                            <span className="truncate">{task.title}</span>
                          </span>
                          <span className="ml-2 shrink-0 text-xs capitalize text-aura-text-muted">
                            {task.priority}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}

              <div className="mt-1 border-t border-aura-border pt-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const query = searchQuery;
                    setSearchFocused(false);
                    navigate('/assistant');
                    void sendAssistantMessage(query, 'all');
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-aura-lavender hover:bg-aura-lavender-bg/60"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Ask AURA about "{searchQuery}"</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right: Quick AI (Mobile) + Notifications + User Profile */}
      <div className="flex items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={() => navigate('/assistant')}
          className="inline-flex h-9 items-center gap-1.5 rounded-btn border border-aura-lavender/30 bg-aura-lavender-bg px-2.5 text-xs font-medium text-aura-lavender lg:hidden"
          aria-label="Open AI Assistant"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>AURA</span>
        </button>

        {/* Notifications Popover */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-btn border border-aura-border bg-aura-card text-aura-text-secondary transition-colors hover:border-[#3A3A44] hover:text-aura-text"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-aura-orange" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-11 z-50 w-80 rounded-card border border-aura-border bg-aura-card p-3 shadow-2xl">
              <div className="mb-2 flex items-center justify-between px-1">
                <span className="text-sm font-semibold text-aura-text">
                  Notifications
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="text-xs font-medium text-aura-orange hover:text-aura-orange-hover"
                  >
                    Mark all read
                  </button>
                )}
              </div>
              <div className="space-y-1.5">
                {notifications.map((notif) => (
                  <button
                    key={notif.id}
                    type="button"
                    onClick={() => markNotificationRead(notif.id)}
                    className={cn(
                      'w-full rounded-xl border px-3 py-2.5 text-left transition-colors',
                      notif.read
                        ? 'border-transparent bg-transparent hover:bg-aura-card-secondary/50'
                        : 'border-aura-border bg-aura-card-secondary'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-aura-text">
                        {notif.title}
                      </span>
                      <span className="text-[11px] text-aura-text-muted">
                        {notif.time}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-aura-text-secondary">
                      {notif.description}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Dropdown */}
        <Dropdown
          trigger={
            <button
              type="button"
              className="flex items-center gap-2.5 rounded-btn border border-transparent px-2 py-1 text-left transition-colors hover:border-aura-border hover:bg-aura-card"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-full border border-aura-orange/35 bg-aura-card-secondary text-xs font-semibold text-aura-text">
                {initials}
              </div>
              <div className="hidden text-left sm:block">
                <div className="text-xs font-semibold text-aura-text leading-tight">
                  {settings.profile.name}
                </div>
                <div className="text-[11px] text-aura-text-muted leading-tight">
                  {settings.profile.role}
                </div>
              </div>
              <ChevronDown className="hidden h-3.5 w-3.5 text-aura-text-muted sm:block" />
            </button>
          }
          items={[
            {
              label: 'My Profile',
              icon: <User className="h-4 w-4" />,
              onClick: () => navigate('/settings'),
            },
            {
              label: 'Account Settings',
              icon: <Settings className="h-4 w-4" />,
              onClick: () => navigate('/settings'),
            },
            {
              label: 'Sign Out',
              icon: <LogOut className="h-4 w-4" />,
              danger: true,
              dividerAbove: true,
              onClick: () => {
                void signOut().catch((error: unknown) =>
                  addToast({
                    title: 'Sign out failed',
                    description: error instanceof Error ? error.message : 'Please try again.',
                    variant: 'error',
                  })
                );
              },
            },
          ]}
        />
      </div>
    </header>
  );
}
