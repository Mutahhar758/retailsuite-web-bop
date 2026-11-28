import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useNavigate } from 'react-router-dom';
import { Key, Copy, Check, Loader2 } from 'lucide-react';

import { slugifyAccountCode } from '@/types/tenant';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';

const tenantFormSchema = z
  .object({
    name: z.string().trim().min(1, 'Business name is required').max(256),
    identifier: z
      .string()
      .trim()
      .min(2, 'Account code must be at least 2 characters')
      .max(64)
      .regex(
        /^[a-z0-9_-]+$/,
        'Use only lowercase letters, numbers, hyphens, or underscores (e.g. al-madina-mart)'
      ),
    adminEmail: z
      .string()
      .trim()
      .email('Please enter a valid email address')
      .optional()
      .or(z.literal('')),
    dbProvider: z.string().min(1, 'Database provider is required'),
    industryType: z.enum(['general', 'wanda', 'mobile', 'normal']),
    businessSubType: z.string().optional(),
    validFrom: z.string().optional(),
    validUntil: z.string().optional(),
  })
  .refine(
    (data) => {
      if (data.validFrom && data.validUntil) {
        return new Date(data.validUntil) > new Date(data.validFrom);
      }
      return true;
    },
    {
      message: 'Expiry date must be after the start date',
      path: ['validUntil'],
    }
  );

export type TenantFormValues = z.infer<typeof tenantFormSchema>;

interface TenantFormProps {
  initialValues?: {
    id?: string;
    identifier?: string;
    name?: string;
    adminEmail?: string | null;
    dbProvider?: string | null;
    industryType?: string | null;
    businessSubType?: string | null;
    hasVariablePackFeature?: boolean;
    hasMobileShopFeature?: boolean;
    validFrom?: string;
    validUntil?: string | null;
    licenseKey?: string | null;
  };
  onSubmit: (data: TenantFormValues) => void;
  isSubmitting?: boolean;
  isEdit?: boolean;
  errorMessage?: string | null;
}

