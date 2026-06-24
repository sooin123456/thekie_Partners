-- THEKIE Partner Hub production schema draft
-- PostgreSQL/Supabase compatible baseline. RLS policies should be added when the final auth provider is selected.

create table runtime_snapshots (
  runtime_key text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create table partners (
  id bigserial primary key,
  partner_name text not null,
  partner_type text not null check (partner_type in ('전략적 파트너', '영업 파트너', '우수 파트너')),
  approval_status text not null default 'pending' check (approval_status in ('approved', 'pending', 'blocked')),
  contact_name text,
  email text not null unique,
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table admin_users (
  id bigserial primary key,
  email text not null unique,
  display_name text not null,
  status text not null default 'active' check (status in ('active', 'blocked')),
  created_at timestamptz not null default now()
);

create table memos (
  id bigserial primary key,
  partner_id bigint not null references partners(id),
  title text not null,
  body text not null,
  ai_summary text,
  tags text[] not null default '{}',
  status text not null default '내 메모',
  shared boolean not null default false,
  customer_hint text,
  building_hint text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table memo_versions (
  id bigserial primary key,
  memo_id bigint not null references memos(id) on delete cascade,
  actor_type text not null check (actor_type in ('partner', 'admin', 'system')),
  actor_id bigint,
  before_body text,
  after_body text not null,
  change_reason text,
  created_at timestamptz not null default now()
);

create table memo_comments (
  id bigserial primary key,
  memo_id bigint not null references memos(id) on delete cascade,
  author_type text not null check (author_type in ('partner', 'admin', 'system')),
  author_id bigint,
  body text not null,
  visibility text not null default 'partner_visible' check (visibility in ('partner_visible', 'admin_internal')),
  email_queued boolean not null default false,
  created_at timestamptz not null default now()
);

create table review_files (
  id bigserial primary key,
  linked_type text not null check (linked_type in ('memo', 'zeb_case')),
  linked_id bigint not null,
  original_name text not null,
  storage_key text not null,
  extension text not null,
  byte_size bigint not null,
  scan_status text not null default 'queued' check (scan_status in ('queued', 'clean', 'blocked')),
  extraction_status text not null default 'pending' check (extraction_status in ('pending', 'processing', 'confirmed', 'failed')),
  extracted_json jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table zeb_cases (
  id bigserial primary key,
  partner_id bigint not null references partners(id),
  source_memo_id bigint references memos(id),
  address text,
  building_use text,
  area_m2 numeric,
  floors text,
  building_type text,
  confidence integer not null default 0 check (confidence between 0 and 100),
  expected_grade text,
  partner_status text not null default '보완 필요',
  missing_requirements text[] not null default '{}',
  private_cost_range text,
  private_formula_note text,
  metering_recommendation jsonb not null default '[]',
  criteria_version text not null default 'draft-2026-06',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table opportunities (
  id bigserial primary key,
  memo_id bigint references memos(id),
  zeb_case_id bigint references zeb_cases(id),
  partner_id bigint not null references partners(id),
  stage text not null default '상담 예정',
  owner_admin_id bigint references admin_users(id),
  internal_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table notification_outbox (
  id bigserial primary key,
  partner_id bigint references partners(id),
  template text not null,
  channel text not null check (channel in ('app', 'email')),
  recipient text not null,
  subject text,
  payload jsonb not null default '{}',
  send_status text not null default 'queued' check (send_status in ('queued', 'sent', 'failed')),
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

create table audit_logs (
  id bigserial primary key,
  actor_type text not null check (actor_type in ('partner', 'admin', 'system')),
  actor_id bigint,
  action text not null,
  target_type text not null,
  target_id text not null,
  metadata jsonb not null default '{}',
  ip_address inet,
  created_at timestamptz not null default now()
);

create index idx_memos_partner_status on memos(partner_id, status);
create index idx_memo_comments_memo_created on memo_comments(memo_id, created_at);
create index idx_review_files_linked on review_files(linked_type, linked_id);
create index idx_zeb_cases_partner_created on zeb_cases(partner_id, created_at desc);
create index idx_notification_outbox_status on notification_outbox(send_status, created_at);
create index idx_audit_logs_target on audit_logs(target_type, target_id);
