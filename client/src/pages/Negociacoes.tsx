import { useCallback, useEffect, useState } from "react";
import { BellRing } from "lucide-react";
import { api, STAGES, type Company } from "../api";

export default function Negociacoes() {
  const [rows, setRows] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(() => {
    api.companies({ lead: true }).then(setRows).catch((e: Error) => setError(e.message)).finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);
  const act = (p: Promise<unknown>) => p.then(load).catch((e: Error) => setError(e.message));

  if (loading) return <div className="loading"><span className="spinner" />Carregando negociações…</div>;
  const order = Object.keys(STAGES);
  const groups = order.map((s) => ({ s, items: rows.filter((r) => r.stage === s) })).filter((g) => g.items.length);

  return (
    <>
      {error && <div className="error"><p>{error}</p></div>}
      {groups.length === 0 ? (
        <div className="empty"><h2>Nenhuma negociação ainda</h2><p>Clientes salvos em “Empresas” aparecem aqui, agrupados pelo estado.</p></div>
      ) : groups.map((g) => (
        <section key={g.s}>
          <h2 className="sub">{STAGES[g.s]} ({g.items.length})</h2>
          <div className="list">
            {g.items.map((c) => (
              <div className="panel lead" key={c.id}>
                <div className="lead-head">
                  <div><b>{c.name}</b><small>{c.phone ?? "Sem telefone"}</small></div>
                  {c.needs_attention ? <button className="btn light" onClick={() => act(api.update(c.id, { needs_attention: false }))}><BellRing size={16} />Precisa de você</button> : null}
                </div>
                <label>Estado
                  <select value={c.stage} onChange={(e) => act(api.update(c.id, { stage: e.target.value, needs_attention: false }))}>
                    {order.map((s) => <option key={s} value={s}>{STAGES[s]}</option>)}
                  </select>
                </label>
                <label>Orçamento / observações
                  <input defaultValue={c.budget_note ?? ""} placeholder="Ex.: cliente tem R$ 800" onBlur={(e) => e.target.value !== (c.budget_note ?? "") && act(api.update(c.id, { budget_note: e.target.value }))} />
                </label>
              </div>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
