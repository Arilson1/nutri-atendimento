import { ANAMNESE } from "../lib/defaults";
import { idade } from "../lib/calc";
import type { Patient, Sexo } from "../lib/types";
import { Field } from "../ui";

export default function Anamnese({ p, set, onDelete }: { p: Patient; set: (patch: Partial<Patient>) => void; onDelete: () => void }) {
  const anos = idade(p.nascimento);
  return (
    <div className="space-y-4">
      <section className="card">
        <h2 className="h2">Identificação</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Nome completo"><input className="inp" value={p.nome} onChange={(e) => set({ nome: e.target.value })} /></Field>
          <Field label="Data de nascimento"><input className="inp" type="date" value={p.nascimento ?? ""} onChange={(e) => set({ nascimento: e.target.value || null })} /></Field>
          <Field label="Idade"><div className="calc">{anos != null ? `${anos} anos` : "—"}</div></Field>
          <Field label="Sexo">
            <select className="inp" value={p.sexo ?? ""} onChange={(e) => set({ sexo: (e.target.value || null) as Sexo | null })}>
              <option value="">Selecione</option><option>Feminino</option><option>Masculino</option>
            </select>
          </Field>
          <Field label="Telefone / WhatsApp"><input className="inp" type="tel" value={p.telefone ?? ""} onChange={(e) => set({ telefone: e.target.value })} /></Field>
          <Field label="E-mail"><input className="inp" type="email" value={p.email ?? ""} onChange={(e) => set({ email: e.target.value })} /></Field>
          <Field label="Profissão"><input className="inp" value={p.profissao ?? ""} onChange={(e) => set({ profissao: e.target.value })} /></Field>
        </div>
      </section>
      {ANAMNESE.map((g) => (
        <section key={g.titulo} className="card">
          <h2 className="h2">{g.titulo}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {g.campos.map((c) => (
              <Field key={c} label={c} className={g.campos.length === 1 ? "sm:col-span-2" : ""}>
                <textarea className="inp" rows={g.campos.length === 1 ? 4 : 1} value={p.anamnese[c] ?? ""}
                  onChange={(e) => set({ anamnese: { ...p.anamnese, [c]: e.target.value } })} />
              </Field>
            ))}
          </div>
        </section>
      ))}
      <div className="no-print text-right"><button className="btn-danger" onClick={onDelete}>Apagar paciente</button></div>
    </div>
  );
}
