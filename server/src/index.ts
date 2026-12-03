import "dotenv/config";
import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import path from "node:path";
import fs from "node:fs";
import { all, count, db, get, run, STAGES } from "./db.js";
import { CATEGORIES, searchPlaces } from "./places.js";

const app = express();
app.use(cors());
app.use(express.json());

interface Company {
  id: number; name: string; stage: string; qual_step: number; phone_intl: string | null;
}
const fail = (res: Response, code: number, msg: string) => res.status(code).json({ error: msg });
const findCompany = (id: string) => get<Company>("SELECT * FROM companies WHERE id=?", id);

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.get("/api/config", (_req, res) =>
  res.json({ placesConfigured: !!process.env.GOOGLE_PLACES_API_KEY, categories: CATEGORIES })
);

app.get("/api/dashboard", (_req, res) => {
  res.json({
    totalFound: count("SELECT COUNT(*) n FROM companies"),
    withoutSite: count("SELECT COUNT(*) n FROM companies WHERE site_status='sem_site'"),
    selected: count("SELECT COUNT(*) n FROM companies WHERE selected=1 OR saved_as_lead=1"),
    contacted: count("SELECT COUNT(DISTINCT company_id) n FROM messages WHERE direction='enviada'"),
    interested: count("SELECT COUNT(*) n FROM companies WHERE stage IN ('interessado','orcamento_informado')"),
    negotiating: count("SELECT COUNT(*) n FROM companies WHERE stage='em_negociacao'"),
    closed: count("SELECT COUNT(*) n FROM companies WHERE stage='venda_fechada'"),
    attention: count("SELECT COUNT(*) n FROM companies WHERE needs_attention=1"),
  });
});