export function TenantForm({
  initialValues,
  onSubmit,
  isSubmitting,
  isEdit = false,
  errorMessage,
}: TenantFormProps) {
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  const [codeEditedManually, setCodeEditedManually] = useState(isEdit);

  const rawIndustry =
    initialValues?.industryType ||
    (initialValues?.hasVariablePackFeature
      ? 'wanda'
      : initialValues?.hasMobileShopFeature
      ? 'mobile'
      : 'general');
  const defaultIndustry: 'general' | 'wanda' | 'mobile' =
    rawIndustry === 'wanda' ? 'wanda' : rawIndustry === 'mobile' ? 'mobile' : 'general';

  const defaultSubCategory = initialValues?.businessSubType || 'general_store';

  const form = useForm<TenantFormValues>({
    resolver: zodResolver(tenantFormSchema),
    defaultValues: {
      name: initialValues?.name || '',
      identifier: initialValues?.identifier || '',
      adminEmail: initialValues?.adminEmail || '',
      dbProvider: initialValues?.dbProvider || 'postgresql',
      industryType: defaultIndustry,
      businessSubType: defaultSubCategory,
      validFrom: initialValues?.validFrom ? initialValues.validFrom.split('T')[0] : '',
      validUntil: initialValues?.validUntil ? initialValues.validUntil.split('T')[0] : '',
    },
  });

  const selectedIndustry = useWatch({
    control: form.control,
    name: 'industryType',
  });

  const handleCopyKey = () => {
    if (!initialValues?.licenseKey) return;
    navigator.clipboard.writeText(initialValues.licenseKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFormSubmit = (data: TenantFormValues) => {
    const normalizedIndustry = data.industryType === 'normal' ? 'general' : data.industryType;
    const subCategory =
      normalizedIndustry === 'general' ? data.businessSubType || 'general_store' : undefined;

    onSubmit({
      ...data,
      industryType: normalizedIndustry,
      businessSubType: subCategory,
    });
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-6">
        {errorMessage && (
          <div
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            {errorMessage}
          </div>
        )}

        {isEdit && initialValues?.licenseKey && (
          <div className="rounded-lg border border-primary/25 bg-primary/5 p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Key className="w-4 h-4 text-primary" />
                <span className="text-sm font-semibold text-primary">License Key</span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-xs bg-background"
                onClick={handleCopyKey}
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-600 font-medium">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Key</span>
                  </>
                )}
              </Button>
            </div>
            <div className="p-2.5 rounded-md bg-background border font-mono text-xs break-all select-all text-foreground">
              {initialValues.licenseKey}
            </div>
            <p className="text-xs text-muted-foreground">
              Share this key with the business so they can connect their RetailSuite app.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem className="md:col-span-2">
                <FormLabel>Business Name</FormLabel>
                <FormControl>
                  <Input
                    placeholder="e.g. Al-Madina Super Mart"
                    {...field}
                    onChange={(e) => {
                      field.onChange(e);
                      if (!isEdit && !codeEditedManually) {
                        form.setValue('identifier', slugifyAccountCode(e.target.value), {
                          shouldValidate: false,
                        });
                      }
                    }}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="identifier"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Account Code</FormLabel>
                <FormControl>
                  <Input
                    placeholder="e.g. al-madina-mart"
                    disabled={isEdit}
                    {...field}
                    onChange={(e) => {
                      setCodeEditedManually(true);
                      field.onChange(e.target.value.toLowerCase());
                    }}
                  />
                </FormControl>
                <p className="text-xs text-muted-foreground">
                  {isEdit
                    ? 'Account code is permanent and cannot be changed.'
                    : 'Auto-filled from business name. Lowercase letters, numbers, hyphens, or underscores.'}
                </p>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="adminEmail"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Contact Email (Optional)</FormLabel>
                <FormControl>
                  <Input type="email" placeholder="owner@retailbusiness.com" {...field} />
                </FormControl>
                <p className="text-xs text-muted-foreground">
                  Used when sending welcome details and setup links.
                </p>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="industryType"
            render={({ field }) => (
              <FormItem className="md:col-span-2">
                <div className="flex items-center justify-between">
                  <FormLabel>Industry / Business Type</FormLabel>
                  {isEdit && (
                    <span className="text-xs bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded">
                      Locked after creation
                    </span>
                  )}
                </div>
                <FormControl>
                  <select
                    disabled={isEdit}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    {...field}
                  >
                    <option value="general">General Retail</option>
                    <option value="wanda">Wanda (Grain / Feed Merchant & Feed Milling)</option>
                    <option value="mobile">
                      Mobile & Electronics (Smartphones, IMEI & Repair Jobs)
                    </option>
                  </select>
                </FormControl>
                <p className="text-xs text-muted-foreground">
                  {isEdit ? (
                    'Industry type cannot be changed for an existing tenant to maintain catalog and ledger integrity.'
                  ) : (
                    <>
                      {(field.value === 'general' || field.value === 'normal') &&
                        'Standard retail business workflow with dynamic catalog seeding for brands, categories, and products.'}
                      {field.value === 'wanda' &&
                        'Grain & feed merchant workflow with auto bag-rate synchronization, weight per Kg, and seeded cattle/poultry feed brands.'}
                      {field.value === 'mobile' &&
                        'Electronics & mobile device workflow with IMEI tracking, seeded smartphone brands (Apple, Samsung, etc.), accessories, and repair services.'}
                    </>
                  )}
                </p>
                <FormMessage />
              </FormItem>
            )}
          />

          {(selectedIndustry === 'general' || selectedIndustry === 'normal') && (
            <FormField
              control={form.control}
              name="businessSubType"
              render={({ field }) => (
                <FormItem className="md:col-span-2 rounded-lg border bg-muted/20 p-4">
                  <div className="flex items-center justify-between">
                    <FormLabel className="font-semibold">General Industry Sub-Category</FormLabel>
                    {isEdit && (
                      <span className="text-xs bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded">
                        Locked after creation
                      </span>
                    )}
                  </div>
                  <FormControl>
                    <select
                      disabled={isEdit}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                      {...field}
                    >
                      <option value="general_store">
                        General Store / Mart (FMCG, Groceries, Staples & Provisions)
                      </option>
                      <option value="bakery">
                        Bakery (Breads, Cakes, Pastries, Sweets & Savouries)
                      </option>
                      <option value="milkshop">
                        Milk Shop (Fresh Dairy, Milk, Yogurt, Ghee, Butter & Eggs)
                      </option>
                    </select>
                  </FormControl>
                  <div className="text-xs text-muted-foreground mt-2 space-y-1">
                    {isEdit ? (
                      <p>
                        Sub-category and seeded catalog profile cannot be changed after tenant
                        creation.
                      </p>
                    ) : (
                      <>
                        <p className="font-medium text-foreground">Dynamic Seeding on Creation:</p>
                        {field.value === 'bakery' && (
                          <p>
                            Seeds Brands (Dawn, Gourmet, In-House), Categories (Breads, Cakes,
                            Pastries, Biscuits, Mithai), and ready-to-sell bakery products.
                          </p>
                        )}
                        {field.value === 'milkshop' && (
                          <p>
                            Seeds Brands (Pure Dairy, Nestle, Olper&apos;s), Categories (Fresh Milk,
                            Desi Ghee, Khoya, Eggs), and dairy products with Litre &amp; Kg units.
                          </p>
                        )}
                        {(!field.value || field.value === 'general_store' || field.value === 'mart') && (
                          <p>
                            Seeds Brands (National, Shan, Unilever, Dalda, Tapal), Categories
                            (Grocery, Spices, Oil, Beverages), and retail products with Barcodes.
                          </p>
                        )}
                      </>
                    )}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}

          <FormField
            control={form.control}
            name="validFrom"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Start Date (Optional)</FormLabel>
                <FormControl>
                  <Input type="date" {...field} />
                </FormControl>
                <p className="text-xs text-muted-foreground">Defaults to today if left blank.</p>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="validUntil"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Expiry Date (Optional)</FormLabel>
                <FormControl>
                  <Input type="date" {...field} />
                </FormControl>
                <p className="text-xs text-muted-foreground">
                  Leave blank if this account has no expiry date.
                </p>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="dbProvider"
            render={({ field }) => (
              <FormItem className="md:col-span-2">
                <div className="flex items-center justify-between">
                  <FormLabel>Database Provider</FormLabel>
                  {isEdit && (
                    <span className="text-xs bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded">
                      Locked after creation
                    </span>
                  )}
                </div>
                <FormControl>
                  <select
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    disabled={isEdit}
                    {...field}
                  >
                    <option value="postgresql">PostgreSQL</option>
                    <option value="mssql">SQL Server</option>
                  </select>
                </FormControl>
                {isEdit && (
                  <p className="text-xs text-muted-foreground">
                    Database provider is fixed at creation time and cannot be modified.
                  </p>
                )}
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate('/tenants')}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {isEdit ? 'Saving Changes...' : 'Creating Tenant...'}
              </>
            ) : isEdit ? (
              'Save Changes'
            ) : (
              'Create Tenant'
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
}
