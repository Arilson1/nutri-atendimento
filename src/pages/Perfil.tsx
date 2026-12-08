import { useRef, useState } from "react";
import { CabecalhoMarca } from "../Brand";
import { confirmar } from "../dialog";
import { useProfile } from "../lib/profile";
import { supabase } from "../lib/supabase";
import type { Profile } from "../lib/types";
import { Field, Saved } from "../ui";

const CORES = ["#5C4A45", "#17594A", "#1E3A5F", "#6B2D5C", "#8A3B2E", "#2F2F2F"];

export default function Perfil() {
  const { profile, setProfile } = useProfile();
  const [status, setStatus] = useState<"salvo" | "salvando" | "erro">("salvo");
  const [erroLogo, setErroLogo] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const arquivo = useRef<HTMLInputElement>(null);

  async function gravar(patch: Partial<Profile>) {
    const { error } = await supabase.from("profiles").update(patch).eq("user_id", profile.user_id);
    setStatus(error ? "erro" : "salvo");
  }

  const latest = useRef(profile);
  function set(patch: Partial<Profile>) {
    const next = { ...latest.current, ...patch };
    latest.current = next;
    setProfile(next);
    setStatus("salvando");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const { nome, titulo, crn, contato, logo_url, cor } = latest.current;
      void gravar({ nome, titulo, crn, contato, logo_url, cor });
    }, 600);
  }

  async function enviarLogo(f: File) {
    setErroLogo(null);
    if (f.size > 2 * 1024 * 1024) { setErroLogo("A imagem precisa ter até 2 MB."); return; }
    if (!/^image\/(png|jpeg|webp|svg\+xml)$/.test(f.type)) { setErroLogo("Use uma imagem PNG, JPG, WEBP ou SVG."); return; }
    setEnviando(true);
    const ext = f.name.split(".").pop()?.toLowerCase() || "png";
    const caminho = `${profile.user_id}/logo-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("logos").upload(caminho, f, { contentType: f.type });
    setEnviando(false);
    if (error) { setErroLogo("Não foi possível enviar a imagem. Tente de novo."); return; }
    const { data } = supabase.storage.from("logos").getPublicUrl(caminho);
    set({ logo_url: data.publicUrl });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="titulo">Meu perfil</h1>
          {profile.papel === "nutri" && <p className="text-sm text-slate-500">Estes dados e a sua logo saem no plano alimentar impresso e no link dos questionários.</p>}
        </div>
        <Saved status={status} />
      </div>

      {profile.papel === "recepcao" ? (
        <section className="card max-w-xl space-y-3">
          <h2 className="h2">Seus dados</h2>
          <Field label="Nome"><input className="inp" value={profile.nome} onChange={(e) => set({ nome: e.target.value })} /></Field>
          <p className="text-xs text-slate-500">Conta de recepção: {profile.email}</p>
        </section>
      ) : (<>
      <section className="card">
        <h2 className="h2">Prévia do cabeçalho</h2>
        <CabecalhoMarca marca={profile}>
          <div><p className="text-xl font-bold">Plano alimentar</p><p className="text-sm text-white/90">Nome do paciente · 08/12/2026</p></div>
        </CabecalhoMarca>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card space-y-3">
          <h2 className="h2">Dados profissionais</h2>
          <Field label="Nome completo"><input className="inp" value={profile.nome} onChange={(e) => set({ nome: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Título"><input className="inp" value={profile.titulo} onChange={(e) => set({ titulo: e.target.value })} /></Field>
            <Field label="CRN"><input className="inp" placeholder="CRN-4 12345" value={profile.crn} onChange={(e) => set({ crn: e.target.value })} /></Field>
          </div>
          <Field label="Contato (telefone, e-mail ou Instagram)"><input className="inp" value={profile.contato} onChange={(e) => set({ contato: e.target.value })} /></Field>
          <p className="text-xs text-slate-500">Conta: {profile.email}</p>
        </section>

        <section className="card space-y-3">
          <h2 className="h2">Logo e cor</h2>
          <div className="flex flex-wrap items-center gap-2">
            <input ref={arquivo} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) void enviarLogo(f); e.target.value = ""; }} />
            <button className="btn" disabled={enviando} onClick={() => arquivo.current?.click()}>{enviando ? "Enviando…" : profile.logo_url ? "Trocar logo" : "Enviar logo"}</button>
            {profile.logo_url && <button className="btn-danger" onClick={async () => { if (await confirmar({ titulo: "Remover a logo?", texto: "No lugar dela aparece o seu nome.", confirmar: "Remover" })) set({ logo_url: null }); }}>Remover logo</button>}
          </div>
          {erroLogo && <p className="text-sm text-red-700" role="alert">{erroLogo}</p>}
          <p className="text-xs text-slate-500">PNG com fundo transparente fica melhor. Até 2 MB.</p>
          <Field label="Cor do sistema">
            <div className="flex flex-wrap items-center gap-2">
              {CORES.map((c) => (
                <button key={c} aria-label={`Cor ${c}`} aria-pressed={profile.cor.toLowerCase() === c.toLowerCase()} onClick={() => set({ cor: c })}
                  className={`h-8 w-8 rounded-full border-2 ${profile.cor.toLowerCase() === c.toLowerCase() ? "border-slate-900 ring-2 ring-offset-1" : "border-white shadow"}`} style={{ background: c }} />
              ))}
              <input type="color" aria-label="Outra cor" className="h-8 w-10 cursor-pointer rounded border border-slate-300" value={profile.cor} onChange={(e) => set({ cor: e.target.value })} />
            </div>
          </Field>
          <p className="text-xs text-slate-500">A cor vale para o sistema todo (menu, botões, agenda), para a sua recepção, para o plano impresso e para o link dos questionários. Escolha uma em que a sua logo apareça bem; confira na prévia acima.</p>
        </section>
      </div>
      </>)}

      <TrocarSenha />
    </div>
  );
}

function TrocarSenha() {
  const [nova, setNova] = useState("");
  const [repete, setRepete] = useState("");
  const [ver, setVer] = useState(false);
  const [msg, setMsg] = useState<{ erro: boolean; texto: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (nova.length < 8) { setMsg({ erro: true, texto: "A senha precisa ter pelo menos 8 caracteres." }); return; }
    if (nova !== repete) { setMsg({ erro: true, texto: "As duas senhas não são iguais." }); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: nova });
    setBusy(false);
    if (error) setMsg({ erro: true, texto: error.message.includes("different from the old") ? "A nova senha precisa ser diferente da atual." : error.message.includes("weak") || error.message.includes("pwned") ? "Essa senha é fraca ou já apareceu em vazamentos. Escolha outra." : "Não foi possível trocar a senha. Tente de novo." });
    else { setNova(""); setRepete(""); setMsg({ erro: false, texto: "Senha alterada." }); }
  }

  return (
    <form onSubmit={salvar} className="card max-w-xl space-y-3">
      <h2 className="h2">Trocar senha</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Nova senha"><input className="inp" type={ver ? "text" : "password"} autoComplete="new-password" value={nova} onChange={(e) => setNova(e.target.value)} /></Field>
        <Field label="Repita a nova senha"><input className="inp" type={ver ? "text" : "password"} autoComplete="new-password" value={repete} onChange={(e) => setRepete(e.target.value)} /></Field>
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={ver} onChange={(e) => setVer(e.target.checked)} /> Mostrar senhas</label>
      {msg && <p className={`text-sm ${msg.erro ? "text-red-700" : "text-emerald-700"}`} role="alert">{msg.texto}</p>}
      <button className="btn" disabled={busy || !nova}>{busy ? "Salvando…" : "Trocar senha"}</button>
    </form>
  );
}
