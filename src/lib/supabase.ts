import { createClient } from "@supabase/supabase-js";

// A chave "publishable" é pública por definição: quem protege os dados é o
// login + as regras de acesso por usuário (RLS) do banco.
const url = import.meta.env.VITE_SUPABASE_URL ?? "https://lcnnfoowaigkovbrbjim.supabase.co";
const key = import.meta.env.VITE_SUPABASE_KEY ?? "sb_publishable_ujdzuSVN-LrCERed5RcwXQ_G9KR27eE";

export const supabase = createClient(url, key);
