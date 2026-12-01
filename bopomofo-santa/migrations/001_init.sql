create table if not exists event (
  id integer primary key,
  title text not null default '第一屆露營注音交換禮物大會',
  tagline text not null default '選一樣想收到的禮物，拆成用途與名稱的注音暗號。抽到誰，就負責破解並準備。',
  deadline text not null default '報名截止前（主辦另行公告）',
  draw_date text not null default '抽籤日（主辦另行公告）',
  exchange_date text not null default '露營現場交換',
  budget text not null default 'NT$1,000～1,500',
  stage text not null default 'wish',
  locked boolean not null default false,
  signup_closed boolean not null default false,
  draw_id text,
  step integer not null default 0,
  revision integer not null default 1,
  host_secret text,
  constraint event_single_row check (id = 1),
  constraint event_stage_values check (stage in ('wish', 'draw', 'reveal'))
);

insert into event (id) values (1) on conflict (id) do nothing;

create table if not exists wish (
  id uuid primary key,
  name text not null unique,
  adjective text not null,
  gift text not null,
  clue text not null,
  created_at timestamptz not null default now()
);

create table if not exists assignment (
  draw_id text not null,
  number integer not null,
  giver_id uuid not null references wish (id) on delete cascade,
  receiver_id uuid not null references wish (id) on delete cascade,
  code text not null,
  primary key (draw_id, number)
);

create index if not exists assignment_code_idx on assignment (code);
