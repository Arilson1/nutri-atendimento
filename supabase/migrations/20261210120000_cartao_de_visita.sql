-- Cartão de visita virtual: um por nutricionista, com endereço público
-- (#/c/<endereco>) que pode ser gravado numa tag NFC ou num QR code.
create table public.cartoes (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  endereco text not null unique check (endereco ~ '^[a-z0-9](-?[a-z0-9])*$' and length(endereco) between 3 and 40),
  publicado boolean not null default true,
  nome text not null default '',
  titulo text not null default '',
  crn text not null default '',
  foto_url text,
  bio text not null default '',
  whatsapp text not null default '',
  telefone text not null default '',
  email text not null default '',
  instagram text not null default '',
  site text not null default '',
  endereco_consultorio text not null default '',
  link_agendamento text not null default '',
  atualizado_em timestamptz not null default now()
);

alter table public.cartoes enable row level security;
create policy "nutri edita o proprio cartao" on public.cartoes for all to authenticated
  using (user_id = (select auth.uid()) and (select public.aprovado()))
  with check (user_id = (select auth.uid()) and (select public.aprovado()));
revoke all on public.cartoes from anon;

-- Leitura pública: só cartões publicados de nutris liberadas, só os campos do cartão.
create or replace function public.cartao_publico(p_endereco text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'nome', c.nome, 'titulo', c.titulo, 'crn', c.crn, 'foto_url', c.foto_url, 'bio', c.bio,
    'whatsapp', c.whatsapp, 'telefone', c.telefone, 'email', c.email, 'instagram', c.instagram,
    'site', c.site, 'endereco_consultorio', c.endereco_consultorio, 'link_agendamento', c.link_agendamento,
    'cor', p.cor, 'logo_url', p.logo_url)
  from public.cartoes c join public.profiles p on p.user_id = c.user_id
  where c.endereco = lower(p_endereco) and c.publicado and p.aprovado and p.papel = 'nutri';
$$;
revoke all on function public.cartao_publico(text) from public;
grant execute on function public.cartao_publico(text) to anon, authenticated;

-- Para a nutri saber se o endereço que quer usar está livre.
create or replace function public.cartao_endereco_livre(p_endereco text)
returns boolean language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from public.cartoes where endereco = lower(p_endereco) and user_id <> auth.uid());
$$;
revoke all on function public.cartao_endereco_livre(text) from public, anon;
grant execute on function public.cartao_endereco_livre(text) to authenticated;