// ---------- Pesquisa ----------
app.post("/api/search", async (req, res) => {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) return fail(res, 400, "Chave da Google Places API não configurada. Preencha GOOGLE_PLACES_API_KEY em server/.env e reinicie.");
  const b = req.body ?? {};
  const region = String(b.region ?? "").trim();
  const category = String(b.category ?? "todas");
  const maxRating = Number(b.maxRating ?? 3.5);
  const limit = Math.min(Math.max(Math.floor(Number(b.limit ?? 20)), 1), 60);
  const prioritizeNoSite = b.prioritizeNoSite !== false;
  if (!region) return fail(res, 400, "Informe a região da pesquisa (cidade, estado ou local).");
  if (category !== "todas" && !CATEGORIES[category]) return fail(res, 400, "Categoria inválida.");
  if (!(maxRating >= 1 && maxRating <= 5)) return fail(res, 400, "A nota máxima deve ficar entre 1 e 5.");
  try {
    const found = await searchPlaces(key, { category, region, maxRating, limit, prioritizeNoSite });
    const s = run(
      "INSERT INTO searches (category, region, max_rating, result_limit, prioritize_no_site, found_count) VALUES (?,?,?,?,?,?)",
      category, region, maxRating, limit, prioritizeNoSite ? 1 : 0, found.length
    );
    const searchId = Number(s.lastInsertRowid);
    let added = 0;
    for (const f of found) {
      const r = run(
        `INSERT OR IGNORE INTO companies (place_id, search_id, name, category, rating, reviews, phone, phone_intl, address, website, site_status)
         VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
        f.placeId, searchId, f.name, f.category, f.rating, f.reviews, f.phone, f.phoneIntl, f.address, f.website, f.siteStatus
      );
      added += Number(r.changes);
    }
    run("UPDATE searches SET new_count=? WHERE id=?", added, searchId);
    res.json({ searchId, found: found.length, added, duplicates: found.length - added });
  } catch (e) {
    fail(res, 502, e instanceof Error ? e.message : "Falha na pesquisa.");
  }
});

app.get("/api/searches", (_req, res) =>
  res.json(all("SELECT * FROM searches ORDER BY id DESC LIMIT 50"))
);
app.delete("/api/searches/:id", (req, res) => {
  const r = run("DELETE FROM searches WHERE id=?", req.params.id);
  if (!r.changes) return fail(res, 404, "Pesquisa não encontrada.");
  res.json({ ok: true });
});

// ---------- Empresas ----------
app.get("/api/companies", (req, res) => {
  const q = String(req.query.q ?? "").trim();
  const like = `%${q}%`;
  const searchId = req.query.searchId ? Number(req.query.searchId) : 0;
  const leadOnly = req.query.lead === "1" ? 1 : 0;
  res.json(
    all(
      `SELECT * FROM companies
       WHERE (? = '' OR name LIKE ? OR category LIKE ? OR address LIKE ?)
         AND (? = 0 OR search_id = ?)
         AND (? = 0 OR saved_as_lead = 1)
       ORDER BY CASE site_status WHEN 'sem_site' THEN 0 WHEN 'com_site' THEN 1 ELSE 2 END, rating ASC, id DESC`,
      q, like, like, like, searchId, searchId, leadOnly
    )
  );
});

app.patch("/api/companies/:id/select", (req, res) => {
  const r = run("UPDATE companies SET selected=? WHERE id=?", req.body?.selected ? 1 : 0, req.params.id);
  if (!r.changes) return fail(res, 404, "Empresa não encontrada.");
  res.json({ ok: true });
});
app.post("/api/companies/select-all", (req, res) => {
  run("UPDATE companies SET selected=?", req.body?.selected ? 1 : 0);
  res.json({ ok: true });
});
app.post("/api/companies/save-selected", (_req, res) => {
  const r = run("UPDATE companies SET saved_as_lead=1 WHERE selected=1 AND saved_as_lead=0");
  res.json({ saved: Number(r.changes) });
});
app.delete("/api/companies/:id", (req, res) => {
  const r = run("DELETE FROM companies WHERE id=?", req.params.id);
  if (!r.changes) return fail(res, 404, "Empresa não encontrada.");
  res.json({ ok: true });
});

// Atualização de estado, orçamento e alerta
app.patch("/api/companies/:id", (req, res) => {
  const c = findCompany(req.params.id);
  if (!c) return fail(res, 404, "Empresa não encontrada.");
  const b = req.body ?? {};
  if (b.stage !== undefined) {
    if (!(STAGES as readonly string[]).includes(b.stage)) return fail(res, 400, "Estado inválido.");
    run("UPDATE companies SET stage=? WHERE id=?", b.stage, c.id);
  }
  if (b.budget_note !== undefined) run("UPDATE companies SET budget_note=? WHERE id=?", String(b.budget_note).slice(0, 500), c.id);
  if (b.needs_attention !== undefined) run("UPDATE companies SET needs_attention=? WHERE id=?", b.needs_attention ? 1 : 0, c.id);
  res.json({ ok: true });
});

// ---------- Atendimento (WhatsApp manual) ----------
app.get("/api/companies/:id/messages", (req, res) =>
  res.json(all("SELECT * FROM messages WHERE company_id=? ORDER BY id", req.params.id))
);

// Registra uma mensagem que o administrador JÁ enviou manualmente pelo WhatsApp
app.post("/api/companies/:id/messages", (req, res) => {
  const c = findCompany(req.params.id);
  if (!c) return fail(res, 404, "Empresa não encontrada.");
  const body = String(req.body?.body ?? "").trim();
  if (!body) return fail(res, 400, "A mensagem está vazia.");
  if (c.stage === "nao_deseja_contato") return fail(res, 400, "Esta empresa pediu para não receber novos contatos.");
  run("INSERT INTO messages (company_id, direction, body) VALUES (?,?,?)", c.id, "enviada", body);
  if (c.stage === "novo_contato") run("UPDATE companies SET stage='aguardando_resposta' WHERE id=?", c.id);
  res.json({ ok: true });
});

const REPLIES: Record<string, string> = {
  has_site: "Já possuem site",
  no_site: "Não possuem site",
  interested: "Demonstraram interesse",
  not_interested: "Sem interesse",
  no_contact: "Pediu para não receber novos contatos",
};

// Sequência: site? -> interesse? -> orçamento? -> para e avisa o administrador
app.post("/api/companies/:id/reply", (req, res) => {
  const c = findCompany(req.params.id);
  if (!c) return fail(res, 404, "Empresa não encontrada.");
  const action = String(req.body?.action ?? "");
  const text = String(req.body?.text ?? "").trim().slice(0, 500);
  let body = REPLIES[action];
  switch (action) {
    case "has_site":
      run("UPDATE companies SET stage='recusou', site_status='com_site' WHERE id=?", c.id); break;
    case "no_site":
      run("UPDATE companies SET qual_step=1 WHERE id=?", c.id); break;
    case "interested":
      run("UPDATE companies SET stage='interessado', qual_step=2 WHERE id=?", c.id); break;
    case "not_interested":
      run("UPDATE companies SET stage='recusou' WHERE id=?", c.id); break;
    case "no_contact":
      run("UPDATE companies SET stage='nao_deseja_contato' WHERE id=?", c.id); break;
    case "budget":
      if (!text) return fail(res, 400, "Informe o valor que o cliente disse ter disponível.");
      body = `Orçamento informado: ${text}`;
      run("UPDATE companies SET stage='orcamento_informado', qual_step=3, budget_note=?, needs_attention=1 WHERE id=?", text, c.id);
      break;
    default:
      return fail(res, 400, "Ação inválida.");
  }
  run("INSERT INTO messages (company_id, direction, body) VALUES (?,?,?)", c.id, "recebida", text && action !== "budget" ? `${body} — ${text}` : body);
  res.json({ ok: true });
});

// ---------- Configurações ----------
const DEFAULTS: Record<string, string> = {
  seller_name: "", default_region: "", default_category: "todas",
  default_max_rating: "3.5", default_limit: "20", default_prioritize: "1",
};
app.get("/api/settings", (_req, res) => {
  const out = { ...DEFAULTS };
  for (const r of all<{ key: string; value: string }>("SELECT key, value FROM settings")) out[r.key] = r.value;
  res.json(out);
});
app.put("/api/settings", (req, res) => {
  const b = req.body ?? {};
  const rating = Number(b.default_max_rating ?? 3.5);
  const limit = Number(b.default_limit ?? 20);
  if (!(rating >= 1 && rating <= 5)) return fail(res, 400, "A nota máxima deve ficar entre 1 e 5.");
  if (!(limit >= 1 && limit <= 60)) return fail(res, 400, "A quantidade deve ficar entre 1 e 60.");
  if (b.default_category && b.default_category !== "todas" && !CATEGORIES[b.default_category])
    return fail(res, 400, "Categoria inválida.");
  for (const k of Object.keys(DEFAULTS)) {
    if (b[k] === undefined) continue;
    run("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", k, String(b[k]).slice(0, 200));
  }
  res.json({ ok: true });
});

const webDist = path.resolve(process.cwd(), "../client/dist");
if (fs.existsSync(webDist)) {
  app.use(express.static(webDist));
  app.get("*", (_req, res) => res.sendFile(path.join(webDist, "index.html")));
}

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  res.status(500).json({ error: "Erro interno do servidor." });
});

const port = Number(process.env.PORT ?? 3001);
app.listen(port, () => console.log(`Kowalski Prospect API em http://localhost:${port}`));
