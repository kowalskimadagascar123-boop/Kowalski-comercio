import "dotenv/config";
import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import path from "node:path";
import fs from "node:fs";
import { db, STAGES } from "./db.js";

const app = express();
app.use(cors());
app.use(express.json());

const count = (sql: string) => (db.prepare(sql).get() as { n: number }).n;

app.get("/api/health", (_req, res) => res.json({ ok: true }));

app.get("/api/dashboard", (_req, res) => {
  res.json({
    totalFound: count("SELECT COUNT(*) n FROM companies"),
    withoutSite: count("SELECT COUNT(*) n FROM companies WHERE site_status='sem_site'"),
    selected: count("SELECT COUNT(*) n FROM companies WHERE selected=1"),
    contacted: count("SELECT COUNT(DISTINCT company_id) n FROM messages WHERE direction='enviada'"),
    interested: count("SELECT COUNT(*) n FROM companies WHERE stage IN ('interessado','orcamento_informado')"),
    negotiating: count("SELECT COUNT(*) n FROM companies WHERE stage='em_negociacao'"),
    closed: count("SELECT COUNT(*) n FROM companies WHERE stage='venda_fechada'"),
  });
});

// Sem site primeiro, depois site identificado, depois não verificado
app.get("/api/companies", (req, res) => {
  const q = String(req.query.q ?? "").trim();
  const like = `%${q}%`;
  const rows = db
    .prepare(
      `SELECT * FROM companies
       WHERE (? = '' OR name LIKE ? OR category LIKE ? OR address LIKE ?)
       ORDER BY CASE site_status WHEN 'sem_site' THEN 0 WHEN 'com_site' THEN 1 ELSE 2 END,
                rating ASC, id DESC`
    )
    .all(q, like, like, like);
  res.json(rows);
});

app.patch("/api/companies/:id/select", (req, res) => {
  const r = db.prepare("UPDATE companies SET selected=? WHERE id=?").run(req.body?.selected ? 1 : 0, req.params.id);
  if (!r.changes) return res.status(404).json({ error: "Empresa não encontrada." });
  res.json({ ok: true });
});

app.post("/api/companies/select-all", (req, res) => {
  db.prepare("UPDATE companies SET selected=?").run(req.body?.selected ? 1 : 0);
  res.json({ ok: true });
});

app.patch("/api/companies/:id/stage", (req, res) => {
  const stage = String(req.body?.stage ?? "");
  if (!(STAGES as readonly string[]).includes(stage)) return res.status(400).json({ error: "Estado inválido." });
  const r = db.prepare("UPDATE companies SET stage=? WHERE id=?").run(stage, req.params.id);
  if (!r.changes) return res.status(404).json({ error: "Empresa não encontrada." });
  res.json({ ok: true });
});

app.delete("/api/companies/:id", (req, res) => {
  const r = db.prepare("DELETE FROM companies WHERE id=?").run(req.params.id);
  if (!r.changes) return res.status(404).json({ error: "Empresa não encontrada." });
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
