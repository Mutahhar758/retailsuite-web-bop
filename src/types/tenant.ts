export interface Tenant {
  id: string;
  identifier: string;
  name: string;
  dbProvider?: string | null;
  adminEmail: string | null;
  licenseKey?: string | null;
  isActive: boolean;
  industryType?: string | null;
  businessSubType?: string | null;
  hasVariablePackFeature?: boolean;
  hasMobileShopFeature?: boolean;
  validFrom: string;
  validUntil: string | null;
}

export interface CreateTenantResponse {
  id: string;
  licenseKey: string;
}

export function slugifyAccountCode(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export function getTenantTypeBadge(tenant: Pick<Tenant, 'industryType' | 'businessSubType' | 'hasMobileShopFeature' | 'hasVariablePackFeature'>): {
  label: string;
  className: string;
} {
  const industry =
    tenant.industryType ||
    (tenant.hasMobileShopFeature
      ? 'mobile'
      : tenant.hasVariablePackFeature
      ? 'wanda'
      : 'general');
  const sub = tenant.businessSubType;

  if (industry === 'mobile' || tenant.hasMobileShopFeature) {
    return { label: 'Mobile & Repairs', className: 'bg-purple-100 text-purple-700' };
  }
  if (industry === 'wanda' || tenant.hasVariablePackFeature) {
    return { label: 'Wanda (Feed/Grain)', className: 'bg-amber-100 text-amber-700' };
  }
  if (sub === 'bakery') {
    return { label: 'Bakery', className: 'bg-orange-100 text-orange-700' };
  }
  if (sub === 'milkshop') {
    return { label: 'Milk Shop', className: 'bg-sky-100 text-sky-700' };
  }
  return { label: 'General Mart', className: 'bg-emerald-100 text-emerald-700' };
}
