import { aplicarTema } from "../lib/tema";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "../lib/supabase";
import { faltando } from "../lib/forms";
import { CabecalhoMarca } from "../Brand";
import type { Marca, Pergunta, Resposta } from "../lib/types";

interface Dados { titulo: string; descricao: string | null; perguntas: Pergunta[]; paciente: string; respondido: boolean; marca: Marca }

function Campo({ q, valor, set, erro }: { q: Pergunta; valor: Resposta | undefined; set: (v: Resposta) => void; erro: boolean }) {
  const s = typeof valor === "string" ? valor : "";
  const arr = Array.isArray(valor) ? valor : [];
  const radio = (opcoes: string[]) => (
    <div className="grid gap-2 sm:grid-cols-2">
      {opcoes.map((o) => (
        <label key={o} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 text-sm ${s === o ? "border-brand bg-brand-light" : "border-slate-300 bg-white"}`}>
          <input type="radio" name={q.id} checked={s === o} onChange={() => set(o)} className="accent-brand" /> {o}
        </label>
      ))}
    </div>
  );
  switch (q.tipo) {
    case "longa": return <textarea className="inp text-base" rows={4} value={s} onChange={(e) => set(e.target.value)} aria-invalid={erro} />;
    case "numero": return <input className="inp max-w-[10rem] text-base" inputMode="decimal" value={s} onChange={(e) => set(e.target.value)} aria-invalid={erro} />;
    case "sim_nao": return radio(["Sim", "Não"]);
    case "escolha": return radio(q.opcoes);
    case "multipla": return (
      <div className="grid gap-2 sm:grid-cols-2">
        {q.opcoes.map((o) => (
          <label key={o} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 text-sm ${arr.includes(o) ? "border-brand bg-brand-light" : "border-slate-300 bg-white"}`}>
            <input type="checkbox" checked={arr.includes(o)} onChange={(e) => set(e.target.checked ? [...arr, o] : arr.filter((x) => x !== o))} className="accent-brand" /> {o}
          </label>
        ))}
      </div>
    );
    default: return <input className="inp text-base" value={s} onChange={(e) => set(e.target.value)} aria-invalid={erro} />;
  }
}

export default function PublicForm({ token }: { token: string }) {
  const [dados, setDados] = useState<Dados | null | undefined>(undefined);
  const [resp, setResp] = useState<Record<string, Resposta>>({});
  const [tentou, setTentou] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [falha, setFalha] = useState<string | null>(null);
  const [fim, setFim] = useState(false);
  const chave = `questionario-${token}`;

  useEffect(() => {
    void supabase.rpc("questionario_abrir", { p_token: token }).then(({ data, error }) => setDados(error ? null : ((data as Dados) ?? null)));
    try { const r = localStorage.getItem(chave); if (r) setResp(JSON.parse(r)); } catch { /* rascunho é só conveniência */ }
  }, [token, chave]);

  const setR = (id: string, v: Resposta) => setResp((cur) => {
    const n = { ...cur, [id]: v };
    try { localStorage.setItem(chave, JSON.stringify(n)); } catch { /* idem */ }
    return n;
  });

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!dados) return;
    setTentou(true);
    const f = faltando(dados.perguntas, resp);
    if (f.length) { document.getElementById(`q-${f[0].id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    setEnviando(true); setFalha(null);
    const { data, error } = await supabase.rpc("questionario_responder", { p_token: token, p_respostas: resp });
    setEnviando(false);
    if (error) setFalha("Não foi possível enviar agora. Verifique a internet e tente de novo — suas respostas continuam aqui.");
    else if (data === false) setDados({ ...dados, respondido: true });
    else { setFim(true); try { localStorage.removeItem(chave); } catch { /* idem */ } window.scrollTo({ top: 0 }); }
  }

  useEffect(() => { if (dados?.marca.cor) aplicarTema(dados.marca.cor); }, [dados?.marca.cor]);

  const faltam = dados && tentou ? new Set(faltando(dados.perguntas, resp).map((q) => q.id)) : new Set<string>();
  const msg = (titulo: string, texto: string) => (
    <div className="card mx-auto max-w-lg text-center"><h1 className="text-xl font-bold text-brand">{titulo}</h1><p className="mt-2 text-slate-600">{texto}</p></div>
  );

  return (
    <div className="min-h-screen pb-12">
      <header>
        {dados ? <div className="[&>div]:rounded-none"><CabecalhoMarca marca={dados.marca} grande /></div> : <div className="h-36 bg-brand" />}
      </header>
      <main className="mx-auto max-w-2xl px-4 py-6">
        {dados === undefined ? <p className="text-center text-sm text-slate-500">Carregando…</p>
          : dados === null ? msg("Link inválido", "Este questionário não existe ou foi removido. Fale com a sua nutricionista para receber um novo link.")
          : fim ? msg("Respostas enviadas!", `Obrigada, ${dados.paciente}. Recebi suas respostas e vou usá-las para preparar a sua consulta.`)
          : dados.respondido ? msg("Questionário já respondido", "Suas respostas já foram enviadas. Se quiser mudar algo, é só falar na consulta.")
          : (
            <form onSubmit={enviar} noValidate className="space-y-4">
              <div className="card">
                <p className="text-sm text-slate-500">Olá, {dados.paciente}!</p>
                <h1 className="titulo">{dados.titulo}</h1>
                {dados.descricao && <p className="mt-2 whitespace-pre-wrap text-slate-700">{dados.descricao}</p>}
                <p className="mt-3 text-xs text-slate-500">Perguntas com <span className="text-red-700">*</span> são obrigatórias. Suas respostas ficam salvas neste aparelho até você enviar.</p>
              </div>
              {dados.perguntas.map((q, i) => (
                <div key={q.id} id={`q-${q.id}`} className={`card ${faltam.has(q.id) ? "border-red-300 ring-2 ring-red-100" : ""}`}>
                  <p className="mb-2 font-medium text-slate-900">{i + 1}. {q.texto}{q.obrigatoria && <span className="text-red-700"> *</span>}</p>
                  <Campo q={q} valor={resp[q.id]} set={(v) => setR(q.id, v)} erro={faltam.has(q.id)} />
                  {faltam.has(q.id) && <p className="mt-1 text-sm text-red-700">Responda esta pergunta para enviar.</p>}
                </div>
              ))}
              {falha && <p className="text-sm text-red-700" role="alert">{falha}</p>}
              {tentou && faltam.size > 0 && <p className="text-sm text-red-700" role="alert">Faltam {faltam.size} pergunta{faltam.size > 1 ? "s" : ""} obrigatória{faltam.size > 1 ? "s" : ""}.</p>}
              <button className="btn w-full py-3 text-base" disabled={enviando}>{enviando ? "Enviando…" : "Enviar respostas"}</button>
              <p className="text-center text-xs text-slate-500">{[dados.marca.nome, dados.marca.titulo, dados.marca.crn].filter(Boolean).join(" · ")}</p>
            </form>
          )}
      </main>
    </div>
  );
}
