import Agenda from "./pages/Agenda";
import Equipe from "./pages/Equipe";
import { RecepcaoPaciente, RecepcaoPacientes } from "./pages/Recepcao";
import Perfil from "./pages/Perfil";
import Admin from "./pages/Admin";
import Aguardando from "./pages/Aguardando";
import { Icone, SISTEMA } from "./Brand";
import { ProfileContext } from "./lib/profile";
import type { Profile } from "./lib/types";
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
  const [profile, setProfile] = useState<Profile | null | undefined>(undefined);
  const parts = useHash();
  const uid = session?.user.id;

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!uid) { setProfile(undefined); return; }
    void supabase.from("profiles").select("*").eq("user_id", uid).maybeSingle().then(({ data }) => setProfile((data as Profile) ?? null));
  }, [uid]);

  // Link que o paciente recebe: abre sem login.
  if (parts[0] === "f" && parts[1]) return <PublicForm token={parts[1]} />;
  if (session === undefined) return <p className="p-8 text-sm text-slate-500">Carregando…</p>;
  if (!session) return <Login />;
  if (profile === undefined) return <p className="p-8 text-sm text-slate-500">Carregando…</p>;
  if (!profile || !profile.aprovado) return <Aguardando email={session.user.email ?? ""} />;

  const recepcao = profile.papel === "recepcao";
  const link = (href: string, text: string, active: boolean) => (
    <a href={href} className={`rounded-md px-3 py-1.5 text-sm font-medium ${active ? "bg-white/15 text-white" : "text-white/80 hover:text-white"}`}>{text}</a>
  );

  return (
    <ProfileContext.Provider value={{ profile, setProfile }}>
    <div className="min-h-screen">
      <header className="no-print border-b-4 border-accent bg-brand">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-3">
          <a href="#/" className="mr-4 flex items-center gap-2">
            <Icone />
            <span className="text-base font-semibold text-accent">{SISTEMA}</span>
          </a>
          {recepcao ? (
            <>
              {link("#/", "Agenda", !["pacientes", "r", "perfil"].includes(parts[0]))}
              {link("#/pacientes", "Pacientes", parts[0] === "pacientes" || parts[0] === "r")}
            </>
          ) : (
            <>
              {link("#/", "Pacientes", parts[0] === undefined || parts[0] === "p")}
              {link("#/agenda", "Agenda", parts[0] === "agenda")}
              {link("#/formularios", "Formulários", parts[0] === "formularios")}
              {link("#/alimentos", "Alimentos", parts[0] === "alimentos")}
              {link("#/equipe", "Equipe", parts[0] === "equipe")}
              {profile.is_admin && link("#/admin", "Administração", parts[0] === "admin")}
            </>
          )}
          <a href="#/perfil" className={`ml-auto rounded-md px-3 py-1.5 text-sm ${parts[0] === "perfil" ? "bg-white/15 text-white" : "text-white/80 hover:text-white"}`}>{profile.nome ? profile.nome.split(" ")[0] : "Meu perfil"}</a>
          <button className="rounded-md px-2 py-1 text-sm text-white/80 hover:text-white" onClick={() => void supabase.auth.signOut()}>Sair</button>
        </div>
      </header>
      <DialogHost />
      <main className="mx-auto max-w-6xl px-4 py-6">
        {parts[0] === "perfil" ? <Perfil />
          : recepcao ? (
            parts[0] === "pacientes" ? <RecepcaoPacientes />
              : parts[0] === "r" && parts[1] ? <RecepcaoPaciente key={parts[1]} id={parts[1]} />
              : <Agenda />
          )
          : parts[0] === "alimentos" ? <Foods />
          : parts[0] === "agenda" ? <Agenda />
          : parts[0] === "equipe" ? <Equipe />
          : parts[0] === "admin" && profile.is_admin ? <Admin />
          : parts[0] === "formularios" ? <Forms key={parts[1] ?? "lista"} id={parts[1] ?? null} />
          : parts[0] === "p" && parts[1] ? <PatientPage key={parts[1]} id={parts[1]} tab={parts[2] ?? "anamnese"} />
          : <Patients />}
      </main>
    </div>
    </ProfileContext.Provider>
  );
}
