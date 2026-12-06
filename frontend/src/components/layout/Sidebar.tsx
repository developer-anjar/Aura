import { NavLink, useLocation } from 'react-router-dom';
import {
  BarChart3,
  CheckSquare,
  Crown,
  FolderKanban,
  HelpCircle,
  LayoutDashboard,
  Link2,
  Settings,
  Sparkles,
  Users,
  X,
  ArrowRight,
} from 'lucide-react';
import { AuraLogo, SubtleAuraWave } from '@/components/brand/AuraLogo';
import { useWorkspace } from '@/context/WorkspaceContext';
import { cn } from '@/utils/cn';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const PRIMARY_NAV = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard },
  { label: 'AI Assistant', to: '/assistant', icon: Sparkles },
  { label: 'Projects', to: '/projects', icon: FolderKanban },
  { label: 'Tasks', to: '/tasks', icon: CheckSquare },
  { label: 'Team', to: '/team', icon: Users },
  { label: 'Reports', to: '/reports', icon: BarChart3 },
  { label: 'Integrations', to: '/integrations', icon: Link2 },
];

const SECONDARY_NAV = [
  { label: 'Settings', to: '/settings', icon: Settings },
  { label: 'Help & Support', to: '/help', icon: HelpCircle },
];

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const location = useLocation();
  const { setProModalOpen } = useWorkspace();

  const isRouteActive = (to: string) => {
    if (to === '/') return location.pathname === '/';
    return location.pathname.startsWith(to);
  };

  const renderNavItem = (item: (typeof PRIMARY_NAV)[number]) => {
    const Icon = item.icon;
    const active = isRouteActive(item.to);

    return (
      <NavLink
        key={item.to}
        to={item.to}
        onClick={onCloseMobile}
        className={cn(
          'group relative flex items-center gap-3 rounded-btn px-3 py-2.5 text-sm transition-colors duration-150',
          active
            ? 'bg-aura-orange/[0.11] font-medium text-aura-text border border-aura-orange/25'
            : 'text-aura-text-muted border border-transparent hover:bg-aura-card-secondary/70 hover:text-aura-text-secondary'
        )}
      >
        {active && (
          <span
            aria-hidden="true"
            className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-aura-orange"
          />
        )}
        <Icon
          className={cn(
            'h-[18px] w-[18px] shrink-0 transition-colors',
            active
              ? 'text-aura-orange'
              : 'text-aura-text-muted group-hover:text-aura-text-secondary'
          )}
        />
        <span className="truncate">{item.label}</span>
        {item.to === '/assistant' && !active && (
          <span className="ml-auto rounded bg-aura-lavender-bg px-1.5 py-0.5 text-[10px] font-medium text-aura-lavender">
            AI
          </span>
        )}
      </NavLink>
    );
  };

  const sidebarContent = (
    <div className="flex h-full w-[260px] flex-col border-r border-aura-border bg-aura-sidebar">
      {/* Brand Section */}
      <div className="flex h-16 items-center justify-between px-5">
        <NavLink
          to="/"
          onClick={onCloseMobile}
          className="flex items-center gap-3 focus:outline-none"
        >
          <AuraLogo size={30} />
          <div className="leading-tight">
            <div className="text-base font-bold tracking-tight text-aura-text">
              AURA
            </div>
            <div className="text-[11px] font-medium text-aura-text-muted">
              AI Operations Agent
            </div>
          </div>
        </NavLink>

        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-1.5 text-aura-text-muted hover:bg-aura-card-secondary hover:text-aura-text lg:hidden"
          aria-label="Close navigation drawer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-3" aria-label="Main navigation">
        <div className="space-y-1">{PRIMARY_NAV.map(renderNavItem)}</div>

        <div className="my-4 h-px bg-aura-border" />

        <div className="space-y-1">{SECONDARY_NAV.map(renderNavItem)}</div>
      </nav>

      {/* Bottom AURA Pro Card */}
      <div className="p-3.5">
        <div className="relative overflow-hidden rounded-card border border-aura-border bg-aura-card p-4">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-14 overflow-hidden opacity-85">
            <SubtleAuraWave className="h-full w-full" />
          </div>

          <div className="relative z-10 pt-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-aura-text">AURA Pro</span>
              <Crown className="h-3.5 w-3.5 text-aura-orange" />
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-aura-text-secondary">
              Unlock advanced AI workflows, integrations, and team insights.
            </p>
            <button
              type="button"
              onClick={() => {
                setProModalOpen(true);
                onCloseMobile();
              }}
              className="mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-btn border border-aura-lavender/35 bg-aura-lavender-bg/80 px-3 py-2 text-xs font-medium text-aura-text transition-colors hover:border-aura-lavender/60 hover:bg-aura-lavender-bg"
            >
              <span>Upgrade to Pro</span>
              <ArrowRight className="h-3.5 w-3.5 text-aura-lavender" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-[260px]">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Out Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 transition-opacity"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
