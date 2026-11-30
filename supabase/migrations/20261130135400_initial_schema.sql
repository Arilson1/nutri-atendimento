-- Esquema inicial. Todas as tabelas pertencem a um usuário (user_id) e só
-- o dono lê e escreve (RLS).
create table public.patients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome text not null,
  nascimento date,
  sexo text check (sexo in ('Feminino','Masculino')),
  telefone text,
  email text,
  profissao text,
  anamnese jsonb not null default '{}'::jsonb,
  fator_atividade numeric not null default 1.375,
  ajuste_kcal numeric not null default 0,
  proteina_gkg numeric not null default 1.6,
  created_at timestamptz not null default now()
);

create table public.assessments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  data date not null default current_date,
  peso numeric,
  altura numeric,
  cintura numeric,
  quadril numeric,
  gordura_pct numeric,
  obs text,
  created_at timestamptz not null default now()
);

create table public.lab_collections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  data date not null default current_date,
  resultados jsonb not null default '[]'::jsonb,
  obs text,
  created_at timestamptz not null default now()
);

create table public.recalls (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  data date not null default current_date,
  dia_tipico boolean not null default true,
  itens jsonb not null default '[]'::jsonb,
  liquidos text,
  obs text,
  created_at timestamptz not null default now()
);

create table public.foods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome text not null,
  carb numeric not null default 0,
  prot numeric not null default 0,
  gord numeric not null default 0,
  fonte text,
  created_at timestamptz not null default now()
);

create table public.meal_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  nome text not null default 'Plano alimentar',
  data date not null default current_date,
  refeicoes jsonb not null default '[]'::jsonb,
  orientacoes text,
  created_at timestamptz not null default now()
);

create index on public.patients (user_id);
create index on public.assessments (patient_id);
create index on public.assessments (user_id);
create index on public.lab_collections (patient_id);
create index on public.lab_collections (user_id);
create index on public.recalls (patient_id);
create index on public.recalls (user_id);
create index on public.foods (user_id);
create index on public.meal_plans (patient_id);
create index on public.meal_plans (user_id);

do $$
declare t text;
begin
  foreach t in array array['patients','assessments','lab_collections','recalls','foods','meal_plans'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "dono le" on public.%I for select to authenticated using (user_id = (select auth.uid()))', t);
    execute format('create policy "dono insere" on public.%I for insert to authenticated with check (user_id = (select auth.uid()))', t);
    execute format('create policy "dono altera" on public.%I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('create policy "dono apaga" on public.%I for delete to authenticated using (user_id = (select auth.uid()))', t);
    execute format('revoke all on public.%I from anon', t);
  end loop;
end $$;
