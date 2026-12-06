import type { SupabaseClient, User } from '@supabase/supabase-js';
import { ProjectService } from './project.service.js';
import { AppError, databaseError } from '../utils/errors.js';

export class TeamService {
  private readonly projects: ProjectService;

  constructor(private readonly db: SupabaseClient) {
    this.projects = new ProjectService(db);
  }

  async listMembers(user: User, projectId: string) {
    await this.projects.assertAccess(user, projectId);
    const { data: memberships, error: membershipError } = await this.db
      .from('project_members')
      .select('user_id,role')
      .eq('project_id', projectId);
    if (membershipError) throw databaseError();
    const ids = [...new Set([...(memberships ?? []).map((row) => row.user_id), user.id])];
    const { data: profiles, error: profileError } = await this.db
      .from('profiles')
      .select('id,name,role')
      .in('id', ids);
    if (profileError) throw databaseError();
    const roles = new Map((memberships ?? []).map((row) => [row.user_id, row.role]));
    return (profiles ?? []).map((profile) => ({
      id: profile.id,
      name: profile.name,
      role: roles.get(profile.id) ?? 'owner',
    }));
  }

  async getMemberByName(user: User, projectId: string, name: string) {
    const members = await this.listMembers(user, projectId);
    const matches = members.filter((member) => member.name.toLowerCase() === name.toLowerCase());
    if (matches.length !== 1) {
      throw new AppError(400, 'MEMBER_NOT_UNIQUE', 'Please identify a single project member by name.');
    }
    return matches[0];
  }
}
