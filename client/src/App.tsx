import { useEffect, useState } from "react";
import { LayoutDashboard, Search, Building2, MessageCircle, Handshake, Settings, Menu, X, Sprout } from "lucide-react";
import Dashboard from "./pages/Dashboard";
import Companies from "./pages/Companies";
import Pesquisa from "./pages/Pesquisa";
import Atendimento from "./pages/Atendimento";
import Negociacoes from "./pages/Negociacoes";
import Configuracoes from "./pages/Configuracoes";

const PAGES = [
  { id: "painel", label: "Painel", icon: LayoutDashboard },
  { id: "pesquisa", label: "Pesquisar empresas", icon: Search },
  { id: "empresas", label: "Empresas", icon: Building2 },
  { id: "atendimento", label: "Atendimento", icon: MessageCircle },
  { id: "negociacoes", label: "Negociações", icon: Handshake },
  { id: "config", label: "Configurações", icon: Settings },
] as const;
type PageId = (typeof PAGES)[number]["id"];
const read = (): PageId => (PAGES.find((p) => p.id === window.location.hash.replace("#", ""))?.id ?? "painel") as PageId;

export default function App() {
  const [page, setPage] = useState<PageId>(read());
  const [open, setOpen] = useState(false);
  const [searchId, setSearchId] = useState<number | null>(null);

  useEffect(() => {
    const on = () => setPage(read());
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);

  const go = (id: PageId) => { window.location.hash = id; setOpen(false); };
  const current = PAGES.find((p) => p.id === page)!;

  return (
    <div className="shell">
      <aside className={`side ${open ? "open" : ""}`}>
        <div className="brand"><Sprout size={22} /><span>Kowalski Prospect</span></div>
        <nav>
          {PAGES.map(({ id, label, icon: Icon }) => (
            <button key={id} className={page === id ? "active" : ""} onClick={() => { if (id === "empresas") setSearchId(null); go(id); }}>
              <Icon size={18} />{label}
            </button>
          ))}
        </nav>
      </aside>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <main>
        <header className="top">
          <button className="burger" aria-label="Abrir menu" onClick={() => setOpen(!open)}>{open ? <X size={22} /> : <Menu size={22} />}</button>
          <h1>{current.label}</h1>
        </header>
        <section className="content">
          {page === "painel" && <Dashboard goTo={go} />}
          {page === "pesquisa" && <Pesquisa openSearch={(id) => { setSearchId(id); go("empresas"); }} />}
          {page === "empresas" && <Companies searchId={searchId} clearSearch={() => setSearchId(null)} />}
          {page === "atendimento" && <Atendimento />}
          {page === "negociacoes" && <Negociacoes />}
          {page === "config" && <Configuracoes />}
        </section>
      </main>
    </div>
  );
}
