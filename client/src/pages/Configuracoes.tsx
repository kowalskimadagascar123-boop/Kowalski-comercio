import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { api, type Config, type Settings } from "../api";

export default function Configuracoes() {
  const [s, setS] = useState<Settings | null>(null);
  const [cfg, setCfg] = useState<Config | null>(null);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    api.settings().then(setS).catch((e: Error) => setError(e.message));
    api.config().then(setCfg).catch(() => undefined);
  }, []);
  if (!s) return error ? <div className="error"><p>{error}</p></div> : <div className="loading"><span className="spinner" />Carregando…</div>;
  const set = (k: keyof Settings, v: string) => setS({ ...s, [k]: v });
  const save = (e: React.FormEvent) => {
    e.preventDefault(); setMsg(""); setError("");
    api.saveSettings(s).then(() => setMsg("Configurações salvas.")).catch((er: Error) => setError(er.message));
  };
  return (
    <form className="panel form" onSubmit={save}>
      <p className="hint">Chave da Google Places API: <b>{cfg?.placesConfigured ? "configurada no servidor" : "não configurada (server/.env)"}</b></p>
      <label>Seu nome (assinatura das mensagens)
        <input value={s.seller_name} onChange={(e) => set("seller_name", e.target.value)} />
      </label>
      <label>Região padrão da pesquisa
        <input value={s.default_region} onChange={(e) => set("default_region", e.target.value)} placeholder="Ex.: Curitiba, PR" />
      </label>
      <label>Categoria padrão
        <select value={s.default_category} onChange={(e) => set("default_category", e.target.value)}>
          <option value="todas">Todas</option>
          {cfg && Object.entries(cfg.categories).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </label>
      <div className="row2">
        <label>Nota máxima padrão<input type="number" min="1" max="5" step="0.1" value={s.default_max_rating} onChange={(e) => set("default_max_rating", e.target.value)} /></label>
        <label>Quantidade padrão<input type="number" min="1" max="60" value={s.default_limit} onChange={(e) => set("default_limit", e.target.value)} /></label>
      </div>
      <label className="check"><input type="checkbox" checked={s.default_prioritize === "1"} onChange={(e) => set("default_prioritize", e.target.checked ? "1" : "0")} />Priorizar empresas sem site</label>
      {msg && <div className="panel ok">{msg}</div>}
      {error && <div className="error"><p>{error}</p></div>}
      <button className="btn"><Save size={16} />Salvar configurações</button>
    </form>
  );
}
