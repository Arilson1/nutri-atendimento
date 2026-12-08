import type { Marca } from "./lib/types";

/** Nome do sistema, usado onde não há marca de uma nutri (login, menu). */
export const SISTEMA = "Nutri Atendimento";

export const Icone = ({ className = "h-9 w-9" }: { className?: string }) => <img src="/icone.svg" alt="" className={className} />;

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
