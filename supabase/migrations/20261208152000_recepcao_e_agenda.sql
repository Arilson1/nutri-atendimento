-- ===== Papéis: nutricionista ou recepção (que trabalha para uma nutri) =====
alter table public.profiles
  add column papel text not null default 'nutri' check (papel in ('nutri', 'recepcao')),
  add column nutri_id uuid references public.profiles(user_id) on delete cascade,
  add constraint recepcao_tem_nutri check ((papel = 'recepcao') = (nutri_id is not null));
create index on public.profiles (nutri_id);

-- Dados clínicos (pacientes, avaliações, exames, planos, questionários):
-- só a própria nutri aprovada. A recepção não tem acesso direto a nada disso.
create or replace function public.aprovado()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select aprovado and papel = 'nutri' from public.profiles where user_id = auth.uid()), false);
$$;

-- "De quem é a agenda/os pacientes que eu posso mexer?": a própria nutri,
-- ou a nutri para quem a recepcionista trabalha (se ambas estão liberadas).
create or replace function public.dono()
returns uuid language sql stable security definer set search_path = '' as $$
  select case
    when p.papel = 'nutri' and p.aprovado then p.user_id
    when p.papel = 'recepcao' and p.aprovado and n.aprovado and n.papel = 'nutri' then p.nutri_id
  end
  from public.profiles p left join public.profiles n on n.user_id = p.nutri_id
  where p.user_id = auth.uid();
$$;

create or replace function public.eh_recepcao()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select papel = 'recepcao' from public.profiles where user_id = auth.uid()), false)
     and public.dono() is not null;
$$;

revoke all on function public.dono() from public, anon;
revoke all on function public.eh_recepcao() from public, anon;
grant execute on function public.dono() to authenticated;
grant execute on function public.eh_recepcao() to authenticated;

create policy "nutri ve a equipe" on public.profiles for select to authenticated
  using (nutri_id = (select auth.uid()));

-- ===== Equipe: a nutri cria e remove a recepcionista =====
-- Cria o usuário direto em auth.users (já confirmado), do mesmo jeito que
-- o Supabase faz, para a recepcionista entrar sem precisar de e-mail.
create or replace function public.equipe_criar_recepcao(p_nome text, p_email text, p_senha text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_email text := lower(trim(p_email));
  v_id uuid := gen_random_uuid();
begin
  if not public.aprovado() then raise exception 'apenas nutricionistas aprovadas podem cadastrar a equipe'; end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'e-mail inválido'; end if;
  if length(coalesce(p_senha, '')) < 8 then raise exception 'a senha precisa ter pelo menos 8 caracteres'; end if;
  if exists (select 1 from auth.users where lower(email) = v_email) then raise exception 'este e-mail já tem uma conta no sistema'; end if;

  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
  values ('00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email,
    extensions.crypt(p_senha, extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), v_id, v_id::text,
    jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true), 'email', now(), now(), now());

  update public.profiles
     set papel = 'recepcao', nutri_id = auth.uid(), aprovado = true, nome = trim(coalesce(p_nome, '')), titulo = 'Recepção'
   where user_id = v_id;
  return v_id;
end;
$$;

create or replace function public.equipe_remover(p_user uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.profiles where user_id = p_user and papel = 'recepcao' and nutri_id = auth.uid()) then
    raise exception 'esta pessoa não faz parte da sua equipe';
  end if;
  delete from auth.users where id = p_user;
end;
$$;

revoke all on function public.equipe_criar_recepcao(text, text, text) from public, anon;
revoke all on function public.equipe_remover(uuid) from public, anon;
grant execute on function public.equipe_criar_recepcao(text, text, text) to authenticated;
grant execute on function public.equipe_remover(uuid) to authenticated;

