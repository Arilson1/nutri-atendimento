import { confirmar } from "./dialog";
import { useEffect, useState, type ReactNode } from "react";
import type { SaveStatus } from "./lib/hooks";

const parse = (s: string): number | null => {
  if (s.trim() === "") return null;
  const n = Number(s.replace(",", "."));
  return Number.isFinite(n) ? n : null;
};
const show = (v: number | null) => (v == null ? "" : String(v).replace(".", ","));

/** Campo numérico que aceita vírgula ou ponto. */
export function Num({ value, onChange, className = "", placeholder, label }: {
  value: number | null; onChange: (v: number | null) => void; className?: string; placeholder?: string; label?: string;
}) {
  const [t, setT] = useState(show(value));
  useEffect(() => { setT((cur) => (parse(cur) === value ? cur : show(value))); }, [value]);
  return (
    <input
      inputMode="decimal" aria-label={label} placeholder={placeholder}
      className={`inp text-right tabular-nums ${className}`} value={t}
      onChange={(e) => { setT(e.target.value); onChange(parse(e.target.value)); }}
    />
  );
}

export function Field({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="lbl">{label}</span>
      {children}
    </label>
  );
}

export function Saved({ status }: { status: SaveStatus }) {
  const map = { salvo: ["Salvo", "text-emerald-700"], salvando: ["Salvando…", "text-slate-500"], erro: ["Erro ao salvar", "text-red-700"] } as const;
  return <span className={`no-print text-xs font-medium ${map[status][1]}`} role="status">{map[status][0]}</span>;
}

/** Lista de registros (coletas, recordatórios, planos) para escolher qual editar. */
export function Picker<T extends { id: string }>({ rows, selected, onSelect, label, onNew, onDelete, novo, apagar }: {
  rows: T[]; selected: string | null; onSelect: (id: string) => void; label: (r: T) => string;
  onNew: () => void; onDelete: (id: string) => void; novo: string; apagar: string;
}) {
  return (
    <div className="no-print mb-4 flex flex-wrap items-center gap-2">
      {rows.map((r) => (
        <button key={r.id} onClick={() => onSelect(r.id)}
          className={`rounded-full border px-3 py-1 text-sm ${r.id === selected ? "border-brand bg-brand text-white" : "border-slate-300 bg-white hover:bg-slate-50"}`}>
          {label(r)}
        </button>
      ))}
      <button className="btn-ghost" onClick={onNew}>+ {novo}</button>
      {selected && (
        <button className="btn-danger ml-auto" onClick={async () => { if (await confirmar({ titulo: `Apagar ${apagar}?`, texto: "Não dá para desfazer." })) onDelete(selected); }}>
          Apagar
        </button>
      )}
    </div>
  );
}

export const Empty = ({ children }: { children: ReactNode }) => (
  <p className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">{children}</p>
);
