import { Copy, Download, Sparkles } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { useWorkspace } from '@/context/WorkspaceContext';
import { reportToMarkdown } from '@/services/reportService';

export function ReportPreviewModal() {
  const { generatedReport, isReportModalOpen, closeReportModal, addToast } =
    useWorkspace();

  if (!generatedReport) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(reportToMarkdown(generatedReport));
      addToast({
        title: 'Copied to clipboard',
        description: 'Markdown report ready to paste.',
        variant: 'success',
      });
    } catch {
      addToast({
        title: 'Copy unavailable',
        description: 'Use Download Markdown to save the report.',
      });
    }
  };

  const handleDownload = () => {
    const content = reportToMarkdown(generatedReport);
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `aura-operations-report-${Date.now()}.md`;
    link.click();
    URL.revokeObjectURL(url);
    addToast({ title: 'Report downloaded', variant: 'success' });
  };

  return (
    <Modal
      open={isReportModalOpen}
      onClose={closeReportModal}
      title={generatedReport.title}
      description={`Generated ${generatedReport.generatedAt} • ${generatedReport.generatedBy}`}
      maxWidthClass="max-w-2xl"
    >
      <div className="max-h-[65vh] space-y-4 overflow-y-auto pr-1">
        <div className="rounded-xl border border-aura-lavender/30 bg-aura-lavender-bg/40 p-4">
          <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-aura-lavender">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Executive Summary</span>
          </div>
          <p className="text-sm leading-relaxed text-aura-text">
            {generatedReport.summary}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-aura-border bg-aura-card-secondary p-3">
            <div className="text-[11px] text-aura-text-muted">Projects</div>
            <div className="mt-1 text-lg font-semibold text-aura-text">
              {generatedReport.metrics.totalProjects}
            </div>
          </div>
          <div className="rounded-xl border border-aura-border bg-aura-card-secondary p-3">
            <div className="text-[11px] text-aura-text-muted">Completion</div>
            <div className="mt-1 text-lg font-semibold text-aura-orange">
              {generatedReport.metrics.completionRate}%
            </div>
          </div>
          <div className="rounded-xl border border-aura-border bg-aura-card-secondary p-3">
            <div className="text-[11px] text-aura-text-muted">In Progress</div>
            <div className="mt-1 text-lg font-semibold text-aura-lavender">
              {generatedReport.metrics.inProgressTasks}
            </div>
          </div>
          <div className="rounded-xl border border-aura-border bg-aura-card-secondary p-3">
            <div className="text-[11px] text-aura-text-muted">Overdue</div>
            <div className="mt-1 text-lg font-semibold text-aura-error">
              {generatedReport.metrics.overdueTasks}
            </div>
          </div>
        </div>

        {generatedReport.sections.map((section) => (
          <div
            key={section.title}
            className="rounded-xl border border-aura-border bg-aura-card-secondary/60 p-4"
          >
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-aura-text-secondary">
              {section.title}
            </h4>
            <ul className="space-y-1.5 text-sm text-aura-text-secondary">
              {section.items.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-aura-orange" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-aura-border pt-4">
        <Button type="button" variant="secondary" size="sm" onClick={handleCopy}>
          <Copy className="h-3.5 w-3.5" />
          Copy Markdown
        </Button>
        <Button type="button" variant="primary" size="sm" onClick={handleDownload}>
          <Download className="h-3.5 w-3.5" />
          Download .md
        </Button>
      </div>
    </Modal>
  );
}
