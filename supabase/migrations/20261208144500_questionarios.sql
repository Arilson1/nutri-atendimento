-- Modelos de formulário criados pela nutricionista.
create table public.forms (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  titulo text not null default '',
  descricao text,
  perguntas jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- Cada envio para um paciente: guarda uma cópia das perguntas (editar o
-- modelo depois não muda o que o paciente já recebeu) e as respostas.
create table public.form_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  form_id uuid references public.forms(id) on delete set null,
  token text not null unique default encode(extensions.gen_random_bytes(24), 'hex'),
  titulo text not null,
  descricao text,
  perguntas jsonb not null,
  respostas jsonb,
  respondido_em timestamptz,
  created_at timestamptz not null default now()
);

create index on public.forms (user_id);
create index on public.form_requests (user_id);
create index on public.form_requests (patient_id);
create index on public.form_requests (form_id);

do $$
declare t text;
begin
  foreach t in array array['forms','form_requests'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "dono le" on public.%I for select to authenticated using (user_id = (select auth.uid()))', t);
    execute format('create policy "dono insere" on public.%I for insert to authenticated with check (user_id = (select auth.uid()))', t);
    execute format('create policy "dono altera" on public.%I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('create policy "dono apaga" on public.%I for delete to authenticated using (user_id = (select auth.uid()))', t);
    execute format('revoke all on public.%I from anon', t);
  end loop;
end $$;

-- O paciente (sem login) só alcança o formulário pelo token do link
-- (48 caracteres hexadecimais aleatórios), através destas duas funções.
-- São SECURITY DEFINER de propósito: o aviso do linter do Supabase sobre
-- isso é esperado. Elas devolvem só título, perguntas e o primeiro nome.
create or replace function public.questionario_abrir(p_token text)
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select json_build_object(
    'titulo', r.titulo,
    'descricao', r.descricao,
    'perguntas', r.perguntas,
    'paciente', split_part(p.nome, ' ', 1),
    'respondido', r.respondido_em is not null
  )
  from public.form_requests r
  join public.patients p on p.id = r.patient_id
  where r.token = p_token and length(p_token) = 48;
$$;

create or replace function public.questionario_responder(p_token text, p_respostas jsonb)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if jsonb_typeof(p_respostas) <> 'object' or length(p_respostas::text) > 100000 then
    raise exception 'respostas inválidas';
  end if;
  update public.form_requests
     set respostas = p_respostas, respondido_em = now()
   where token = p_token and length(p_token) = 48 and respondido_em is null;
  return found;
end;
$$;

revoke all on function public.questionario_abrir(text) from public;
revoke all on function public.questionario_responder(text, jsonb) from public;
grant execute on function public.questionario_abrir(text) to anon, authenticated;
grant execute on function public.questionario_responder(text, jsonb) to anon, authenticated;
