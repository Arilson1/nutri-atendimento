import { useState, type ReactNode } from "react";
import { arrobaInstagram, baixarVCard, linkInstagram, linkMapa, linkSite, telefoneInternacional } from "./lib/cartao";
import type { CartaoDados } from "./lib/types";

const I = ({ d, fill = false }: { d: string; fill?: boolean }) => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill={fill ? "currentColor" : "none"} stroke={fill ? "none" : "currentColor"} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const ICONES = {
  whatsapp: <I fill d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.6 0-3.1-.4-4.4-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z" />,
  telefone: <I d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z" />,
  agenda: <I d="M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm4 10 2 2 4-4" />,
  instagram: <I d="M17.5 6.5h.01M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Zm8 9.4A4 4 0 1 1 11.4 8 4 4 0 0 1 16 11.4Z" />,
  email: <I d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm18 2-10 7L2 6" />,
  site: <I d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM2 12h20M12 2a15 15 0 0 1 4 10 15 15 0 0 1-4 10 15 15 0 0 1-4-10 15 15 0 0 1 4-10Z" />,
  mapa: <I d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Zm-8 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />,
  salvar: <I d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm10-3v6m3-3h-6" />,
  compartilhar: <I d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13" />,
};

function Acao({ href, icone, titulo, detalhe }: { href: string; icone: ReactNode; titulo: string; detalhe?: string }) {
  return (
    <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer"
      className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left transition hover:border-brand/40 hover:bg-brand-soft active:scale-[0.99]">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-light text-brand">{icone}</span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-slate-900">{titulo}</span>
        {detalhe && <span className="block truncate text-xs text-slate-500">{detalhe}</span>}
      </span>
    </a>
  );
}

/** O cartão em si: usado na página pública e na prévia da tela de edição. */
export default function CartaoView({ c, logo, link }: { c: CartaoDados; logo: string | null; link: string }) {
  const [salvando, setSalvando] = useState(false);
  const wa = telefoneInternacional(c.whatsapp), tel = telefoneInternacional(c.telefone);
  const linha = [c.titulo, c.crn].filter(Boolean).join(" · ");
  const foto = c.foto_url && c.foto_url !== logo ? c.foto_url : null;

  async function compartilhar() {
    try { await navigator.share({ title: c.nome, text: [c.nome, c.titulo].filter(Boolean).join(" · "), url: link }); }
    catch { /* a pessoa fechou o menu de compartilhar */ }
  }

  return (
    <div className="overflow-hidden rounded-[28px] bg-white shadow-xl shadow-brand/10 ring-1 ring-slate-200/70">
      <div className="relative flex h-36 items-center justify-center bg-gradient-to-br from-brand to-brand-dark px-6 [print-color-adjust:exact]">
        {logo && !foto && <img src={logo} alt="" className="max-h-24 max-w-[70%] object-contain" />}
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-16 -left-8 h-40 w-40 rounded-full bg-white/5" />
      </div>
      <div className={`px-6 pb-6 text-center ${foto ? "-mt-14" : "pt-5"}`}>
        {foto && <img src={foto} alt={c.nome} className="relative mx-auto mb-3 h-28 w-28 rounded-full border-4 border-white object-cover shadow-md" />}
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">{c.nome || "Seu nome"}</h1>
        {linha && <p className="mt-0.5 text-sm font-medium text-brand">{linha}</p>}
        {c.bio && <p className="mx-auto mt-3 max-w-xs whitespace-pre-wrap text-sm leading-relaxed text-slate-600">{c.bio}</p>}

        <div className="mt-5 grid grid-cols-2 gap-2">
          <button type="button" className="btn col-span-2 py-3 text-[15px]" disabled={salvando}
            onClick={async () => { setSalvando(true); await baixarVCard(c, link); setSalvando(false); }}>
            {ICONES.salvar} {salvando ? "Preparando…" : "Salvar contato"}
          </button>
          {wa && <a className="btn-ghost py-2.5" href={`https://wa.me/${wa}?text=${encodeURIComponent("Olá! Vim pelo seu cartão de visita.")}`} target="_blank" rel="noreferrer">{ICONES.whatsapp} WhatsApp</a>}
          {(tel || wa) && <a className={`btn-ghost py-2.5 ${wa ? "" : "col-span-2"}`} href={`tel:+${tel || wa}`}>{ICONES.telefone} Ligar</a>}
        </div>

        <div className="mt-3 space-y-2">
          {c.link_agendamento && <Acao href={linkSite(c.link_agendamento)} icone={ICONES.agenda} titulo="Agendar consulta" />}
          {c.instagram && <Acao href={linkInstagram(c.instagram)} icone={ICONES.instagram} titulo="Instagram" detalhe={arrobaInstagram(c.instagram)} />}
          {c.email && <Acao href={`mailto:${c.email.trim()}`} icone={ICONES.email} titulo="E-mail" detalhe={c.email} />}
          {c.site && <Acao href={linkSite(c.site)} icone={ICONES.site} titulo="Site" detalhe={c.site.replace(/^https?:\/\//, "")} />}
          {c.endereco_consultorio && <Acao href={linkMapa(c.endereco_consultorio)} icone={ICONES.mapa} titulo="Consultório" detalhe={c.endereco_consultorio} />}
        </div>

        {typeof navigator !== "undefined" && "share" in navigator && (
          <button type="button" onClick={() => void compartilhar()} className="mx-auto mt-5 flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-brand">{ICONES.compartilhar} Compartilhar cartão</button>
        )}
      </div>
    </div>
  );
}
