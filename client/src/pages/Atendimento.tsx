import { useCallback, useEffect, useState } from "react";
import { MessageCircle, Check } from "lucide-react";
import { api, STAGES, type Company, type Message } from "../api";
import { buildMessage, waLink } from "../script";

function Card({ c, seller, reload, onError }: { c: Company; seller: string; reload: () => void; onError: (m: string) => void }) {
  const [draft, setDraft] = useState(buildMessage(c, seller));
  const [budget, setBudget] = useState("");
  const [hist, setHist] = useState<Message[] | null>(null);
  const [opened, setOpened] = useState(false);
  const done = (p: Promise<unknown>) => p.then(() => { setOpened(false); setHist(null); reload(); }).catch((e: Error) => onError(e.message));
  useEffect(() => setDraft(buildMessage(c, seller)), [c.qual_step, c.name, seller]);

  const blocked = ["recusou", "nao_deseja_contato", "venda_fechada"].includes(c.stage);
  const link = waLink(c, draft);
  const refuse = (
    <>
      <button className="btn ghost" onClick={() => done(api.reply(c.id, "not_interested"))}>Sem interesse</button>
      <button className="btn ghost" onClick={() => done(api.reply(c.id, "no_contact"))}>Pediu para não receber contatos</button>
    </>
  );

  return (
    <div className="panel lead">
      <div className="lead-head">
        <div><b>{c.name}</b><small>{c.phone ?? "Sem telefone"}</small></div>
        <span className="tag unk">{STAGES[c.stage]}</span>
      </div>
      {blocked ? <p className="hint">Atendimento encerrado para esta empresa.</p>
        : c.qual_step >= 3 ? (
          <p className="hint">Orçamento informado: <b>{c.budget_note}</b>. A sequência automática parou. Siga em <b>Negociações</b>.</p>
        ) : (
          <>
            <label className="msg">Mensagem (edite antes de enviar)
              <textarea rows={4} value={draft} onChange={(e) => setDraft(e.target.value)} />
            </label>
            <div className="actions">
              {link ? <a className="btn light" href={link} target="_blank" rel="noreferrer" onClick={() => setOpened(true)}><MessageCircle size={16} />Abrir no WhatsApp</a>
                : <span className="hint">Telefone indisponível para WhatsApp.</span>}
              <button className="btn" disabled={!draft.trim()} onClick={() => done(api.logSent(c.id, draft))}><Check size={16} />{opened ? "Já enviei, registrar" : "Registrar envio"}</button>
            </div>
            <p className="hint small">Você aprova e envia cada mensagem manualmente no WhatsApp. Telefones fixos podem não ter WhatsApp.</p>
            <div className="actions"><b className="small">Resposta do cliente:</b>
              {c.qual_step === 0 && (<>
                <button className="btn ghost" onClick={() => done(api.reply(c.id, "has_site"))}>Já têm site</button>
                <button className="btn ghost" onClick={() => done(api.reply(c.id, "no_site"))}>Não têm site</button></>)}
              {c.qual_step === 1 && <button className="btn ghost" onClick={() => done(api.reply(c.id, "interested"))}>Têm interesse</button>}
              {c.qual_step === 2 && (<>
                <input className="inline" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="Valor informado, ex.: R$ 800" />
                <button className="btn ghost" disabled={!budget.trim()} onClick={() => done(api.reply(c.id, "budget", budget))}>Registrar valor</button></>)}
              {refuse}
            </div>
          </>
        )}
      <button className="linkbtn" onClick={() => (hist ? setHist(null) : api.messages(c.id).then(setHist).catch((e: Error) => onError(e.message)))}>{hist ? "Ocultar histórico" : "Ver histórico"}</button>
      {hist && (hist.length === 0 ? <p className="hint small">Nenhuma mensagem registrada.</p> :
        <ul className="hist">{hist.map((m) => <li key={m.id} className={m.direction}><small>{m.direction === "enviada" ? "Enviada" : "Resposta"} • {m.created_at.slice(0, 16)}</small>{m.body}</li>)}</ul>)}
    </div>
  );
}

export default function Atendimento() {
  const [rows, setRows] = useState<Company[]>([]);
  const [seller, setSeller] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(() => {
    api.companies({ lead: true }).then(setRows).catch((e: Error) => setError(e.message)).finally(() => setLoading(false));
  }, []);
  useEffect(() => { load(); api.settings().then((s) => setSeller(s.seller_name)).catch(() => undefined); }, [load]);

  if (loading) return <div className="loading"><span className="spinner" />Carregando atendimento…</div>;
  return (
    <>
      {error && <div className="error"><p>{error}</p></div>}
      {rows.length === 0 ? (
        <div className="empty"><h2>Nenhum cliente para atender</h2><p>Em “Empresas”, marque as que deseja abordar e use “Salvar como cliente”.</p></div>
      ) : rows.map((c) => <Card key={c.id} c={c} seller={seller} reload={load} onError={setError} />)}
    </>
  );
}
