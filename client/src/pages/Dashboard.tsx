import { useEffect, useState } from "react";
import { Building2, Globe2, CheckSquare, Send, Star, Handshake, BadgeCheck, RefreshCw } from "lucide-react";
import { api, type Stats } from "../api";

export default function Dashboard({ goTo }: { goTo: (id: "empresas" | "pesquisa" | "negociacoes") => void }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    setError("");
    api.stats().then(setStats).catch((e: Error) => setError(e.message)).finally(() => setLoading(false));
  };
  useEffect(load, []);

  if (loading && !stats) return <div className="loading"><span className="spinner" />Carregando painel…</div>;
  if (error)
    return (
      <div className="error">
        <p>{error}</p>
        <button className="btn" onClick={load}><RefreshCw size={16} />Tentar de novo</button>
      </div>
    );
  if (!stats) return null;

  const small = [
    { label: "Empresas encontradas", value: stats.totalFound, icon: Building2 },
    { label: "Empresas selecionadas", value: stats.selected, icon: CheckSquare },
    { label: "Contatos realizados", value: stats.contacted, icon: Send },
    { label: "Clientes interessados", value: stats.interested, icon: Star },
    { label: "Negociações em andamento", value: stats.negotiating, icon: Handshake },
    { label: "Vendas fechadas", value: stats.closed, icon: BadgeCheck },
  ];

  return (
    <>
      <div className="hero">
        <Globe2 size={28} />
        <div>
          <strong>{stats.withoutSite}</strong>
          <span>empresas sem site identificado</span>
        </div>
        <button className="btn light" onClick={() => goTo(stats.totalFound ? "empresas" : "pesquisa")}>
          {stats.totalFound ? "Ver empresas" : "Pesquisar empresas"}
        </button>
      </div>
      {stats.attention > 0 && (
        <button className="alert" onClick={() => goTo("negociacoes")}>
          {stats.attention} cliente(s) aguardando você nas negociações
        </button>
      )}
      <div className="grid">
        {small.map(({ label, value, icon: Icon }) => (
          <div className="card" key={label}>
            <Icon size={18} />
            <strong>{value}</strong>
            <span>{label}</span>
          </div>
        ))}
      </div>
      {stats.totalFound === 0 && (
        <p className="hint">
          Ainda não há empresas. Os números aparecem aqui depois da pesquisa com a Google Places API (Etapa 2).
        </p>
      )}
    </>
  );
}