-- ===== O que a recepção pode fazer (só por estas funções) =====
create or replace function public.recepcao_pacientes()
returns table (id uuid, nome text, nascimento date, sexo text, telefone text, email text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.id, p.nome, p.nascimento, p.sexo, p.telefone, p.email, p.created_at
  from public.patients p
  where public.eh_recepcao() and p.user_id = public.dono()
  order by p.nome;
$$;

create or replace function public.recepcao_salvar_paciente(p_id uuid, p_nome text, p_nascimento date, p_sexo text, p_telefone text, p_email text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not public.eh_recepcao() then raise exception 'acesso negado'; end if;
  if trim(coalesce(p_nome, '')) = '' then raise exception 'informe o nome do paciente'; end if;
  if p_sexo is not null and p_sexo not in ('Feminino', 'Masculino') then p_sexo := null; end if;
  if p_id is null then
    insert into public.patients (user_id, nome, nascimento, sexo, telefone, email)
    values (public.dono(), trim(p_nome), p_nascimento, p_sexo, p_telefone, p_email)
    returning id into v_id;
  else
    update public.patients
       set nome = trim(p_nome), nascimento = p_nascimento, sexo = p_sexo, telefone = p_telefone, email = p_email
     where id = p_id and user_id = public.dono()
    returning id into v_id;
    if v_id is null then raise exception 'paciente não encontrado'; end if;
  end if;
  return v_id;
end;
$$;

create or replace function public.recepcao_formularios()
returns table (id uuid, titulo text, perguntas int)
language sql stable security definer set search_path = '' as $$
  select f.id, f.titulo, jsonb_array_length(f.perguntas)
  from public.forms f
  where public.eh_recepcao() and f.user_id = public.dono()
  order by f.titulo;
$$;

-- Status dos envios, sem as respostas (dado clínico).
create or replace function public.recepcao_envios(p_patient uuid)
returns table (id uuid, titulo text, token text, created_at timestamptz, respondido_em timestamptz)
language sql stable security definer set search_path = '' as $$
  select r.id, r.titulo, r.token, r.created_at, r.respondido_em
  from public.form_requests r
  where public.eh_recepcao() and r.user_id = public.dono() and r.patient_id = p_patient
  order by r.created_at desc;
$$;

create or replace function public.recepcao_enviar(p_patient uuid, p_form uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare v_token text;
begin
  if not public.eh_recepcao() then raise exception 'acesso negado'; end if;
  if not exists (select 1 from public.patients where id = p_patient and user_id = public.dono()) then raise exception 'paciente não encontrado'; end if;
  insert into public.form_requests (user_id, patient_id, form_id, titulo, descricao, perguntas)
  select public.dono(), p_patient, f.id, f.titulo, f.descricao,
    coalesce((
      select jsonb_agg(jsonb_set(q, '{opcoes}', coalesce((
        select jsonb_agg(trim(o)) from jsonb_array_elements_text(coalesce(q->'opcoes', '[]'::jsonb)) o where trim(o) <> ''
      ), '[]'::jsonb)))
      from jsonb_array_elements(f.perguntas) q where trim(coalesce(q->>'texto', '')) <> ''
    ), '[]'::jsonb)
  from public.forms f where f.id = p_form and f.user_id = public.dono()
  returning token into v_token;
  if v_token is null then raise exception 'formulário não encontrado'; end if;
  return v_token;
end;
$$;

do $$
declare f text;
begin
  foreach f in array array['recepcao_pacientes()', 'recepcao_salvar_paciente(uuid, text, date, text, text, text)', 'recepcao_formularios()', 'recepcao_envios(uuid)', 'recepcao_enviar(uuid, uuid)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

-- ===== Agenda (nutri e recepção dela) =====
create or replace function public.paciente_do_dono(p_patient uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select p_patient is null or exists (select 1 from public.patients where id = p_patient and user_id = public.dono());
$$;
revoke all on function public.paciente_do_dono(uuid) from public, anon;
grant execute on function public.paciente_do_dono(uuid) to authenticated;

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default public.dono() references auth.users(id) on delete cascade,
  patient_id uuid references public.patients(id) on delete set null,
  paciente_nome text not null,
  telefone text,
  inicio timestamptz not null,
  duracao_min int not null default 60 check (duracao_min between 5 and 600),
  tipo text not null default 'Consulta',
  status text not null default 'agendado' check (status in ('agendado', 'confirmado', 'realizado', 'faltou', 'cancelado')),
  obs text,
  created_at timestamptz not null default now()
);
create index on public.appointments (user_id, inicio);
create index on public.appointments (patient_id);

alter table public.appointments enable row level security;
create policy "agenda da nutri e da recepcao dela" on public.appointments for all to authenticated
  using (user_id = (select public.dono()))
  with check (user_id = (select public.dono()) and public.paciente_do_dono(patient_id));
revoke all on public.appointments from anon;
