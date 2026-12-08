import type { Marca } from "./lib/types";

/** Nome do sistema, usado onde não há marca de uma nutri (login, menu). */
export const SISTEMA = "Nutri Atendimento";

/** Ícone do sistema; segue a cor da nutri (variáveis do tema). */
export const Icone = ({ className = "h-9 w-9" }: { className?: string }) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    <rect width="64" height="64" rx="16" fill="rgb(var(--brand))" />
    <g fill="none" stroke="#fff" strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
      <path d="M32 20c-4-5-15-4-16 7-1 10 7 22 16 22s17-12 16-22c-1-11-12-12-16-7z" />
      <path d="M32 20c0-4 2-7 6-9" />
    </g>
    <path d="M34 15c4-4 9-3 10-2-1 3-5 6-10 2z" fill="#fff" />
  </svg>
);

/** Cabeçalho com a marca da nutri: plano impresso, link do paciente e prévia no perfil. */
export function CabecalhoMarca({ marca, children, grande = false }: { marca: Marca; children?: React.ReactNode; grande?: boolean }) {
  const linha2 = [marca.titulo, marca.crn].filter(Boolean).join(" · ");
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-xl px-5 py-3 text-white [print-color-adjust:exact] [-webkit-print-color-adjust:exact]" style={{ background: marca.cor }}>
      {marca.logo_url
        ? <img src={marca.logo_url} alt={marca.nome || "Logo"} className={grande ? "mx-auto h-28" : "h-24 max-w-[220px] object-contain"} />
        : <div className={grande ? "mx-auto text-center" : ""}><div className="text-xl font-semibold">{marca.nome || "Seu nome"}</div><div className="text-xs uppercase tracking-[0.2em] text-white/80">{marca.titulo}</div></div>}
      {children}
      {!grande && (
        <div className="ml-auto text-right text-sm text-white/90">
          {marca.nome && <p className="font-semibold">{marca.nome}</p>}
          {linha2 && <p>{linha2}</p>}
          {marca.contato && <p>{marca.contato}</p>}
        </div>
      )}
    </div>
  );
}
