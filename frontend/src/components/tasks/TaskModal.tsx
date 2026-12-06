import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Trash2 } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input, SelectField, Textarea } from '@/components/ui/Input';
import { useWorkspace } from '@/context/WorkspaceContext';

const taskSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  description: z.string().min(5, 'Add a brief task description'),
  projectId: z.string().min(1, 'Select a project'),
  assigneeId: z.string().min(1, 'Assign to a team member'),
  priority: z.enum(['low', 'medium', 'high']),
  status: z.enum(['todo', 'in-progress', 'review', 'completed']),
  dueDate: z.string().min(1, 'Select a due date'),
});

type TaskFormValues = z.infer<typeof taskSchema>;

export function TaskModal() {
  const {
    projects,
    teamMembers,
    isCreateTaskOpen,
    taskModalDefaults,
    selectedTask,
    closeCreateTaskModal,
    closeTaskDetail,
    createTask,
    updateTask,
    deleteTask,
  } = useWorkspace();

  const isOpen = isCreateTaskOpen || Boolean(selectedTask);
  const isEditing = Boolean(selectedTask);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: '',
      description: '',
      projectId: projects[0]?.id ?? '',
      assigneeId: teamMembers[0]?.id ?? '',
      priority: 'medium',
      status: 'todo',
      dueDate: '2026-12-08',
    },
  });

  useEffect(() => {
    if (selectedTask) {
      reset({
        title: selectedTask.title,
        description: selectedTask.description,
        projectId: selectedTask.projectId,
        assigneeId: selectedTask.assigneeId,
        priority: selectedTask.priority,
        status: selectedTask.status,
        dueDate: selectedTask.dueDate,
      });
    } else if (isCreateTaskOpen) {
      reset({
        title: taskModalDefaults?.title ?? '',
        description: taskModalDefaults?.description ?? '',
        projectId: taskModalDefaults?.projectId ?? projects[0]?.id ?? '',
        assigneeId: taskModalDefaults?.assigneeId ?? teamMembers[0]?.id ?? '',
        priority: taskModalDefaults?.priority ?? 'medium',
        status: taskModalDefaults?.status ?? 'todo',
        dueDate: taskModalDefaults?.dueDate ?? '2026-12-08',
      });
    }
  }, [selectedTask, isCreateTaskOpen, taskModalDefaults, projects, teamMembers, reset]);

  const handleClose = () => {
    if (selectedTask) closeTaskDetail();
    if (isCreateTaskOpen) closeCreateTaskModal();
  };

  const onSubmit = async (values: TaskFormValues) => {
    if (selectedTask) {
      if (await updateTask(selectedTask.id, values)) closeTaskDetail();
    } else {
      if (await createTask(values)) closeCreateTaskModal();
    }
  };

  return (
    <Modal
      open={isOpen}
      onClose={handleClose}
      title={isEditing ? 'Task Details' : 'Create New Task'}
      description={
        isEditing
          ? 'Inspect or update task assignment, status, and schedule.'
          : 'Assign work to a team member and link it to an active project.'
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-aura-text-secondary">
            Task Title
          </label>
          <Input placeholder="e.g., Finalize onboarding flow" {...register('title')} />
          {errors.title && (
            <p className="mt-1 text-xs text-aura-error">{errors.title.message}</p>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-aura-text-secondary">
            Description
          </label>
          <Textarea
            rows={3}
            placeholder="Outline acceptance criteria or deliverables..."
            {...register('description')}
          />
          {errors.description && (
            <p className="mt-1 text-xs text-aura-error">{errors.description.message}</p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-aura-text-secondary">
              Project
            </label>
            <SelectField {...register('projectId')}>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </SelectField>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-aura-text-secondary">
              Assignee
            </label>
            <SelectField {...register('assigneeId')}>
              {teamMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.role})
                </option>
              ))}
            </SelectField>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-aura-text-secondary">
              Status
            </label>
            <SelectField {...register('status')}>
              <option value="todo">To Do</option>
              <option value="in-progress">In Progress</option>
              <option value="review">Review</option>
              <option value="completed">Completed</option>
            </SelectField>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-aura-text-secondary">
              Priority
            </label>
            <SelectField {...register('priority')}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </SelectField>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-aura-text-secondary">
              Due Date
            </label>
            <Input type="date" {...register('dueDate')} />
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-aura-border pt-4">
          {selectedTask ? (
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={() => {
                if (!window.confirm(`Delete "${selectedTask.title}"? This cannot be undone.`)) return;
                void deleteTask(selectedTask.id).then((deleted) => {
                  if (deleted) closeTaskDetail();
                });
              }}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </Button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <Button type="button" variant="secondary" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {isEditing ? 'Save Changes' : 'Create Task'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
