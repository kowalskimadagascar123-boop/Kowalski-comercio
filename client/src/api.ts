export interface Stats {
  totalFound: number; withoutSite: number; selected: number; contacted: number;
  interested: number; negotiating: number; closed: number; attention: number;
}
export interface Company {
  id: number; place_id: string; search_id: number | null; name: string;
  category: string | null; rating: number | null; reviews: number | null;
  phone: string | null; phone_intl: string | null; address: string | null; website: string | null;
  site_status: "sem_site" | "com_site" | "nao_verificado";
  selected: number; saved_as_lead: number; stage: string; qual_step: number;
  budget_note: string | null; needs_attention: number;
}
export interface Search {
  id: number; category: string; region: string; max_rating: number; result_limit: number;
  prioritize_no_site: number; found_count: number; new_count: number; created_at: string;
}
export interface Message { id: number; direction: "enviada" | "recebida"; body: string; created_at: string }
export interface Config { placesConfigured: boolean; categories: Record<string, string> }
export type Settings = Record<
  "seller_name" | "default_region" | "default_category" | "default_max_rating" | "default_limit" | "default_prioritize",
  string
>;
export interface SearchResult { searchId: number; found: number; added: number; duplicates: number }

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
  } catch {
    throw new Error("Não foi possível conectar ao servidor. Verifique se o backend está rodando.");
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Erro ${res.status}`);
  }
  return res.json();
}
const send = (method: string, body?: unknown): RequestInit => ({ method, body: body === undefined ? undefined : JSON.stringify(body) });

export const api = {
  stats: () => request<Stats>("/api/dashboard"),
  config: () => request<Config>("/api/config"),
  settings: () => request<Settings>("/api/settings"),
  saveSettings: (s: Settings) => request("/api/settings", send("PUT", s)),
  search: (b: { category: string; region: string; maxRating: number; limit: number; prioritizeNoSite: boolean }) =>
    request<SearchResult>("/api/search", send("POST", b)),
  searches: () => request<Search[]>("/api/searches"),
  removeSearch: (id: number) => request(`/api/searches/${id}`, send("DELETE")),
  companies: (o: { q?: string; searchId?: number; lead?: boolean } = {}) =>
    request<Company[]>(`/api/companies?q=${encodeURIComponent(o.q ?? "")}&searchId=${o.searchId ?? ""}&lead=${o.lead ? 1 : 0}`),
  select: (id: number, selected: boolean) => request(`/api/companies/${id}/select`, send("PATCH", { selected })),
  selectAll: (selected: boolean) => request("/api/companies/select-all", send("POST", { selected })),
  saveSelected: () => request<{ saved: number }>("/api/companies/save-selected", send("POST")),
  remove: (id: number) => request(`/api/companies/${id}`, send("DELETE")),
  update: (id: number, b: Partial<Pick<Company, "stage" | "budget_note" | "needs_attention">>) =>
    request(`/api/companies/${id}`, send("PATCH", b)),
  messages: (id: number) => request<Message[]>(`/api/companies/${id}/messages`),
  logSent: (id: number, body: string) => request(`/api/companies/${id}/messages`, send("POST", { body })),
  reply: (id: number, action: string, text = "") => request(`/api/companies/${id}/reply`, send("POST", { action, text })),
};

export const STAGES: Record<string, string> = {
  novo_contato: "Novo contato",
  aguardando_resposta: "Aguardando resposta",
  interessado: "Interessado",
  orcamento_informado: "Orçamento informado",
  em_negociacao: "Em negociação",
  venda_fechada: "Venda fechada",
  recusou: "Recusou",
  nao_deseja_contato: "Não deseja receber novos contatos",
};
