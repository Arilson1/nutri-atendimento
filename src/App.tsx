import Forms from "./pages/Forms";
import PublicForm from "./pages/PublicForm";
import { DialogHost } from "./dialog";
import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./lib/supabase";
import Login from "./pages/Login";
import Patients from "./pages/Patients";
import PatientPage from "./pages/PatientPage";
import Foods from "./pages/Foods";

const useHash = () => {
  const [hash, setHash] = useState(window.location.hash || "#/");
  useEffect(() => {
    const f = () => setHash(window.location.hash || "#/");
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);
  return hash.replace(/^#\/?/, "").split("/").filter(Boolean);
};

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const parts = useHash();

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  // Link que o paciente recebe: abre sem login.
  if (parts[0] === "f" && parts[1]) return <PublicForm token={parts[1]} />;
  if (session === undefined) return <p className="p-8 text-sm text-slate-500">Carregando…</p>;
  if (!session) return <Login />;

  const link = (href: string, text: string, active: boolean) => (
    <a href={href} className={`rounded-md px-3 py-1.5 text-sm font-medium ${active ? "bg-white/15 text-white" : "text-white/80 hover:text-white"}`}>{text}</a>
  );

  return (
    <div className="min-h-screen">
      <header className="no-print border-b-4 border-accent bg-brand">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-3">
          <a href="#/" className="mr-4 flex items-center gap-2">
            <img src="/simbolo.png" alt="" className="h-10 w-10" />
            <span className="leading-tight">
              <span className="block text-base font-semibold text-accent">Suzane Carvalho</span>
              <span className="block text-[10px] uppercase tracking-[0.25em] text-accent/80">nutricionista</span>
            </span>
          </a>
          {link("#/", "Pacientes", parts[0] !== "alimentos" && parts[0] !== "formularios")}
          {link("#/formularios", "Formulários", parts[0] === "formularios")}
          {link("#/alimentos", "Alimentos", parts[0] === "alimentos")}
          <span className="ml-auto hidden text-xs text-white/70 sm:inline">{session.user.email}</span>
          <button className="rounded-md px-2 py-1 text-sm text-white/80 hover:text-white" onClick={() => void supabase.auth.signOut()}>Sair</button>
        </div>
      </header>
      <DialogHost />
      <main className="mx-auto max-w-6xl px-4 py-6">
        {parts[0] === "alimentos" ? <Foods />
          : parts[0] === "formularios" ? <Forms key={parts[1] ?? "lista"} id={parts[1] ?? null} />
          : parts[0] === "p" && parts[1] ? <PatientPage key={parts[1]} id={parts[1]} tab={parts[2] ?? "anamnese"} />
          : <Patients />}
      </main>
    </div>
  );
}
