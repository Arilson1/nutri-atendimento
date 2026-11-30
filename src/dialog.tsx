import { useEffect, useRef, useState } from "react";

interface Pedido {
  titulo: string;
  texto?: string;
  confirmar?: string;
  /** Sem botão de cancelar: só um aviso. */
  aviso?: boolean;
  resolver: (ok: boolean) => void;
}

let abrir: ((p: Pedido) => void) | null = null;

/** Pergunta de confirmação no visual do sistema. Resolve true se a pessoa confirmar. */
export function confirmar(opts: Omit<Pedido, "resolver">): Promise<boolean> {
  return new Promise((resolver) => {
    if (abrir) abrir({ ...opts, resolver });
    else resolver(window.confirm(opts.titulo));
  });
}

export const avisar = (titulo: string, texto?: string) => confirmar({ titulo, texto, aviso: true, confirmar: "Entendi" });

/** Montado uma vez no App: é quem desenha a janela. */
export function DialogHost() {
  const [pedido, setPedido] = useState<Pedido | null>(null);
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => { abrir = setPedido; return () => { abrir = null; }; }, []);
  useEffect(() => { if (pedido && !ref.current?.open) ref.current?.showModal(); }, [pedido]);

  const fechar = (ok: boolean) => { pedido?.resolver(ok); ref.current?.close(); setPedido(null); };

  if (!pedido) return null;
  return (
    <dialog
      ref={ref} aria-labelledby="dlg-titulo"
      className="w-[calc(100%-2rem)] max-w-sm rounded-2xl border-0 p-0 shadow-2xl backdrop:bg-brand-dark/50 backdrop:backdrop-blur-[2px]"
      onCancel={(e) => { e.preventDefault(); fechar(false); }}
      onClick={(e) => { if (e.target === ref.current) fechar(false); }}
    >
      <div className="border-t-4 border-accent p-5">
        <div className="flex items-start gap-3">
          <span aria-hidden className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg font-bold ${pedido.aviso ? "bg-brand-light text-brand" : "bg-red-100 text-red-700"}`}>!</span>
          <div>
            <h2 id="dlg-titulo" className="text-base font-bold text-slate-900">{pedido.titulo}</h2>
            {pedido.texto && <p className="mt-1 text-sm text-slate-600">{pedido.texto}</p>}
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          {!pedido.aviso && <button className="btn-ghost" autoFocus onClick={() => fechar(false)}>Cancelar</button>}
          <button
            className={pedido.aviso ? "btn" : "inline-flex items-center justify-center rounded-md bg-red-700 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-800"}
            autoFocus={pedido.aviso} onClick={() => fechar(true)}
          >
            {pedido.confirmar ?? "Apagar"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
