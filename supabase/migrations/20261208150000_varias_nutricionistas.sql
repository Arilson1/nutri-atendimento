-- Perfil de cada nutricionista: marca que sai no plano impresso e no link
-- do paciente, e se a conta foi aprovada para usar o sistema.
create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  nome text not null default '',
  titulo text not null default 'Nutricionista',
  crn text not null default '',
  contato text not null default '',
  logo_url text,
  cor text not null default '#5C4A45' check (cor ~ '^#[0-9A-Fa-f]{6}$'),
  aprovado boolean not null default false,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create or replace function public.eh_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select is_admin from public.profiles where user_id = auth.uid()), false);
$$;

create or replace function public.aprovado()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select aprovado from public.profiles where user_id = auth.uid()), false);
$$;

alter table public.profiles enable row level security;
create policy "le o proprio ou admin le todos" on public.profiles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.eh_admin()));
create policy "altera o proprio" on public.profiles for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.profiles from anon;
-- A nutri edita a própria marca, mas não consegue se aprovar nem virar admin.
revoke insert, update, delete on public.profiles from authenticated;
grant update (nome, titulo, crn, contato, logo_url, cor) on public.profiles to authenticated;

-- Toda conta nova ganha um perfil, aguardando aprovação.
create or replace function public.novo_perfil()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (user_id, email) values (new.id, coalesce(new.email, ''));
  return new;
end;
$$;
create trigger ao_criar_usuario after insert on auth.users
  for each row execute function public.novo_perfil();
revoke all on function public.novo_perfil() from public, anon, authenticated;

-- Contas que já existiam (aplicado uma vez em produção):
--   todas aprovadas; admin@teste.com como administrador; perfil da Suzane
--   preenchido com nome, CRN, contato e logo /marcas/suzane-carvalho.png.

-- Só o admin aprova ou bloqueia contas.
create or replace function public.admin_aprovar(p_user uuid, p_aprovado boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.eh_admin() then raise exception 'apenas administradores'; end if;
  if p_user = auth.uid() and not p_aprovado then raise exception 'você não pode bloquear a própria conta'; end if;
  update public.profiles set aprovado = p_aprovado where user_id = p_user;
end;
$$;
revoke all on function public.admin_aprovar(uuid, boolean) from public, anon;
grant execute on function public.admin_aprovar(uuid, boolean) to authenticated;
revoke all on function public.eh_admin() from public, anon;
revoke all on function public.aprovado() from public, anon;
grant execute on function public.eh_admin() to authenticated;
grant execute on function public.aprovado() to authenticated;

-- Conta não aprovada não lê nem grava nada, mesmo chamando a API direto.
do $$
declare t text;
begin
  foreach t in array array['patients','assessments','lab_collections','recalls','foods','meal_plans','forms','form_requests'] loop
    execute format('create policy "somente aprovadas" on public.%I as restrictive for all to authenticated using ((select public.aprovado())) with check ((select public.aprovado()))', t);
  end loop;
end $$;

-- O link do paciente passa a trazer a marca de quem enviou.
create or replace function public.questionario_abrir(p_token text)
returns json language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'titulo', r.titulo,
    'descricao', r.descricao,
    'perguntas', r.perguntas,
    'paciente', split_part(p.nome, ' ', 1),
    'respondido', r.respondido_em is not null,
    'marca', json_build_object('nome', pr.nome, 'titulo', pr.titulo, 'crn', pr.crn, 'logo_url', pr.logo_url, 'cor', pr.cor)
  )
  from public.form_requests r
  join public.patients p on p.id = r.patient_id
  left join public.profiles pr on pr.user_id = r.user_id
  where r.token = p_token and length(p_token) = 48;
$$;

-- Logos: leitura pública (aparecem no link do paciente), cada nutri só
-- grava na própria pasta.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('logos', 'logos', true, 2097152, array['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'])
on conflict (id) do nothing;
create policy "logo: nutri ve a propria" on storage.objects for select to authenticated
  using (bucket_id = 'logos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "logo: nutri envia na propria pasta" on storage.objects for insert to authenticated
  with check (bucket_id = 'logos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "logo: nutri troca a propria" on storage.objects for update to authenticated
  using (bucket_id = 'logos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "logo: nutri apaga a propria" on storage.objects for delete to authenticated
  using (bucket_id = 'logos' and (storage.foldername(name))[1] = (select auth.uid())::text);
