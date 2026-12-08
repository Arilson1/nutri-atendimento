import { useCallback, useEffect, useState } from "react";
import { supabase } from "./supabase";
import type { PacienteBasico } from "./types";

/**
 * Lista de pacientes com só os dados de cadastro. A nutri lê a tabela; a
 * recepção não tem acesso a ela e usa a função do banco que devolve apenas
 * estes campos.
 */
export function usePacientesBasicos(recepcao: boolean) {
  const [rows, setRows] = useState<PacienteBasico[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const { data, error } = recepcao
      ? await supabase.rpc("recepcao_pacientes")
      : await supabase.from("patients").select("id, nome, nascimento, sexo, telefone, email, created_at").order("nome");
    if (error) setErro(error.message);
    else setRows((data ?? []) as PacienteBasico[]);
    setLoading(false);
  }, [recepcao]);

  useEffect(() => { void reload(); }, [reload]);
  return { rows, loading, erro, reload };
}
