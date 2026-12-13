import "server-only";
import { headers } from "next/headers";

export interface Geo {
  country: string; // ISO code, e.g. "US"
  region: string | null; // e.g. "CA" (state for US visitors)
  city: string | null;
}

/** Visitor location from Vercel's edge headers. Null locally or off Vercel.
 *  Only coarse location is stored — never the IP address. */
export async function readGeo(): Promise<Geo | null> {
  const h = await headers();
  const country = h.get("x-vercel-ip-country");
  if (!country) return null;
  const decode = (v: string | null) => {
    if (!v) return null;
    try {
      return decodeURIComponent(v);
    } catch {
      return v;
    }
  };
  return {
    country: country.slice(0, 2).toUpperCase(),
    region: decode(h.get("x-vercel-ip-country-region"))?.slice(0, 16) ?? null,
    city: decode(h.get("x-vercel-ip-city"))?.slice(0, 80) ?? null,
  };
}
