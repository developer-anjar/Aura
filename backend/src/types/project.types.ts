export interface ProjectRecord {
  id: string;
  name: string;
  description: string;
  owner_id: string;
  created_at: string;
}

export interface ProjectMemberRecord {
  project_id: string;
  user_id: string;
  role: string;
  created_at: string;
}
