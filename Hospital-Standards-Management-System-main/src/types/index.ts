export type UserRole = 'admin' | 'quality_manager' | 'department_head' | 'owner' | 'auditor' | 'viewer';
export type Priority = 'high' | 'medium' | 'low';
export type Status = 'not_started' | 'in_progress' | 'completed' | 'overdue' | 'needs_review';
export type DocumentStatus = 'active' | 'draft' | 'archived' | 'under_review';
export type LinkType = 'policy' | 'procedure' | 'form' | 'guideline';
export type TeamRole = 'lead' | 'member';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  department?: string;
  avatar_url?: string;
  created_at: string;
  updated_at: string;
}

export interface Department {
  id: string;
  name: string;
  head_user_id?: string;
  created_at: string;
}

export interface Standard {
  id: string;
  standard_number: string;
  name: string;
  description?: string;
  owning_department_id?: string;
  responsible_user_id?: string;
  alternate_user_id?: string;
  priority: Priority;
  status: Status;
  completion_percentage: number;
  start_date?: string;
  due_date?: string;
  notes?: string;
  created_by: string;
  created_at: string;
  updated_at: string;
  owning_department?: Department;
  responsible_user?: Profile;
  alternate_user?: Profile;
}

export interface Chapter {
  id: string;
  standard_id: string;
  chapter_number: string;
  name: string;
  description?: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
  sections?: Section[];
}

export interface Section {
  id: string;
  chapter_id: string;
  section_number: string;
  name: string;
  description?: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
  requirements?: Requirement[];
}

export interface Requirement {
  id: string;
  section_id: string;
  requirement_number: string;
  name: string;
  description?: string;
  responsible_user_id?: string;
  due_date?: string;
  status: Status;
  completion_percentage: number;
  sort_order: number;
  created_by: string;
  created_at: string;
  updated_at: string;
  responsible_user?: Profile;
  sub_requirements?: SubRequirement[];
  evidence?: Evidence[];
}

export interface SubRequirement {
  id: string;
  requirement_id: string;
  sub_requirement_number: string;
  name: string;
  description?: string;
  responsible_user_id?: string;
  status: Status;
  completion_percentage: number;
  sort_order: number;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface Evidence {
  id: string;
  requirement_id?: string;
  sub_requirement_id?: string;
  title: string;
  description?: string;
  file_url?: string;
  file_name?: string;
  file_type?: string;
  link_url?: string;
  uploaded_by: string;
  created_at: string;
  updated_at: string;
}

export interface Document {
  id: string;
  document_number: string;
  name: string;
  description?: string;
  version: string;
  issue_date?: string;
  last_updated?: string;
  status: DocumentStatus;
  file_url?: string;
  file_name?: string;
  file_type?: string;
  owning_department_id?: string;
  created_by: string;
  created_at: string;
  updated_at: string;
  owning_department?: Department;
}

export interface DocumentLink {
  id: string;
  document_id: string;
  standard_id?: string;
  requirement_id?: string;
  link_type: LinkType;
  created_by: string;
  created_at: string;
  document?: Document;
}

export interface TeamMember {
  id: string;
  standard_id: string;
  user_id: string;
  role: TeamRole;
  created_at: string;
  user?: Profile;
}

export interface Comment {
  id: string;
  standard_id?: string;
  requirement_id?: string;
  user_id: string;
  content: string;
  created_at: string;
  updated_at: string;
  user?: Profile;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'مدير النظام',
  quality_manager: 'مدير الجودة',
  department_head: 'رئيس القسم',
  owner: 'المسؤول',
  auditor: 'مدقق داخلي',
  viewer: 'مشاهد',
};

export const STATUS_LABELS: Record<Status, string> = {
  not_started: 'لم يبدأ',
  in_progress: 'جاري التنفيذ',
  completed: 'مكتمل',
  overdue: 'متأخر',
  needs_review: 'يحتاج مراجعة',
};

export const PRIORITY_LABELS: Record<Priority, string> = {
  high: 'عالية',
  medium: 'متوسطة',
  low: 'منخفضة',
};

export const DOCUMENT_STATUS_LABELS: Record<DocumentStatus, string> = {
  active: 'فعّال',
  draft: 'مسودة',
  archived: 'مؤرشف',
  under_review: 'قيد المراجعة',
};

export const LINK_TYPE_LABELS: Record<LinkType, string> = {
  policy: 'سياسة',
  procedure: 'إجراء',
  form: 'نموذج',
  guideline: 'دليل',
};

export const canWrite = (role: UserRole): boolean =>
  ['admin', 'quality_manager', 'department_head'].includes(role);

export const canManageUsers = (role: UserRole): boolean => role === 'admin';

export const canUpdateStatus = (role: UserRole): boolean =>
  ['admin', 'quality_manager', 'department_head', 'owner'].includes(role);

export type RequestStatus = 'pending_verification' | 'pending_approval' | 'approved' | 'rejected';

export interface RegistrationRequest {
  id: string;
  email: string;
  full_name: string;
  desired_role: UserRole;
  desired_department?: string;
  is_email_verified: boolean;
  status: RequestStatus;
  reviewed_by?: string;
  review_notes?: string;
  approved_role?: UserRole;
  approved_department?: string;
  created_at: string;
  updated_at: string;
}

export const REQUEST_STATUS_LABELS: Record<RequestStatus, string> = {
  pending_verification: 'بانتظار التحقق',
  pending_approval: 'بانتظار الموافقة',
  approved: 'تمت الموافقة',
  rejected: 'مرفوض',
};
