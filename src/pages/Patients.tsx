import { useState, type FormEvent } from "react";
import { useList } from "../lib/hooks";
import { idade } from "../lib/calc";
import type { Patient } from "../lib/types";
import { Empty } from "../ui";

export default function Patients() {
  const { rows, loading, erro, add } = useList<Patient>("patients", null, null, "nome");
  const [nome, setNome] = useState("");
  const [busca, setBusca] = useState("");

  async function criar(e: FormEvent) {
    e.preventDefault();
    if (!nome.trim()) return;
    const p = await add({ nome: nome.trim() });
    if (p) window.location.hash = `#/p/${p.id}/anamnese`;
  }

  const lista = rows.filter((p) => p.nome.toLowerCase().includes(busca.toLowerCase()));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-bold text-brand">Pacientes</h1>
        <form onSubmit={criar} className="flex gap-2">
          <input className="inp w-64" placeholder="Nome do novo paciente" aria-label="Nome do novo paciente" value={nome} onChange={(e) => setNome(e.target.value)} />
          <button className="btn whitespace-nowrap">+ Novo paciente</button>
        </form>
      </div>
      {erro && <p className="text-sm text-red-700" role="alert">{erro}</p>}
      {rows.length > 5 && <input className="inp max-w-xs" placeholder="Buscar paciente" aria-label="Buscar paciente" value={busca} onChange={(e) => setBusca(e.target.value)} />}
      {loading ? <p className="text-sm text-slate-500">Carregando…</p>
        : rows.length === 0 ? <Empty>Nenhum paciente ainda. Digite o nome acima e clique em “Novo paciente”.</Empty>
        : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {lista.map((p) => (
              <a key={p.id} href={`#/p/${p.id}/anamnese`} className="card transition hover:border-brand hover:shadow">
                <div className="font-semibold text-slate-900">{p.nome}</div>
                <div className="text-sm text-slate-500">
                  {[idade(p.nascimento) != null ? `${idade(p.nascimento)} anos` : null, p.sexo, p.telefone].filter(Boolean).join(" · ") || "Cadastro incompleto"}
                </div>
              </a>
            ))}
          </div>
        )}
    </div>
  );
}
