// ── Enums ────────────────────────────────────────────────────────────────────

export type CollaboratorRole = 'viewer' | 'editor' | 'admin';

export type CriteriaType =
  | 'thematic'
  | 'geographic'
  | 'filter'
  | 'classification'
  | 'evaluation';

export type EventCategory =
  | 'political'
  | 'cultural'
  | 'scientific'
  | 'military'
  | 'economic'
  | 'religious'
  | 'social'
  | 'artistic';

// ── Core tables ───────────────────────────────────────────────────────────────

export interface Profile {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  created_at: string;
  updated_at: string;
}

export interface Label {
  id: string;
  name: string;
  color: string;
  created_by: string | null;
  created_at: string;
}

export interface Criteria {
  id: string;
  name: string;
  description: string | null;
  type: CriteriaType;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Timeline {
  id: string;
  owner_id: string | null;
  title: string;
  description: string | null;
  period_start: number;
  period_end: number;
  cover_image_url: string | null;
  is_public: boolean;
  created_at: string;
  updated_at: string;
  // joined relations (optional — present when select includes them)
  events?: TimelineEvent[];
  labels?: Label[];
  criteria?: TimelineCriteria[];
  collaborators?: Collaborator[];
  owner?: Profile;
}

export interface TimelineEvent {
  id: string;
  timeline_id: string;
  title: string;
  description: string | null;
  year: number;
  date: string | null;
  category: EventCategory | null;
  importance: number;
  image_url: string | null;
  created_at: string;
  updated_at: string;
  // joined
  labels?: Label[];
}

export interface Collaborator {
  id: string;
  timeline_id: string;
  user_id: string;
  role: CollaboratorRole;
  invited_by: string | null;
  accepted_at: string | null;
  created_at: string;
  // joined
  user?: Profile;
  inviter?: Profile;
}

// ── Junction tables ───────────────────────────────────────────────────────────

export interface TimelineLabel {
  timeline_id: string;
  label_id: string;
}

export interface EventLabel {
  event_id: string;
  label_id: string;
}

export interface TimelineCriteria {
  timeline_id: string;
  criteria_id: string;
  value: string | null;
  // joined
  criteria?: Criteria;
}

// ── Insert / Update helpers ───────────────────────────────────────────────────

export type TimelineInsert = Pick<
  Timeline,
  'owner_id' | 'title' | 'period_start' | 'period_end' | 'is_public'
> &
  Partial<Pick<Timeline, 'description' | 'cover_image_url'>>;

export type TimelineUpdate = Partial<
  Pick<Timeline, 'title' | 'description' | 'period_start' | 'period_end' | 'cover_image_url' | 'is_public'>
>;

export type TimelineEventInsert = Pick<
  TimelineEvent,
  'timeline_id' | 'title' | 'year'
> &
  Partial<Pick<TimelineEvent, 'description' | 'date' | 'category' | 'importance' | 'image_url'>>;

export type TimelineEventUpdate = Partial<
  Pick<TimelineEvent, 'title' | 'description' | 'year' | 'date' | 'category' | 'importance' | 'image_url'>
>;

export type CollaboratorInsert = Pick<
  Collaborator,
  'timeline_id' | 'user_id' | 'role'
> &
  Partial<Pick<Collaborator, 'invited_by'>>;

export type LabelInsert = Pick<Label, 'name' | 'color'> &
  Partial<Pick<Label, 'created_by'>>;

export type CriteriaInsert = Pick<Criteria, 'name' | 'type'> &
  Partial<Pick<Criteria, 'description' | 'created_by'>>;
