import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input, SelectField, Textarea } from '@/components/ui/Input';
import { useWorkspace } from '@/context/WorkspaceContext';
import { useAuth } from '@/context/AuthContext';

const projectSchema = z.object({
  name: z.string().min(2, 'Project name must be at least 2 characters'),
  description: z.string().min(3, 'Add a short category or tagline'),
  summary: z.string().min(10, 'Provide a concise project summary'),
  accent: z.enum(['orange', 'lavender']),
});

type ProjectFormValues = z.infer<typeof projectSchema>;

export function CreateProjectModal() {
  const {
    isCreateProjectOpen,
    closeCreateProjectModal,
    createProject,
  } = useWorkspace();
  const { user } = useAuth();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProjectFormValues>({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      name: '',
      description: '',
      summary: '',
      accent: 'orange',
    },
  });

  useEffect(() => {
    if (isCreateProjectOpen) {
      reset({
        name: '',
        description: '',
        summary: '',
        accent: 'orange',
      });
    }
  }, [isCreateProjectOpen, user?.id, reset]);

  const onSubmit = async (values: ProjectFormValues) => {
    const project = await createProject({
      ...values,
      tags: [values.description.split(' ')[0] || 'Workspace'],
    });
    if (project) closeCreateProjectModal();
  };

  return (
    <Modal
      open={isCreateProjectOpen}
      onClose={closeCreateProjectModal}
      title="Create New Project"
      description="Initialize a workspace project and assign an operations owner."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-aura-text-secondary">
            Project Name
          </label>
          <Input placeholder="e.g., Pulse Analytics Portal" {...register('name')} />
          {errors.name && (
            <p className="mt-1 text-xs text-aura-error">{errors.name.message}</p>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-aura-text-secondary">
            Short Category
          </label>
          <Input placeholder="e.g., Web Platform" {...register('description')} />
          {errors.description && (
            <p className="mt-1 text-xs text-aura-error">{errors.description.message}</p>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-aura-text-secondary">
            Project Summary
          </label>
          <Textarea
            rows={3}
            placeholder="Describe core deliverables, scope, and team objective..."
            {...register('summary')}
          />
          {errors.summary && (
            <p className="mt-1 text-xs text-aura-error">{errors.summary.message}</p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-aura-text-secondary">
              Project Owner
            </label>
            <Input value={String(user?.user_metadata.name ?? user?.email ?? 'Current user')} readOnly />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-aura-text-secondary">
              Accent
            </label>
            <SelectField {...register('accent')}>
              <option value="orange">Orange</option>
              <option value="lavender">Lavender</option>
            </SelectField>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-aura-border pt-4">
          <Button type="button" variant="secondary" onClick={closeCreateProjectModal}>
            Cancel
          </Button>
          <Button type="submit" variant="primary">
            Create Project
          </Button>
        </div>
      </form>
    </Modal>
  );
}
