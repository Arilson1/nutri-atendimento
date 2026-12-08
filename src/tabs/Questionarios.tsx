import { useState } from "react";
import { confirmar } from "../dialog";
import { useList } from "../lib/hooks";
import { linkQuestionario, linkWhatsApp, textoResposta } from "../lib/forms";
import type { FormRequest, FormTemplate, Patient } from "../lib/types";
import { Empty } from "../ui";

const dataHora = (iso: string) => new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

function Envio({ r, p, onDelete }: { r: FormRequest; p: Patient; onDelete: () => void }) {
  const [aberto, setAberto] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const link = linkQuestionario(r.token);
  const msg = `Olá, ${p.nome.split(" ")[0]}! Antes da nossa consulta, peço que responda este questionário: ${link}`;
  const respondido = !!r.respondido_em;

  return (
    <section className="card">
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-0 flex-1">
          <div className="font-semibold text-slate-900">{r.titulo}</div>
          <div className="text-xs text-slate-500">Enviado em {dataHora(r.created_at)}{respondido && ` · respondido em ${dataHora(r.respondido_em!)}`}</div>
        </div>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${respondido ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
          {respondido ? "Respondido" : "Aguardando resposta"}
        </span>
      </div>
      <div className="no-print mt-3 flex flex-wrap gap-2">
        {respondido ? (
          <button className="btn" onClick={() => setAberto(!aberto)}>{aberto ? "Ocultar respostas" : "Ver respostas"}</button>
        ) : (
          <>
            <a className="btn" href={linkWhatsApp(p.telefone, msg)} target="_blank" rel="noreferrer">Enviar pelo WhatsApp</a>
            <button className="btn-ghost" onClick={() => void navigator.clipboard.writeText(link).then(() => { setCopiado(true); setTimeout(() => setCopiado(false), 2000); })}>
              {copiado ? "Link copiado ✓" : "Copiar link"}
            </button>
          </>
        )}
        <button className="btn-danger ml-auto" onClick={async () => {
          if (await confirmar({ titulo: `Apagar “${r.titulo}”?`, texto: respondido ? "As respostas do paciente também serão apagadas." : "O link deixa de funcionar para o paciente." })) onDelete();
        }}>Apagar</button>
      </div>
      {!respondido && !p.telefone && <p className="mt-2 text-xs text-amber-700">O paciente não tem telefone na anamnese: o WhatsApp vai pedir para escolher o contato.</p>}
      {respondido && aberto && (
        <dl className="mt-4 divide-y divide-slate-100 rounded-lg border border-slate-200">
          {r.perguntas.filter((q) => q.texto.trim()).map((q, i) => (
            <div key={q.id} className="grid gap-1 px-3 py-2 sm:grid-cols-[1fr_1.4fr]">
              <dt className="text-sm font-medium text-slate-600">{i + 1}. {q.texto}</dt>
              <dd className="whitespace-pre-wrap text-sm text-slate-900">{textoResposta(r.respostas?.[q.id]) || <span className="text-slate-400">Sem resposta</span>}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

export default function Questionarios({ p }: { p: Patient }) {
  const envios = useList<FormRequest>("form_requests", "patient_id", p.id, "created_at", false);
  const modelos = useList<FormTemplate>("forms", null, null, "titulo");
  const [escolhido, setEscolhido] = useState("");

  async function gerar() {
    const f = modelos.rows.find((m) => m.id === escolhido);
    if (!f) return;
    const perguntas = f.perguntas.filter((q) => q.texto.trim()).map((q) => ({ ...q, opcoes: q.opcoes.map((o) => o.trim()).filter(Boolean) }));
    const r = await envios.add({ patient_id: p.id, form_id: f.id, titulo: f.titulo, descricao: f.descricao, perguntas });
    if (r) { setEscolhido(""); void envios.reload(); }
  }

  if (envios.loading || modelos.loading) return <p className="text-sm text-slate-500">Carregando…</p>;
  return (
    <div className="space-y-4">
      <section className="card no-print">
        <h2 className="h2">Enviar questionário de pré-consulta</h2>
        {modelos.rows.length === 0 ? (
          <p className="text-sm text-slate-600">Você ainda não tem formulários. <a className="font-semibold text-brand underline" href="#/formularios">Criar um formulário</a></p>
        ) : (
          <div className="flex flex-wrap gap-2">
            <select className="inp w-auto min-w-[16rem] flex-1" aria-label="Formulário" value={escolhido} onChange={(e) => setEscolhido(e.target.value)}>
              <option value="">Escolha o formulário mais adequado ao objetivo</option>
              {modelos.rows.map((m) => <option key={m.id} value={m.id}>{m.titulo} ({m.perguntas.length} perguntas)</option>)}
            </select>
            <button className="btn" disabled={!escolhido} onClick={() => void gerar()}>Gerar link</button>
          </div>
        )}
        <p className="mt-2 text-xs text-slate-500">O paciente abre o link sem precisar de senha, responde uma vez e as respostas aparecem aqui.</p>
      </section>
      {envios.erro && <p className="text-sm text-red-700" role="alert">{envios.erro}</p>}
      {envios.rows.length === 0 ? <Empty>Nenhum questionário enviado para este paciente.</Empty>
        : envios.rows.map((r) => <Envio key={r.id} r={r} p={p} onDelete={() => void envios.remove(r.id)} />)}
    </div>
  );
}
