import { apiRequest } from '@/services/apiClient';
import { Project, Task, TeamMember } from '@/types';

interface ApiResponse<T> {
  success: true;
  data: T;
}

interface ProjectRow {
  id: string;
  name: string;
  description: string;
  owner_id: string;
  created_at: string;
}

export interface TaskApiRecord {
  id: string;
  project_id: string;
  title: string;
  description: string;
  assigned_to: string | null;
  status: Task['status'] | 'in_progress';
  priority: Task['priority'];
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

interface MemberRow {
  id: string;
  name: string;
  role: string;
}

export function mapTaskFromApi(task: TaskApiRecord): Task {
  return {
    id: task.id,
    title: task.title,
    description: task.description,
    projectId: task.project_id,
    assigneeId: task.assigned_to ?? '',
    status: task.status === 'in_progress' ? 'in-progress' : task.status,
    priority: task.priority,
    dueDate: task.due_date ?? '',
    tags: [],
    createdAt: task.created_at.slice(0, 10),
    updatedAt: task.updated_at.slice(0, 10),
  };
}

export async function loadWorkspace() {
  const [projectResponse, taskResponse] = await Promise.all([
    apiRequest<ApiResponse<ProjectRow[]>>('/projects'),
    apiRequest<ApiResponse<TaskApiRecord[]>>('/tasks'),
  ]);
  const projects = projectResponse.data;
  const tasks = taskResponse.data.map(mapTaskFromApi);
  const membersById = new Map<string, TeamMember>();
  const projectMembers = await Promise.all(
    projects.map((project) =>
      apiRequest<ApiResponse<MemberRow[]>>(`/projects/${project.id}/members`)
    )
  );
  projectMembers.flatMap((response) => response.data).forEach((member) => {
    if (!membersById.has(member.id)) {
      const initials = member.name
        .split(/\s+/)
        .map((part) => part[0] ?? '')
        .join('')
        .slice(0, 2)
        .toUpperCase();
      membersById.set(member.id, {
        id: member.id,
        name: member.name,
        role: member.role,
        title: member.role,
        email: '',
        avatarInitials: initials,
        accentColor: 'orange',
        capacityHours: 40,
        status: 'offline',
      });
    }
  });

  const mappedProjects: Project[] = projects.map((project, index) => {
    const projectTasks = tasks.filter((task) => task.projectId === project.id);
    const completed = projectTasks.filter((task) => task.status === 'completed').length;
    const members = projectMembers[index]?.data ?? [];
    const descriptionParts = project.description.split('\n\n');
    return {
      id: project.id,
      name: project.name,
      description: descriptionParts[0].slice(0, 60),
      summary: descriptionParts.slice(1).join('\n\n') || project.description,
      ownerId: project.owner_id,
      memberIds: members.map((member) => member.id),
      progress: projectTasks.length ? Math.round((completed / projectTasks.length) * 100) : 0,
      status: 'active',
      dueDate: '',
      accent: 'orange',
      tags: [],
      createdAt: project.created_at.slice(0, 10),
    };
  });
  return { projects: mappedProjects, tasks, teamMembers: [...membersById.values()] };
}
