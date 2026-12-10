import { useEffect, useMemo, useState, type ReactNode } from "react";
import { CabecalhoMarca } from "../Brand";
import GraficoLinha, { type Ponto } from "../Grafico";
import { classeIMC, dataBR, fmt, hojeISO, imc, macrosItem, pesoSaudavel, soma, statusExame } from "../lib/calc";
import { useList } from "../lib/hooks";
import { useProfile } from "../lib/profile";
import { supabase } from "../lib/supabase";
import type { Appointment, Assessment, FormRequest, LabCollection, MealPlan, Patient, Recall } from "../lib/types";
import { Empty } from "../ui";

/** Data local (AAAA-MM-DD) de um timestamp. */
const diaLocal = (ts: string) => { const d = new Date(ts); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const COR_STATUS = { Abaixo: "#d97706", Acima: "#dc2626", Adequado: "#059669", "": "#94a3b8" } as const;
const CLS_STATUS = { Abaixo: "bg-amber-50 text-amber-800", Acima: "bg-red-50 text-red-700", Adequado: "bg-emerald-50 text-emerald-800", "": "text-slate-400" } as const;

interface Medida { k: string; titulo: string; unidade: string; casas: number; valor: (a: Assessment) => number | null; faixa?: (alt: number | null) => { min: number | null; max: number | null } | null }
const gorda = (a: Assessment) => (a.peso != null && a.gordura_pct != null ? (a.peso * a.gordura_pct) / 100 : null);
const MEDIDAS: Medida[] = [
  { k: "peso", titulo: "Peso", unidade: " kg", casas: 1, valor: (a) => a.peso, faixa: (alt) => pesoSaudavel(alt) },
  { k: "imc", titulo: "IMC", unidade: "", casas: 1, valor: (a) => imc(a.peso, a.altura), faixa: () => ({ min: 18.5, max: 24.9 }) },
  { k: "cintura", titulo: "Cintura", unidade: " cm", casas: 1, valor: (a) => a.cintura },
  { k: "quadril", titulo: "Quadril", unidade: " cm", casas: 1, valor: (a) => a.quadril },
  { k: "rcq", titulo: "Relação cintura/quadril", unidade: "", casas: 2, valor: (a) => (a.cintura && a.quadril ? a.cintura / a.quadril : null) },
  { k: "gordura", titulo: "% de gordura", unidade: "%", casas: 1, valor: (a) => a.gordura_pct },
  { k: "mgorda", titulo: "Massa gorda", unidade: " kg", casas: 1, valor: gorda },
  { k: "mmagra", titulo: "Massa magra", unidade: " kg", casas: 1, valor: (a) => { const g = gorda(a); return g != null && a.peso != null ? a.peso - g : null; } },
];
const DESTAQUES = ["peso", "imc", "cintura", "gordura", "mmagra"];

function Variacao({ d, unidade, casas }: { d: number; unidade: string; casas: number }) {
  const zero = Math.abs(d) < 10 ** -casas / 2;
  return <span className="inline-flex items-center gap-0.5 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-slate-700">{zero ? "=" : d < 0 ? "▼" : "▲"} {zero ? "sem mudança" : `${d > 0 ? "+" : ""}${fmt(d, casas)}${unidade}`}</span>;
}

type Evento = { data: string; tipo: string; titulo: string; detalhe?: string; aba?: string; futuro?: boolean; icone: ReactNode; cor: string };

export default function Evolucao({ p, av }: { p: Patient; av: ReturnType<typeof useList<Assessment>> }) {
  const { profile } = useProfile();
  const exames = useList<LabCollection>("lab_collections", "patient_id", p.id, "data");
  const recs = useList<Recall>("recalls", "patient_id", p.id, "data");
  const planos = useList<MealPlan>("meal_plans", "patient_id", p.id, "data");
  const envios = useList<FormRequest>("form_requests", "patient_id", p.id, "created_at");
  const [consultas, setConsultas] = useState<Pick<Appointment, "id" | "inicio" | "tipo" | "status">[]>([]);
  useEffect(() => {
    void supabase.from("appointments").select("id, inicio, tipo, status").eq("patient_id", p.id).order("inicio").then(({ data }) => setConsultas((data as typeof consultas) ?? []));
  }, [p.id]);

  const avaliacoes = useMemo(() => [...av.rows].sort((a, b) => a.data.localeCompare(b.data)), [av.rows]);
  const alturaAtual = [...avaliacoes].reverse().find((a) => a.altura != null)?.altura ?? null;
  const series = MEDIDAS.map((m) => ({ m, pontos: avaliacoes.flatMap((a) => { const v = m.valor(a); return v == null ? [] : [{ data: a.data, v }]; }) }));

  // Exames: uma série por nome de exame, na ordem em que aparecem.
  const coletas = useMemo(() => [...exames.rows].sort((a, b) => a.data.localeCompare(b.data)), [exames.rows]);
  const nomesExames = [...new Set(coletas.flatMap((c) => c.resultados.filter((r) => r.valor != null).map((r) => r.nome)))];
  const serieExame = (nome: string) => {
    const pts: (Ponto & { status: keyof typeof COR_STATUS })[] = [];
    let ref = { min: null as number | null, max: null as number | null, unidade: "" };
    for (const c of coletas) {
      const r = c.resultados.find((x) => x.nome === nome);
      if (!r || r.valor == null) continue;
      const s = statusExame(r);
      pts.push({ data: c.data, v: r.valor, cor: COR_STATUS[s], status: s });
      ref = { min: r.min, max: r.max, unidade: r.unidade };
    }
    return { pts, ref };
  };
  const ultimasColetas = coletas.slice(-6);

  const hoje = hojeISO();
  const eventos: Evento[] = [
    ...avaliacoes.map((a): Evento => {
      const v = imc(a.peso, a.altura);
      return { data: a.data, tipo: "Avaliação", titulo: "Avaliação física", aba: "avaliacao", cor: "bg-brand text-white", icone: "⚖",
        detalhe: [a.peso != null && `Peso ${fmt(a.peso)} kg`, v != null && `IMC ${fmt(v)} (${classeIMC(v)})`, a.cintura != null && `cintura ${fmt(a.cintura)} cm`, a.gordura_pct != null && `${fmt(a.gordura_pct)}% de gordura`, a.obs].filter(Boolean).join(" · ") || "Sem medidas lançadas" };
    }),
    ...coletas.map((c): Evento => {
      const alterados = c.resultados.filter((r) => ["Abaixo", "Acima"].includes(statusExame(r)));
      const n = c.resultados.filter((r) => r.valor != null).length;
      return { data: c.data, tipo: "Exames", titulo: "Coleta de exames", aba: "exames", cor: "bg-sky-100 text-sky-800", icone: "🧪",
        detalhe: n === 0 ? "Sem resultados lançados" : `${n} resultado${n > 1 ? "s" : ""}${alterados.length ? ` · fora da referência: ${alterados.map((r) => `${r.nome} (${statusExame(r).toLowerCase()})`).join(", ")}` : " · todos dentro da referência"}` };
    }),
    ...recs.rows.map((r): Evento => ({ data: r.data, tipo: "Recordatório", titulo: "Recordatório 24h", aba: "recordatorio", cor: "bg-violet-100 text-violet-800", icone: "🍽",
      detalhe: `${r.dia_tipico ? "Dia típico" : "Dia atípico"} · ${r.itens.filter((i) => i.alimento.trim()).length} alimentos registrados` })),
    ...planos.rows.map((pl): Evento => ({ data: pl.data, tipo: "Plano", titulo: pl.nome || "Plano alimentar", aba: "plano", cor: "bg-emerald-100 text-emerald-800", icone: "📋",
      detalhe: ((n) => `${fmt(soma(pl.refeicoes.flatMap((m) => m.itens.map(macrosItem))).kcal, 0)} kcal · ${n} refeiç${n === 1 ? "ão" : "ões"}`)(pl.refeicoes.filter((m) => m.itens.length).length) })),
    ...envios.rows.flatMap((e): Evento[] => [
      { data: diaLocal(e.created_at), tipo: "Questionário", titulo: `Questionário enviado: ${e.titulo}`, aba: "questionarios", cor: "bg-amber-100 text-amber-800", icone: "✉", detalhe: e.respondido_em ? undefined : "Aguardando resposta" },
      ...(e.respondido_em ? [{ data: diaLocal(e.respondido_em), tipo: "Questionário", titulo: `Questionário respondido: ${e.titulo}`, aba: "questionarios", cor: "bg-amber-100 text-amber-800", icone: "✓" }] : []),
    ]),
    ...consultas.filter((c) => c.status !== "cancelado").map((c): Evento => {
      const d = diaLocal(c.inicio), futuro = d >= hoje && c.status !== "realizado" && c.status !== "faltou";
      const hora = new Date(c.inicio).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
      return { data: d, tipo: "Agenda", titulo: futuro ? `Próxima consulta: ${c.tipo}` : `${c.tipo}${c.status === "faltou" ? " (faltou)" : ""}`, futuro, cor: "bg-slate-100 text-slate-700", icone: "📅",
        detalhe: `${hora}${futuro ? ` · ${c.status}` : ""}` };
    }),
  ].sort((a, b) => b.data.localeCompare(a.data));

  const carregando = av.loading || exames.loading || recs.loading || planos.loading || envios.loading;
  const temMedidas = series.some((s) => s.pontos.length > 0);
  const graficos = series.filter((s) => s.pontos.length >= 2);
  const primeira = avaliacoes[0]?.data, ultima = avaliacoes[avaliacoes.length - 1]?.data;
  const futuros = eventos.filter((e) => e.futuro);
  const proxima = futuros[futuros.length - 1];

  if (carregando) return <p className="text-sm text-slate-500">Carregando…</p>;
  if (!temMedidas && nomesExames.length === 0 && eventos.length === 0)
    return <Empty>Ainda não há nada para mostrar. A evolução aparece conforme você lança avaliações, exames, recordatórios e planos.</Empty>;

  return (
    <div className="space-y-4">
      <div className="hidden print:block">
        <CabecalhoMarca marca={profile}>
          <div><h1 className="text-xl font-bold">Relatório de evolução</h1><p className="text-sm text-white/90">{p.nome} · {dataBR(hoje)}</p></div>
        </CabecalhoMarca>
      </div>

      <div className="no-print flex flex-wrap items-center gap-3">
        <p className="flex-1 text-sm text-slate-500">
          {avaliacoes.length > 0 ? <>{avaliacoes.length} avaliaç{avaliacoes.length > 1 ? "ões" : "ão"}{primeira !== ultima ? ` de ${dataBR(primeira!)} a ${dataBR(ultima!)}` : ` em ${dataBR(primeira!)}`}{coletas.length ? ` · ${coletas.length} coleta${coletas.length > 1 ? "s" : ""} de exames` : ""}</> : "Nenhuma avaliação física lançada ainda."}
        </p>
        <button className="btn" onClick={() => window.print()}>Imprimir relatório / PDF</button>
      </div>
      {proxima && <div className="no-print flex items-center gap-2 rounded-xl bg-brand-soft px-4 py-2.5 text-sm text-brand ring-1 ring-inset ring-brand-light"><span aria-hidden>📅</span> {proxima.titulo} em <strong>{dataBR(proxima.data)}</strong> às {proxima.detalhe?.split(" · ")[0]}</div>}

      {temMedidas && (
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 print:grid-cols-5">
          {series.filter((s) => DESTAQUES.includes(s.m.k) && s.pontos.length > 0).map(({ m, pontos }) => {
            const ini = pontos[0], fim = pontos[pontos.length - 1];
            return (
              <div key={m.k} className="card p-4 print:break-inside-avoid print:border print:border-slate-200 print:p-3">
                <div className="text-xs font-medium text-slate-500">{m.titulo}</div>
                <div className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-slate-900">{fmt(fim.v, m.casas)}<span className="text-sm font-medium text-slate-500">{m.unidade}</span></div>
                {m.k === "imc" && <div className="text-xs text-slate-500">{classeIMC(fim.v)}</div>}
                {pontos.length > 1 ? (
                  <div className="mt-2 space-y-1">
                    <Variacao d={fim.v - ini.v} unidade={m.unidade} casas={m.casas} />
                    <div className="text-xs text-slate-400">era {fmt(ini.v, m.casas)}{m.unidade} em {dataBR(ini.data)}</div>
                  </div>
                ) : <div className="mt-2 text-xs text-slate-400">Só uma medida ({dataBR(fim.data)})</div>}
              </div>
            );
          })}
        </section>
      )}

      {graficos.length > 0 ? (
        <section className="card print:break-inside-avoid">
          <h2 className="h2">Medidas ao longo do tempo</h2>
          <div className="grid gap-x-6 gap-y-5 md:grid-cols-2 print:grid-cols-2">
            {graficos.map(({ m, pontos }) => (
              <div key={m.k} className="print:break-inside-avoid">
                <div className="mb-1 flex items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-800">{m.titulo}{m.unidade.trim() && <span className="font-normal text-slate-400"> ({m.unidade.trim()})</span>}</h3>
                  {m.faixa && ((f) => f && <span className="flex items-center gap-1 text-[11px] text-slate-500"><span className="inline-block h-2.5 w-2.5 rounded-sm bg-emerald-500/20" />{m.k === "peso" ? "peso saudável" : "IMC adequado"} {fmt(f.min, 1)}–{fmt(f.max, 1)}{m.unidade}</span>)(m.faixa(alturaAtual))}
                </div>
                <GraficoLinha titulo={m.titulo} pontos={pontos} unidade={m.unidade} casas={m.casas} faixa={m.faixa?.(alturaAtual)} altura={170} />
              </div>
            ))}
          </div>
        </section>
      ) : temMedidas && <p className="card text-sm text-slate-500">Os gráficos de medidas aparecem a partir da segunda avaliação.</p>}

      {nomesExames.length > 0 && (
        <section className="card print:break-inside-avoid">
          <h2 className="h2">Exames</h2>
          {(() => {
            const comHistorico = nomesExames.map((n) => ({ n, ...serieExame(n) })).filter((e) => e.pts.length >= 2);
            return comHistorico.length > 0 && (
              <div className="mb-6 grid gap-x-6 gap-y-5 md:grid-cols-2 print:grid-cols-2">
                {comHistorico.map(({ n, pts, ref }) => (
                  <div key={n} className="print:break-inside-avoid">
                    <div className="mb-1 flex items-baseline justify-between gap-2">
                      <h3 className="text-sm font-semibold text-slate-800">{n}{ref.unidade && <span className="font-normal text-slate-400"> ({ref.unidade})</span>}</h3>
                      {(ref.min != null || ref.max != null) && <span className="flex items-center gap-1 text-[11px] text-slate-500"><span className="inline-block h-2.5 w-2.5 rounded-sm bg-emerald-500/20" />ref. {ref.min != null ? fmt(ref.min, 0) : "…"}–{ref.max != null ? fmt(ref.max, 0) : "…"}</span>}
                    </div>
                    <GraficoLinha titulo={n} pontos={pts} unidade={ref.unidade ? ` ${ref.unidade}` : ""} casas={pts.some((x) => x.v % 1 !== 0) ? 1 : 0} faixa={ref.min != null || ref.max != null ? ref : null} altura={160} />
                  </div>
                ))}
              </div>
            );
          })()}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px]">
              <thead><tr>
                <th className="th">Exame</th><th className="th">Referência</th>
                {ultimasColetas.map((c) => <th key={c.id} className="th text-right">{dataBR(c.data)}</th>)}
              </tr></thead>
              <tbody>
                {nomesExames.map((n) => {
                  const { ref } = serieExame(n);
                  return (
                    <tr key={n}>
                      <td className="td font-medium text-slate-800">{n}</td>
                      <td className="td whitespace-nowrap text-xs text-slate-500">{ref.min != null || ref.max != null ? `${ref.min != null ? fmt(ref.min, 0) : "…"} a ${ref.max != null ? fmt(ref.max, 0) : "…"} ${ref.unidade}` : ref.unidade}</td>
                      {ultimasColetas.map((c) => {
                        const r = c.resultados.find((x) => x.nome === n);
                        const s = r ? statusExame(r) : "";
                        return <td key={c.id} className="td text-right"><span className={`inline-block rounded-md px-2 py-0.5 text-sm tabular-nums ${CLS_STATUS[s]}`} title={s || undefined}>{r?.valor != null ? fmt(r.valor, r.valor % 1 ? 1 : 0) : "—"}</span></td>;
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2 flex flex-wrap gap-3 text-xs text-slate-500">
            <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-emerald-600 align-middle" />dentro da referência</span>
            <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-amber-600 align-middle" />abaixo</span>
            <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-red-600 align-middle" />acima</span>
            {coletas.length > 6 && <span>Mostrando as 6 coletas mais recentes.</span>}
          </p>
        </section>
      )}

      {eventos.length > 0 && (
        <section className="card no-print">
          <h2 className="h2">Histórico do paciente</h2>
          <ol className="relative ml-4 border-l border-slate-200">
            {eventos.map((e, i) => {
              const conteudo = (
                <>
                  <span className={`absolute -left-[17px] flex h-8 w-8 items-center justify-center rounded-full text-sm ring-4 ring-white ${e.cor}`} aria-hidden>{e.icone}</span>
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="text-sm font-semibold text-slate-900 group-hover:text-brand">{e.titulo}</span>
                    <span className="text-xs text-slate-400">{dataBR(e.data)}{e.futuro && " · agendada"}</span>
                  </div>
                  {e.detalhe && <p className="mt-0.5 text-sm text-slate-500">{e.detalhe}</p>}
                </>
              );
              return (
                <li key={i} className="relative pb-5 pl-7 last:pb-0">
                  {e.aba ? <a href={`#/p/${p.id}/${e.aba}`} className="group block rounded-lg">{conteudo}</a> : <div>{conteudo}</div>}
                </li>
              );
            })}
          </ol>
        </section>
      )}

      <p className="hidden text-center text-xs text-slate-500 print:block">{[profile.nome, profile.titulo, profile.crn, profile.contato].filter(Boolean).join(" · ")}</p>
    </div>
  );
}
