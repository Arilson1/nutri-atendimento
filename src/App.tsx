import Agenda from "./pages/Agenda";
import Cartao from "./pages/Cartao";
import CartaoPublico from "./pages/CartaoPublico";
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
import { aplicarTema } from "./lib/tema";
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

  // Cor do sistema: a da nutri (ou a da nutri da recepcionista).
  const corPropria = profile && profile.papel === "nutri" ? profile.cor : null;
  const [corEquipe, setCorEquipe] = useState<string | null>(null);
  useEffect(() => {
    if (!profile || profile.papel !== "recepcao") return;
    void supabase.rpc("cor_da_marca").then(({ data }) => setCorEquipe((data as string | null) ?? null));
  }, [profile?.papel, profile?.user_id]); // eslint-disable-line react-hooks/exhaustive-deps
  const cor = corPropria ?? corEquipe;
  useEffect(() => { if (cor && parts[0] !== "f" && parts[0] !== "c") aplicarTema(cor, true); }, [cor, parts[0]]);

  // Link que o paciente recebe: abre sem login.
  if (parts[0] === "f" && parts[1]) return <PublicForm token={parts[1]} />;
  // Cartão de visita (tag NFC / QR code): também sem login.
  if (parts[0] === "c" && parts[1]) return <CartaoPublico endereco={parts[1]} />;
  if (session === undefined) return <p className="p-8 text-sm text-slate-500">Carregando…</p>;
  if (!session) return <Login />;
  if (profile === undefined) return <p className="p-8 text-sm text-slate-500">Carregando…</p>;
  if (!profile || !profile.aprovado) return <Aguardando email={session.user.email ?? ""} />;

  const recepcao = profile.papel === "recepcao";
  const itens: [string, string, boolean][] = recepcao
    ? [["#/", "Agenda", !["pacientes", "r", "perfil"].includes(parts[0])], ["#/pacientes", "Pacientes", parts[0] === "pacientes" || parts[0] === "r"]]
    : [
      ["#/", "Agenda", parts[0] === undefined || parts[0] === "agenda"],
      ["#/pacientes", "Pacientes", parts[0] === "pacientes" || parts[0] === "p"],
      ["#/formularios", "Formulários", parts[0] === "formularios"],
      ["#/alimentos", "Alimentos", parts[0] === "alimentos"],
      ["#/cartao", "Cartão", parts[0] === "cartao"],
      ["#/equipe", "Equipe", parts[0] === "equipe"],
      ...(profile.is_admin ? [["#/admin", "Administração", parts[0] === "admin"] as [string, string, boolean]] : []),
    ];
  const nome = profile.nome.trim();
  const iniciais = (nome ? nome.split(/\s+/).filter((_, i, a) => i === 0 || i === a.length - 1).map((w) => w[0]) : [profile.email[0]]).join("").toUpperCase();

  return (
    <ProfileContext.Provider value={{ profile, setProfile }}>
    <div className="min-h-screen">
      <header className="no-print sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 pt-3 md:py-2.5">
          <a href="#/" className="flex shrink-0 items-center gap-2.5 md:mr-4">
            <Icone className="h-8 w-8" />
            <span className="text-[15px] font-semibold tracking-tight text-slate-900">{SISTEMA}</span>
          </a>
          <nav className="hidden flex-1 items-center gap-1 md:flex" aria-label="Menu">
            {itens.map(([href, t, ativo]) => <a key={href} href={href} aria-current={ativo ? "page" : undefined} className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${ativo ? "bg-brand-light text-brand" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"}`}>{t}</a>)}
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <a href="#/perfil" title="Meu perfil" className={`flex items-center gap-2 rounded-full py-1 pl-1 pr-3 text-sm font-medium transition ${parts[0] === "perfil" ? "bg-brand-light text-brand" : "text-slate-700 hover:bg-slate-100"}`}>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand text-[11px] font-semibold text-white">{iniciais}</span>
              <span className="hidden sm:inline">{nome ? nome.split(" ")[0] : "Meu perfil"}</span>
            </a>
            <button className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900" onClick={() => void supabase.auth.signOut()}>Sair</button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 py-2 md:hidden" aria-label="Menu">
          {itens.map(([href, t, ativo]) => <a key={href} href={href} aria-current={ativo ? "page" : undefined} className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium ${ativo ? "bg-brand-light text-brand" : "text-slate-600"}`}>{t}</a>)}
        </nav>
      </header>
      <DialogHost />
      <main className="mx-auto max-w-6xl px-4 py-6 md:py-8">
        {parts[0] === "perfil" ? <Perfil />
          : recepcao ? (
            parts[0] === "pacientes" ? <RecepcaoPacientes />
              : parts[0] === "r" && parts[1] ? <RecepcaoPaciente key={parts[1]} id={parts[1]} />
              : <Agenda />
          )
          : parts[0] === "alimentos" ? <Foods />
          : parts[0] === "pacientes" ? <Patients />
          : parts[0] === "cartao" ? <Cartao />
          : parts[0] === "equipe" ? <Equipe />
          : parts[0] === "admin" && profile.is_admin ? <Admin />
          : parts[0] === "formularios" ? <Forms key={parts[1] ?? "lista"} id={parts[1] ?? null} />
          : parts[0] === "p" && parts[1] ? <PatientPage key={parts[1]} id={parts[1]} tab={parts[2] ?? "anamnese"} />
          : <Agenda />}
      </main>
    </div>
    </ProfileContext.Provider>
  );
}
