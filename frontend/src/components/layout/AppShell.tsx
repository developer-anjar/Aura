import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { ToastContainer } from '@/components/ui/ToastContainer';
import { TaskModal } from '@/components/tasks/TaskModal';
import { CreateProjectModal } from '@/components/projects/CreateProjectModal';
import { ReportPreviewModal } from '@/components/reports/ReportPreviewModal';
import { ProModal } from '@/components/layout/ProModal';

export function AppShell() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-aura-bg text-aura-text">
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-h-screen flex-col lg:pl-[260px]">
        <Topbar onOpenMobileMenu={() => setMobileMenuOpen(true)} />

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6">
          <Outlet />
        </main>
      </div>

      {/* Global Modals & Toast Feedback */}
      <TaskModal />
      <CreateProjectModal />
      <ReportPreviewModal />
      <ProModal />
      <ToastContainer />
    </div>
  );
}
