import { loadLocalWorkspace } from '@/services/localStore';

/**
 * Compatibility adapter for legacy callers. The workspace is loaded only
 * from bundled mock data and browser localStorage.
 */
export async function loadWorkspace() {
  const { projects, tasks, teamMembers } = loadLocalWorkspace();
  return { projects, tasks, teamMembers };
}
