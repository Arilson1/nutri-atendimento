import QRCode from "qrcode";
import { useEffect, useRef, useState, type FormEvent } from "react";
import CartaoView from "../CartaoView";
import { enderecoValido, gravarNFC, linkCartao, sugerirEndereco, temNFC } from "../lib/cartao";
import { useProfile } from "../lib/profile";
import { supabase } from "../lib/supabase";
import { paleta } from "../lib/tema";
import type { Cartao as TCartao } from "../lib/types";
import { Field } from "../ui";

const pareceTelefone = (t: string) => t.replace(/\D/g, "").length >= 10 && !/[a-z@]/i.test(t);

export default function Cartao() {
  const { profile } = useProfile();
  const [salvo, setSalvo] = useState<TCartao | null | undefined>(undefined);
  const [c, setC] = useState<TCartao | null>(null);

  useEffect(() => {
    void supabase.from("cartoes").select("*").eq("user_id", profile.user_id).maybeSingle().then(({ data }) => {
      const atual = (data as TCartao | null) ?? null;
      setSalvo(atual);
      setC(atual ?? {
        user_id: profile.user_id, endereco: sugerirEndereco(profile.nome), publicado: true,
        nome: profile.nome, titulo: profile.titulo, crn: profile.crn, foto_url: profile.logo_url, bio: "",
        whatsapp: pareceTelefone(profile.contato) ? profile.contato : "", telefone: "",
        email: profile.contato.includes("@") && !profile.contato.startsWith("@") ? profile.contato : profile.email,
        instagram: profile.contato.startsWith("@") ? profile.contato : "", site: "", endereco_consultorio: "", link_agendamento: "",
      });
    });
  }, [profile.user_id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (salvo === undefined || !c) return <p className="text-sm text-slate-500">Carregando…</p>;
  return <Editor key={salvo ? "salvo" : "novo"} inicial={c} salvoInicial={salvo} />;
}

function Editor({ inicial, salvoInicial }: { inicial: TCartao; salvoInicial: TCartao | null }) {
  const { profile } = useProfile();
  const [c, setC] = useState(inicial);
  const [salvo, setSalvo] = useState(salvoInicial);
  const [msg, setMsg] = useState<{ erro: boolean; texto: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [enviandoFoto, setEnviandoFoto] = useState(false);
  const arquivo = useRef<HTMLInputElement>(null);
  const set = (p: Partial<TCartao>) => { setC((x) => ({ ...x, ...p })); setMsg(null); };
  const mudou = !salvo || JSON.stringify({ ...salvo, atualizado_em: undefined }) !== JSON.stringify({ ...c, atualizado_em: undefined });
  const link = linkCartao(salvo?.endereco ?? c.endereco);

  async function salvar(e: FormEvent) {
    e.preventDefault();
    if (!enderecoValido(c.endereco)) { setMsg({ erro: true, texto: "O endereço precisa ter de 3 a 40 letras minúsculas, números ou hífens (sem acento nem espaço)." }); return; }
    if (!c.nome.trim()) { setMsg({ erro: true, texto: "Preencha o nome." }); return; }
    setBusy(true);
    const { data: livre } = await supabase.rpc("cartao_endereco_livre", { p_endereco: c.endereco });
    if (livre === false) { setBusy(false); setMsg({ erro: true, texto: "Esse endereço já está em uso por outra pessoa. Escolha outro." }); return; }
    const dados = { ...c, atualizado_em: new Date().toISOString() };
    const { data, error } = await supabase.from("cartoes").upsert(dados, { onConflict: "user_id" }).select("*").single();
    setBusy(false);
    if (error) setMsg({ erro: true, texto: error.code === "23505" ? "Esse endereço já está em uso por outra pessoa. Escolha outro." : "Não foi possível salvar. Tente de novo." });
    else {
      const novo = data as TCartao;
      if (salvo && salvo.endereco !== novo.endereco) setMsg({ erro: false, texto: "Cartão salvo. Como o endereço mudou, grave a tag NFC e gere o QR code de novo." });
      else setMsg({ erro: false, texto: salvo ? "Cartão salvo. Quem abrir o link já vê as mudanças." : "Cartão criado! Agora é só gravar o link na tag NFC." });
      setSalvo(novo); setC(novo);
    }
  }

  async function enviarFoto(f: File) {
    if (f.size > 2 * 1024 * 1024) { setMsg({ erro: true, texto: "A foto precisa ter até 2 MB." }); return; }
    if (!/^image\/(png|jpeg|webp)$/.test(f.type)) { setMsg({ erro: true, texto: "Use uma foto PNG, JPG ou WEBP." }); return; }
    setEnviandoFoto(true);
    const caminho = `${profile.user_id}/cartao-${Date.now()}.${f.type.split("/")[1].replace("jpeg", "jpg")}`;
    const { error } = await supabase.storage.from("logos").upload(caminho, f, { contentType: f.type });
    setEnviandoFoto(false);
    if (error) { setMsg({ erro: true, texto: "Não foi possível enviar a foto. Tente de novo." }); return; }
    set({ foto_url: supabase.storage.from("logos").getPublicUrl(caminho).data.publicUrl });
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="titulo">Cartão de visita</h1>
        <p className="sub">Um cartão digital com seus contatos. O link dele pode ir numa tag NFC, num QR code ou na bio do Instagram.</p>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <form onSubmit={salvar} className="space-y-4">
          <section className="card space-y-3">
            <h2 className="h2">Endereço do cartão</h2>
            <div>
              <label htmlFor="cartao-endereco" className="lbl">Endereço</label>
              <div className="flex items-center overflow-hidden rounded-lg border border-slate-200 bg-white focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/10">
                <span aria-hidden className="hidden whitespace-nowrap bg-slate-50 px-3 py-2 text-sm text-slate-500 sm:block">{window.location.host}/#/c/</span>
                <input id="cartao-endereco" className="w-full min-w-0 px-3 py-2 text-sm outline-none" value={c.endereco} onChange={(e) => set({ endereco: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 40) })} />
              </div>
            </div>
            <p className="text-xs text-slate-500">Use algo curto, como o seu nome. Se mudar depois, a tag NFC e o QR code antigos param de funcionar.</p>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-brand" checked={c.publicado} onChange={(e) => set({ publicado: e.target.checked })} /> Cartão visível para quem abrir o link</label>
          </section>

          <section className="card space-y-3">
            <h2 className="h2">Apresentação</h2>
            <div className="flex flex-wrap items-center gap-3">
              {c.foto_url ? (c.foto_url === profile.logo_url
                ? <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand p-2"><img src={c.foto_url} alt="" className="max-h-full max-w-full object-contain" /></span>
                : <img src={c.foto_url} alt="" className="h-16 w-16 rounded-full border border-slate-200 object-cover" />) : <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-light text-xl font-semibold text-brand">{(c.nome || "?").charAt(0).toUpperCase()}</span>}
              <input ref={arquivo} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void enviarFoto(f); e.target.value = ""; }} />
              <button type="button" className="btn-ghost" disabled={enviandoFoto} onClick={() => arquivo.current?.click()}>{enviandoFoto ? "Enviando…" : "Enviar foto"}</button>
              {profile.logo_url && c.foto_url !== profile.logo_url && <button type="button" className="btn-ghost" onClick={() => set({ foto_url: profile.logo_url })}>Usar a logo</button>}
              {c.foto_url && <button type="button" className="btn-danger" onClick={() => set({ foto_url: null })}>Remover</button>}
            </div>
            <p className="text-xs text-slate-500">Uma foto sua (de rosto) fica em círculo. Se usar a logo, ela aparece no topo do cartão.</p>
            <Field label="Nome"><input className="inp" value={c.nome} onChange={(e) => set({ nome: e.target.value })} /></Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Título / especialidade"><input className="inp" placeholder="Nutricionista clínica" value={c.titulo} onChange={(e) => set({ titulo: e.target.value })} /></Field>
              <Field label="CRN"><input className="inp" value={c.crn} onChange={(e) => set({ crn: e.target.value })} /></Field>
            </div>
            <Field label="Sobre você (opcional)"><textarea className="inp min-h-[80px]" maxLength={300} placeholder="Ex.: Emagrecimento, saúde da mulher e nutrição esportiva. Atendimento presencial e online." value={c.bio} onChange={(e) => set({ bio: e.target.value })} /></Field>
          </section>

          <section className="card space-y-3">
            <h2 className="h2">Contatos</h2>
            <p className="-mt-2 text-xs text-slate-500">Só aparece no cartão o que estiver preenchido.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="WhatsApp"><input className="inp" inputMode="tel" placeholder="(21) 99999-9999" value={c.whatsapp} onChange={(e) => set({ whatsapp: e.target.value })} /></Field>
              <Field label="Telefone (se for outro)"><input className="inp" inputMode="tel" value={c.telefone} onChange={(e) => set({ telefone: e.target.value })} /></Field>
              <Field label="E-mail"><input className="inp" type="email" value={c.email} onChange={(e) => set({ email: e.target.value })} /></Field>
              <Field label="Instagram"><input className="inp" placeholder="@seuperfil" value={c.instagram} onChange={(e) => set({ instagram: e.target.value })} /></Field>
              <Field label="Site"><input className="inp" placeholder="www.seusite.com.br" value={c.site} onChange={(e) => set({ site: e.target.value })} /></Field>
              <Field label="Link para agendar (opcional)"><input className="inp" placeholder="Link do Google Agenda, Calendly…" value={c.link_agendamento} onChange={(e) => set({ link_agendamento: e.target.value })} /></Field>
            </div>
            <Field label="Endereço do consultório"><input className="inp" placeholder="Rua, número, bairro, cidade" value={c.endereco_consultorio} onChange={(e) => set({ endereco_consultorio: e.target.value })} /></Field>
          </section>

          <div className="sticky bottom-3 z-10 flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur">
            <button className="btn" disabled={busy || !mudou}>{busy ? "Salvando…" : salvo ? "Salvar alterações" : "Criar cartão"}</button>
            {msg ? <p className={`text-sm ${msg.erro ? "text-red-700" : "text-emerald-700"}`} role="alert">{msg.texto}</p>
              : <p className="text-sm text-slate-500">{mudou ? "Há alterações não salvas." : "Tudo salvo."}</p>}
          </div>
        </form>

        <aside className="space-y-4 lg:sticky lg:top-20">
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-500">Prévia</p>
            <div className="rounded-[34px] bg-slate-100 p-3 ring-1 ring-slate-200"><CartaoView c={c} logo={profile.logo_url} link={link} /></div>
          </div>
          {salvo && <Compartilhar link={link} endereco={salvo.endereco} publicado={salvo.publicado} />}
        </aside>
      </div>
    </div>
  );
}

function Compartilhar({ link, endereco, publicado }: { link: string; endereco: string; publicado: boolean }) {
  const { profile } = useProfile();
  const [qr, setQr] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [nfc, setNfc] = useState<{ estado: "parado" | "esperando" | "ok" | "erro"; texto?: string }>({ estado: "parado" });
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    const hex = "#" + paleta(profile.cor).brand.map((v) => v.toString(16).padStart(2, "0")).join("");
    void QRCode.toDataURL(link, { width: 600, margin: 2, errorCorrectionLevel: "M", color: { dark: hex, light: "#ffffff" } }).then(setQr);
  }, [link, profile.cor]);
  useEffect(() => () => abort.current?.abort(), []);

  async function gravar() {
    abort.current?.abort();
    const ac = new AbortController();
    abort.current = ac;
    setNfc({ estado: "esperando" });
    try {
      await gravarNFC(link, ac.signal);
      setNfc({ estado: "ok" });
    } catch (e) {
      if (ac.signal.aborted) { setNfc({ estado: "parado" }); return; }
      const nome = (e as { name?: string }).name;
      setNfc({ estado: "erro", texto: nome === "NotAllowedError" ? "O navegador não deu permissão para usar o NFC. Libere o NFC para este site e tente de novo." : nome === "NotSupportedError" ? "Esta tag não aceita gravação (ou está bloqueada). Tente outra tag." : "Não foi possível gravar. Encoste a tag de novo, parada, no meio da parte de trás do celular." });
    }
  }

  return (
    <section className="card space-y-4">
      <h2 className="h2 mb-0">Compartilhar</h2>
      {!publicado && <p className="rounded-lg bg-amber-50 p-2.5 text-sm text-amber-800">O cartão está oculto: quem abrir o link verá "Cartão não encontrado".</p>}
      <div>
        <span className="lbl">Link do cartão</span>
        <div className="flex gap-2">
          <input className="inp text-xs" readOnly value={link} onFocus={(e) => e.target.select()} aria-label="Link do cartão" />
          <button type="button" className="btn-ghost shrink-0" onClick={async () => { try { await navigator.clipboard.writeText(link); setCopiado(true); setTimeout(() => setCopiado(false), 2000); } catch { /* sem permissão */ } }}>{copiado ? "Copiado!" : "Copiar"}</button>
        </div>
        <a className="mt-1.5 inline-block text-sm font-medium text-brand hover:underline" href={link} target="_blank" rel="noreferrer">Abrir o cartão ↗</a>
      </div>

      <div className="rounded-xl border border-slate-200 p-4">
        <p className="text-sm font-semibold text-slate-900">Tag NFC</p>
        <p className="mt-0.5 text-xs text-slate-500">Quem encostar o celular na tag abre o cartão. Como a tag guarda só o link, o que você mudar aqui aparece na hora, sem regravar.</p>
        {temNFC() ? (
          <div className="mt-3 space-y-2">
            {nfc.estado === "esperando" ? (
              <div className="flex items-center gap-3 rounded-lg bg-brand-soft p-3 text-sm text-brand">
                <span className="relative flex h-3 w-3"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand opacity-60" /><span className="relative inline-flex h-3 w-3 rounded-full bg-brand" /></span>
                Encoste a tag na parte de trás do celular…
                <button type="button" className="ml-auto text-xs font-medium underline" onClick={() => abort.current?.abort()}>Cancelar</button>
              </div>
            ) : <button type="button" className="btn w-full" onClick={() => void gravar()}>Gravar na tag NFC</button>}
            {nfc.estado === "ok" && <p className="text-sm text-emerald-700" role="status">Tag gravada! Teste encostando outro celular nela.</p>}
            {nfc.estado === "erro" && <p className="text-sm text-red-700" role="alert">{nfc.texto}</p>}
          </div>
        ) : (
          <>
          <p className="mt-3 rounded-lg bg-brand-soft p-2.5 text-xs text-slate-600">Gravar direto daqui só funciona no <strong>Chrome do Android</strong>: abra esta tela no Android e aparece o botão "Gravar na tag NFC". Em outro aparelho:</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-slate-700">
            <li>Instale o app gratuito <strong>NFC Tools</strong> (Android ou iPhone).</li>
            <li>Toque em <strong>Gravar → Adicionar um registro → URL/URI</strong> e cole o link do cartão.</li>
            <li>Toque em <strong>Gravar</strong> e encoste a tag no celular.</li>
          </ol>
          </>
        )}
        <p className="mt-3 text-xs text-slate-500">Funciona com tags NTAG213, NTAG215 ou NTAG216 (cartão, chaveiro ou adesivo). No iPhone, a tag abre sozinha com a tela desbloqueada; no Android, com o NFC ligado.</p>
      </div>

      {qr && (
        <div className="flex items-center gap-4 rounded-xl border border-slate-200 p-4">
          <img src={qr} alt="QR code do cartão" className="h-28 w-28 shrink-0 rounded-lg" />
          <div className="space-y-2">
            <p className="text-sm font-semibold text-slate-900">QR code</p>
            <p className="text-xs text-slate-500">Para imprimir no consultório, no cartão de papel ou na embalagem.</p>
            <a className="btn-ghost" href={qr} download={`cartao-${endereco}-qrcode.png`}>Baixar QR code</a>
          </div>
        </div>
      )}
    </section>
  );
}
