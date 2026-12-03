import { useCallback, useEffect, useState } from "react";
import { Trash2, Phone, Search, UserPlus, X } from "lucide-react";
import { api, type Company } from "../api";

const SITE = {
  sem_site: { label: "Sem site identificado", cls: "none" },
  com_site: { label: "Site identificado", cls: "yes" },
  nao_verificado: { label: "Não foi possível verificar", cls: "unk" },
} as const;

export default function Companies({ searchId, clearSearch }: { searchId: number | null; clearSearch: () => void }) {
  const [rows, setRows] = useState<Company[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const load = useCallback(() => {
    setLoading(true); setError("");
    api.companies({ q, searchId: searchId ?? undefined }).then(setRows).catch((e: Error) => setError(e.message)).finally(() => setLoading(false));
  }, [q, searchId]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  const act = (fn: () => Promise<unknown>) => fn().then(load).catch((e: Error) => setError(e.message));
  const allSelected = rows.length > 0 && rows.every((r) => r.selected);
  const nSelected = rows.filter((r) => r.selected).length;

  const save = () =>
    api.saveSelected().then((r) => { setInfo(r.saved ? `${r.saved} empresa(s) salva(s) como potenciais clientes. Elas já aparecem em Atendimento.` : "Nenhuma empresa nova para salvar."); load(); })
      .catch((e: Error) => setError(e.message));

  return (
    <>
      {searchId && <div className="chip">Mostrando uma pesquisa específica <button className="icon" aria-label="Limpar filtro" onClick={clearSearch}><X size={14} /></button></div>}
      <div className="toolbar">
        <label className="search"><Search size={16} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nome, categoria ou endereço" />
        </label>
        <button className="btn" disabled={!rows.length} onClick={() => act(() => api.selectAll(!allSelected))}>{allSelected ? "Desmarcar todas" : "Selecionar todas"}</button>
        <button className="btn light" disabled={!nSelected} onClick={save}><UserPlus size={16} />Salvar {nSelected || ""} como cliente{nSelected === 1 ? "" : "s"}</button>
      </div>
      {info && <div className="panel ok">{info}</div>}
      {error && <div className="error"><p>{error}</p></div>}
      {loading ? <div className="loading"><span className="spinner" />Carregando empresas…</div>
        : rows.length === 0 ? (
          <div className="empty"><h2>Nenhuma empresa na lista</h2>
            <p>{q ? "Nada encontrado para essa busca." : "Faça uma pesquisa em “Pesquisar empresas” para trazer empresas reais do Google Places."}</p></div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th></th><th>Empresa</th><th>Nota</th><th>Telefone</th><th>Site</th><th></th></tr></thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id}>
                    <td><input type="checkbox" aria-label={`Selecionar ${c.name}`} checked={!!c.selected} onChange={(e) => act(() => api.select(c.id, e.target.checked))} /></td>
                    <td><b>{c.name}</b>{c.saved_as_lead ? <span className="tag yes mini">cliente</span> : null}
                      <small>{[c.category, c.address].filter(Boolean).join(" • ")}</small></td>
                    <td>{c.rating ?? "—"}{c.reviews != null && <small>{c.reviews} avaliações</small>}</td>
                    <td>{c.phone ? <span className="tel"><Phone size={14} />{c.phone}</span> : "—"}</td>
                    <td><span className={`tag ${SITE[c.site_status].cls}`}>{SITE[c.site_status].label}</span>
                      {c.website && <small><a href={c.website} target="_blank" rel="noreferrer">{c.website.replace(/^https?:\/\//, "").slice(0, 28)}</a></small>}</td>
                    <td><button className="icon" aria-label={`Excluir ${c.name}`} onClick={() => confirm(`Excluir "${c.name}" da lista?`) && act(() => api.remove(c.id))}><Trash2 size={16} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
    </>
  );
}
