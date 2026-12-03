// Google Places API (New) - Text Search. A chave fica só no backend.
export const CATEGORIES: Record<string, string> = {
  restaurantes: "restaurantes",
  barbearias: "barbearias",
  lanchonetes: "lanchonetes",
  oficinas: "oficinas mecânicas",
  clinicas: "clínicas",
  lojas: "lojas",
  servicos: "prestadores de serviços",
};

export interface Found {
  placeId: string;
  name: string;
  category: string | null;
  rating: number;
  reviews: number | null;
  phone: string | null;
  phoneIntl: string | null;
  address: string | null;
  website: string | null;
  siteStatus: "sem_site" | "com_site";
}

export interface SearchParams {
  category: string;
  region: string;
  maxRating: number;
  limit: number;
  prioritizeNoSite: boolean;
}

const URL = "https://places.googleapis.com/v1/places:searchText";
const FIELDS = [
  "places.id", "places.displayName", "places.formattedAddress", "places.nationalPhoneNumber",
  "places.internationalPhoneNumber", "places.rating", "places.userRatingCount",
  "places.websiteUri", "places.primaryTypeDisplayName", "nextPageToken",
].join(",");

// Perfil de rede social não conta como site próprio
const SOCIAL = /(facebook|instagram|linktr\.ee|wa\.me|whatsapp|tiktok|ifood|linkedin)\./i;

interface RawPlace {
  id: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  nationalPhoneNumber?: string;
  internationalPhoneNumber?: string;
  rating?: number;
  userRatingCount?: number;
  websiteUri?: string;
  primaryTypeDisplayName?: { text?: string };
}

export function toFound(p: RawPlace): Found | null {
  if (!p.id || !p.displayName?.text || typeof p.rating !== "number") return null;
  const website = p.websiteUri ?? null;
  return {
    placeId: p.id,
    name: p.displayName.text,
    category: p.primaryTypeDisplayName?.text ?? null,
    rating: p.rating,
    reviews: p.userRatingCount ?? null,
    phone: p.nationalPhoneNumber ?? null,
    phoneIntl: p.internationalPhoneNumber ?? null,
    address: p.formattedAddress ?? null,
    website,
    siteStatus: website && !SOCIAL.test(website) ? "com_site" : "sem_site",
  };
}

async function fetchPage(key: string, textQuery: string, pageToken?: string) {
  const res = await fetch(URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key, "X-Goog-FieldMask": FIELDS },
    body: JSON.stringify({
      textQuery,
      pageSize: 20,
      languageCode: "pt-BR",
      regionCode: process.env.PLACES_REGION_CODE || "BR",
      ...(pageToken ? { pageToken } : {}),
    }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    places?: RawPlace[];
    nextPageToken?: string;
    error?: { message?: string };
  };
  if (!res.ok) throw new Error(`Google Places: ${data.error?.message ?? `erro ${res.status}`}`);
  return data;
}

export async function searchPlaces(key: string, s: SearchParams): Promise<Found[]> {
  const keys = s.category === "todas" ? Object.keys(CATEGORIES) : [s.category];
  const found = new Map<string, Found>();
  const enough = () => {
    const list = [...found.values()];
    return s.prioritizeNoSite
      ? list.filter((f) => f.siteStatus === "sem_site").length >= s.limit
      : list.length >= s.limit;
  };

  for (const k of keys) {
    const label = CATEGORIES[k];
    if (!label) throw new Error("Categoria inválida.");
    let token: string | undefined;
    for (let page = 0; page < 3; page++) {
      const data = await fetchPage(key, `${label} em ${s.region}`, token);
      for (const raw of data.places ?? []) {
        const f = toFound(raw);
        if (f && f.rating <= s.maxRating && !found.has(f.placeId)) found.set(f.placeId, f);
      }
      token = data.nextPageToken;
      if (!token || enough()) break;
    }
    if (enough()) break;
  }

  const list = [...found.values()];
  if (s.prioritizeNoSite) list.sort((a, b) => Number(a.siteStatus === "com_site") - Number(b.siteStatus === "com_site"));
  return list.slice(0, s.limit);
}
