import { useEffect, useState } from "react";
import CartaoView from "../CartaoView";
import { linkCartao } from "../lib/cartao";
import { supabase } from "../lib/supabase";
import { aplicarTema } from "../lib/tema";
import type { CartaoPublico as Dados } from "../lib/types";

/** Página aberta pela tag NFC / QR code. Não precisa de login. */
export default function CartaoPublico({ endereco }: { endereco: string }) {
  const [c, setC] = useState<Dados | null | undefined>(undefined);
  useEffect(() => {
    void supabase.rpc("cartao_publico", { p_endereco: endereco }).then(({ data, error }) => setC(error ? null : ((data as Dados) ?? null)));
  }, [endereco]);
  useEffect(() => {
    if (!c) return;
    aplicarTema(c.cor);
    document.title = c.nome || "Cartão de visita";
  }, [c]);

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,rgb(var(--brand-light)),transparent_70%)] px-4 py-8">
      <div className="mx-auto max-w-sm">
        {c === undefined ? <p className="pt-20 text-center text-sm text-slate-500">Carregando…</p>
          : c === null ? (
            <div className="card mt-16 text-center">
              <h1 className="text-lg font-semibold text-slate-900">Cartão não encontrado</h1>
              <p className="mt-1 text-sm text-slate-500">Este cartão não existe ou não está mais disponível.</p>
            </div>
          ) : <CartaoView c={c} logo={c.logo_url} link={linkCartao(endereco)} />}
      </div>
    </div>
  );
}
