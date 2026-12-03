import { useEffect, useState } from "react";
import { Search as SearchIcon, Trash2, Eye } from "lucide-react";
import { api, type Config, type Search, type SearchResult } from "../api";

export default function Pesquisa({ openSearch }: { openSearch: (id: number) => void }) {
  const [cfg, setCfg] = useState<Config | null>(null);
  const [history, setHistory] = useState<Search[]>([]);
  const [category, setCategory] = useState("todas");
  const [region, setRegion] = useState("");
  const [maxRating, setMaxRating] = useState("3.5");
  const [limit, setLimit] = useState("20");
  const [prioritize, setPrioritize] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<SearchResult | null>(null);

  const loadHistory = () => api.searches().then(setHistory).catch((e: Error) => setError(e.message));
  useEffect(() => {
    api.config().then(setCfg).catch((e: Error) => setError(e.message));
    api.settings().then((s) => {
      setCategory(s.default_category);
      setRegion(s.default_region);
      setMaxRating(s.default_max_rating);
      setLimit(s.default_limit);
      setPrioritize(s.default_prioritize === "1");
    }).catch(() => undefined);
    loadHistory();
  }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(""); setResult(null);
    api.search({ category, region, maxRating: Number(maxRating), limit: Number(limit), prioritizeNoSite: prioritize })
      .then((r) => { setResult(r); loadHistory(); })
      .catch((e: Error) => setError(e.message))
      .finally(() => setBusy(false));
  };

  return (
    <>
      {cfg && !cfg.placesConfigured && (
        <div className="error"><p>A chave da Google Places API não está configurada. Preencha GOOGLE_PLACES_API_KEY em server/.env e reinicie o servidor.</p></div>
      )}
      <form className="panel form" onSubmit={submit}>
        <label>Região (cidade, estado ou local)
          <input value={region} onChange={(e) => setRegion(e.target.value)} placeholder="Ex.: Curitiba, PR" required />
        </label>
        <label>Categoria
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="todas">Todas</option>
            {cfg && Object.entries(cfg.categories).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <div className="row2">
          <label>Nota máxima
            <input type="number" min="1" max="5" step="0.1" value={maxRating} onChange={(e) => setMaxRating(e.target.value)} />
          </label>
          <label>Quantidade
            <input type="number" min="1" max="60" value={limit} onChange={(e) => setLimit(e.target.value)} />
          </label>
        </div>
        <label className="check">
          <input type="checkbox" checked={prioritize} onChange={(e) => setPrioritize(e.target.checked)} />
          Priorizar estabelecimentos sem site
        </label>
        <button className="btn" disabled={busy || !region.trim()}><SearchIcon size={16} />{busy ? "Pesquisando…" : "Pesquisar"}</button>
      </form>
      {busy && <div className="loading"><span className="spinner" />Consultando o Google Places. Isso pode levar alguns segundos…</div>}
      {error && <div className="error"><p>{error}</p></div>}
      {result && (
        <div className="panel ok">
          <b>{result.found} empresas dentro dos filtros.</b> {result.added} novas salvas
          {result.duplicates > 0 && `, ${result.duplicates} já estavam cadastradas`}.
          <div><button className="btn light" onClick={() => openSearch(result.searchId)}>Ver resultados</button></div>
        </div>
      )}
      <h2 className="sub">Pesquisas anteriores</h2>
      {history.length === 0 ? <p className="hint">Nenhuma pesquisa feita ainda.</p> : (
        <div className="list">
          {history.map((h) => (
            <div className="item" key={h.id}>
              <div>
                <b>{h.region}</b>
                <small>{h.category === "todas" ? "Todas as categorias" : cfg?.categories[h.category] ?? h.category} • até {h.max_rating}★ • {h.found_count} encontradas, {h.new_count} novas • {h.created_at.slice(0, 16)}</small>
              </div>
              <button className="icon" aria-label="Ver empresas" onClick={() => openSearch(h.id)}><Eye size={16} /></button>
              <button className="icon" aria-label="Excluir pesquisa" onClick={() => confirm("Excluir esta pesquisa do histórico? As empresas continuam salvas.") && api.removeSearch(h.id).then(loadHistory).catch((e: Error) => setError(e.message))}><Trash2 size={16} /></button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
