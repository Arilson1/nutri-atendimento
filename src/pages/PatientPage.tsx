import Questionarios from "../tabs/Questionarios";
import { avisar, confirmar } from "../dialog";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { useAutosave, useList } from "../lib/hooks";
import { idade, tmb } from "../lib/calc";
import type { Assessment, Patient } from "../lib/types";
import { Saved } from "../ui";
import Anamnese from "../tabs/Anamnese";
import Avaliacao from "../tabs/Avaliacao";
import Exames from "../tabs/Exames";
import Evolucao from "../tabs/Evolucao";
import Recordatorio from "../tabs/Recordatorio";
import Plano from "../tabs/Plano";

const TABS = [["anamnese", "Anamnese"], ["avaliacao", "Avaliação"], ["evolucao", "Evolução"], ["exames", "Exames"], ["recordatorio", "Recordatório 24h"], ["plano", "Plano alimentar"], ["questionarios", "Questionários"]] as const;

export interface Metas { peso: number | null; altura: number | null; anos: number | null; tmb: number | null; get: number | null; kcal: number | null; proteina: number | null }

export function calcMetas(p: Patient, avaliacoes: Assessment[]): Metas {
  const ultimo = (k: "peso" | "altura") => [...avaliacoes].reverse().find((a) => a[k] != null)?.[k] ?? null;
  const peso = ultimo("peso"), altura = ultimo("altura"), anos = idade(p.nascimento);
  const basal = tmb(peso, altura, anos, p.sexo);
  const get = basal == null ? null : basal * p.fator_atividade;
  return { peso, altura, anos, tmb: basal, get, kcal: get == null ? null : get + p.ajuste_kcal, proteina: peso == null ? null : peso * p.proteina_gkg };
}

export default function PatientPage({ id, tab }: { id: string; tab: string }) {
  const [patient, setPatient] = useState<Patient | null | undefined>(undefined);
  useEffect(() => {
    void supabase.from("patients").select("*").eq("id", id).maybeSingle().then(({ data }) => setPatient((data as Patient) ?? null));
  }, [id]);
  if (patient === undefined) return <p className="text-sm text-slate-500">Carregando…</p>;
  if (patient === null) return <p className="text-sm text-slate-600">Paciente não encontrado. <a className="text-brand underline" href="#/pacientes">Voltar</a></p>;
  return <Loaded initial={patient} tab={tab} />;
}

function Loaded({ initial, tab }: { initial: Patient; tab: string }) {
  const { doc: p, set, status } = useAutosave<Patient>("patients", initial);
  const av = useList<Assessment>("assessments", "patient_id", p.id, "data");
  const metas = calcMetas(p, av.rows);

  async function apagar() {
    if (!(await confirmar({ titulo: `Apagar ${p.nome || "este paciente"}?`, texto: "Todas as avaliações, exames, recordatórios e planos alimentares deste paciente também serão apagados. Não dá para desfazer.", confirmar: "Apagar paciente" }))) return;
    const { error } = await supabase.from("patients").delete().eq("id", p.id);
    if (error) void avisar("Não foi possível apagar o paciente", error.message);
    else window.location.hash = "#/pacientes";
  }

  return (
    <div className="space-y-4">
      <div className={`flex flex-wrap items-center gap-3 ${tab === "plano" || tab === "evolucao" ? "print:hidden" : ""}`}>
        <div className="w-full"><a href="#/pacientes" className="no-print text-sm font-medium text-slate-500 hover:text-brand">← Pacientes</a></div>
        <span aria-hidden className="no-print flex h-11 w-11 items-center justify-center rounded-full bg-brand-light text-base font-semibold text-brand">{(p.nome || "?").trim().charAt(0).toUpperCase()}</span>
        <h1 className="titulo">{p.nome || "Sem nome"}</h1>
        <span className="text-sm text-slate-500">{[metas.anos != null ? `${metas.anos} anos` : null, p.sexo].filter(Boolean).join(" · ")}</span>
        <span className="ml-auto"><Saved status={status} /></span>
      </div>
      <nav className="no-print -mx-4 flex gap-1 overflow-x-auto border-b border-slate-200 px-4 sm:mx-0 sm:px-0" aria-label="Seções do paciente">
        {TABS.map(([k, t]) => (
          <a key={k} href={`#/p/${p.id}/${k}`} aria-current={tab === k ? "page" : undefined}
            className={`-mb-px whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium transition ${tab === k ? "border-brand text-brand" : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800"}`}>{t}</a>
        ))}
      </nav>
      {tab === "avaliacao" ? <Avaliacao p={p} set={set} av={av} metas={metas} />
        : tab === "evolucao" ? <Evolucao p={p} av={av} />
        : tab === "exames" ? <Exames patientId={p.id} />
        : tab === "recordatorio" ? <Recordatorio patientId={p.id} />
        : tab === "plano" ? <Plano p={p} metas={metas} />
        : tab === "questionarios" ? <Questionarios p={p} />
        : <Anamnese p={p} set={set} onDelete={apagar} />}
    </div>
  );
}
