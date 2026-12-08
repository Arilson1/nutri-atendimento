-- Cor do sistema para quem está logado: a da própria nutri, ou a da nutri
-- para quem a recepcionista trabalha (a recepção não lê o perfil da nutri).
create or replace function public.cor_da_marca()
returns text language sql stable security definer set search_path = '' as $$
  select cor from public.profiles where user_id = public.dono();
$$;
revoke all on function public.cor_da_marca() from public, anon;
grant execute on function public.cor_da_marca() to authenticated;
