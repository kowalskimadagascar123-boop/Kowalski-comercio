export interface Stats {
  totalFound: number;
  withoutSite: number;
  selected: number;
  contacted: number;
  interested: number;
  negotiating: number;
  closed: number;
}

export interface Company {
  id: number;
  place_id: string;
  name: string;
  category: string | null;
  rating: number | null;
  reviews: number | null;
  phone: string | null;
  address: string | null;
  website: string | null;
  site_status: "sem_site" | "com_site" | "nao_verificado";
  selected: number;
  stage: string;
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    });
  } catch {
    throw new Error("Não foi possível conectar ao servidor. Verifique se o backend está rodando.");
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Erro ${res.status}`);
  }
  return res.json();
}

export const api = {
  stats: () => request<Stats>("/api/dashboard"),
  companies: (q = "") => request<Company[]>(`/api/companies?q=${encodeURIComponent(q)}`),
  select: (id: number, selected: boolean) =>
    request(`/api/companies/${id}/select`, { method: "PATCH", body: JSON.stringify({ selected }) }),
  selectAll: (selected: boolean) =>
    request("/api/companies/select-all", { method: "POST", body: JSON.stringify({ selected }) }),
  remove: (id: number) => request(`/api/companies/${id}`, { method: "DELETE" }),
};
