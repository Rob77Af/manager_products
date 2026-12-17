/**
 * Centralized White-Label brand configuration driven by NEXT_PUBLIC_BRAND_* env vars.
 * Allows rebranding the admin UI and metadata without backend or Supabase schema changes.
 */
export interface BrandConfig {
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  accentHex: string;
  logoUrl: string | null;
}

function readEnv(value: string | undefined, fallback: string): string {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : fallback;
}

export const BRAND_CONFIG: BrandConfig = {
  name: readEnv(process.env.NEXT_PUBLIC_BRAND_NAME, "Manager Products"),
  shortName: readEnv(process.env.NEXT_PUBLIC_BRAND_SHORT_NAME, "MP"),
  tagline: readEnv(process.env.NEXT_PUBLIC_BRAND_TAGLINE, "Admin & API Hub"),
  description: readEnv(
    process.env.NEXT_PUBLIC_BRAND_DESCRIPTION,
    "Central de administração, roadmap, CMS e API para seus projetos."
  ),
  accentHex: readEnv(process.env.NEXT_PUBLIC_BRAND_ACCENT_HEX, "#4f46e5"),
  logoUrl: process.env.NEXT_PUBLIC_BRAND_LOGO_URL?.trim() || null,
};
