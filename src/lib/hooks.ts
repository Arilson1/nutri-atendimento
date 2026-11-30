import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "./supabase";

export type SaveStatus = "salvo" | "salvando" | "erro";

/** Edita um registro e grava sozinho, 600 ms depois da última alteração. */
export function useAutosave<T extends { id: string }>(table: string, initial: T, onLocal?: (next: T) => void) {
  const [doc, setDoc] = useState(initial);
  const [status, setStatus] = useState<SaveStatus>("salvo");
  const latest = useRef(initial);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flush = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const { id, ...rest } = latest.current as Record<string, unknown> & { id: string };
    delete rest.user_id;
    delete rest.created_at;
    const { error } = await supabase.from(table).update(rest).eq("id", id);
    setStatus(error ? "erro" : "salvo");
  }, [table]);

  const set = useCallback(
    (patch: Partial<T>) => {
      const next = { ...latest.current, ...patch };
      latest.current = next;
      setDoc(next);
      onLocal?.(next);
      setStatus("salvando");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(flush, 600);
    },
    [flush, onLocal],
  );

  // Ao sair da tela, grava o que ainda estiver pendente.
  useEffect(() => () => { if (timer.current) void flush(); }, [flush]);

  return { doc, set, status };
}

export function useList<T extends { id: string }>(table: string, column: string | null, value: string | null, order: string, ascending = true) {
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const reload = useCallback(async () => {
    let q = supabase.from(table).select("*");
    if (column && value) q = q.eq(column, value);
    const { data, error } = await q.order(order, { ascending }).order("created_at", { ascending: true });
    if (error) setErro(error.message);
    else setRows((data ?? []) as T[]);
    setLoading(false);
  }, [table, column, value, order, ascending]);

  useEffect(() => { void reload(); }, [reload]);

  const add = useCallback(
    async (values: Record<string, unknown>) => {
      const { data, error } = await supabase.from(table).insert(values).select().single();
      if (error) { setErro(error.message); return null; }
      setRows((r) => [...r, data as T]);
      return data as T;
    },
    [table],
  );

  const remove = useCallback(
    async (id: string) => {
      const { error } = await supabase.from(table).delete().eq("id", id);
      if (error) { setErro(error.message); return; }
      setRows((r) => r.filter((x) => x.id !== id));
    },
    [table],
  );

  const patchLocal = useCallback((next: T) => setRows((r) => r.map((x) => (x.id === next.id ? next : x))), []);

  return { rows, loading, erro, reload, add, remove, patchLocal };
}
