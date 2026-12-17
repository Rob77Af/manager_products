# White-Label Architecture Guide (`manager_products`)

## Phase 1 — Zero-DB / Zero-Backend White-Label (Active)

All UI branding strings and metadata are centralized in `src/lib/brand-config.ts` (`BRAND_CONFIG`) and driven by `NEXT_PUBLIC_BRAND_*` environment variables. No database tables, Vercel project splits, or API contract changes are required.

### Environment Variables
Set these in Vercel Environment Variables (or `.env.local`) for each white-label deployment:

- `NEXT_PUBLIC_BRAND_NAME`: Product display name (default: `"Manager Products"`)
- `NEXT_PUBLIC_BRAND_SHORT_NAME`: Compact label/monogram (default: `"MP"`)
- `NEXT_PUBLIC_BRAND_TAGLINE`: Subtitle shown under the brand mark (default: `"Admin & API Hub"`)
- `NEXT_PUBLIC_BRAND_DESCRIPTION`: HTML `<meta name="description">` copy
- `NEXT_PUBLIC_BRAND_ACCENT_HEX`: Primary brand accent color hex (default: `"#4f46e5"`)
- `NEXT_PUBLIC_BRAND_LOGO_URL`: Optional custom logo URL (`https://...` or `/logo.svg`) replacing the default server icon

### Files Wired to `BRAND_CONFIG`
- `src/app/layout.tsx` (HTML title & metadata)
- `src/components/layout/sidebar.tsx` (desktop sidebar & mobile header brand)
- `src/app/login/page.tsx` (login card header)
- `src/app/(dashboard)/page.tsx` (empty-state welcome title)
- `src/components/api-keys/api-keys-manager.tsx` (API key integration copy)

## Phase 2 — Optional Multi-Tenant Upgrade (Future, Only When Needed)
If you later host multiple client brands from a single deployment instead of separate Vercel projects:
1. Add a `tenants` table (`id`, `slug`, `brand_name`, `brand_tagline`, `accent_hex`, `logo_url`, `custom_domain`).
2. Resolve tenant by request `Host` header in `middleware.ts` / `getActiveProjectContext()`.
3. Scope `projects.tenant_id` and `admin_users` per tenant.
