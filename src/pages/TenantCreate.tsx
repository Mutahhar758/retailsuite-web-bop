import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Copy, Check, Share2 } from 'lucide-react';

import api, { getApiErrorMessage } from '@/lib/axios';
import type { CreateTenantResponse } from '@/types/tenant';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { TenantForm, type TenantFormValues } from '@/components/TenantForm';
import { TenantInviteModal, type TenantInviteData } from '@/components/TenantInviteModal';

export function TenantCreate() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [createdTenant, setCreatedTenant] = useState<TenantInviteData | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const createMutation = useMutation({
    mutationFn: async (values: TenantFormValues) => {
      setErrorMessage(null);
      const industryType = values.industryType === 'normal' ? 'general' : values.industryType;
      const payload = {
        id: values.identifier,
        identifier: values.identifier,
        name: values.name,
        adminEmail: values.adminEmail || undefined,
        dbProvider: values.dbProvider || 'postgresql',
        industryType,
        businessSubType: industryType === 'general' ? values.businessSubType || 'general_store' : undefined,
        hasVariablePackFeature: industryType === 'wanda',
        hasMobileShopFeature: industryType === 'mobile',
        validFrom: values.validFrom || undefined,
        validUntil: values.validUntil || undefined,
      };
      const response = await api.post('/tenants', payload);
      return {
        body: response.data?.body as CreateTenantResponse,
        values,
      };
    },
    onSuccess: ({ body, values }) => {
      queryClient.invalidateQueries({ queryKey: ['tenants'] });
      setCreatedTenant({
        id: body?.id || values.identifier,
        identifier: values.identifier,
        name: values.name,
        adminEmail: values.adminEmail || null,
        licenseKey: body?.licenseKey || null,
      });
    },
    onError: (error: unknown) => {
      setErrorMessage(getApiErrorMessage(error, 'Could not create tenant. Please try again.'));
    },
  });

  if (createdTenant) {
    return (
      <div className="max-w-xl mx-auto space-y-6">
        <Card>
          <CardHeader className="text-center space-y-2 pb-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <CardTitle className="text-2xl">Tenant Created!</CardTitle>
            <CardDescription>
              <strong>{createdTenant.name}</strong> is set up and ready to use RetailSuite.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {createdTenant.licenseKey && (
              <div className="rounded-lg border border-primary/25 bg-primary/5 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-primary uppercase tracking-wide">
                    License Key
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 gap-1 text-xs bg-background"
                    onClick={() => {
                      navigator.clipboard.writeText(createdTenant.licenseKey || '');
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }}
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy Key
                      </>
                    )}
                  </Button>
                </div>
                <div className="p-2.5 rounded bg-background border font-mono text-xs break-all select-all">
                  {createdTenant.licenseKey}
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3">
              <Button className="flex-1" onClick={() => setInviteOpen(true)}>
                <Share2 className="mr-2 h-4 w-4" />
                Send Welcome Invite
              </Button>
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => navigate('/tenants')}
              >
                Back to Tenants
              </Button>
            </div>
          </CardContent>
        </Card>

        <TenantInviteModal
          tenant={createdTenant}
          open={inviteOpen}
          onOpenChange={setInviteOpen}
        />
      </div>
    );
  }

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader className="flex flex-row items-center gap-3 space-y-0 pb-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate('/tenants')}
          aria-label="Back to tenants"
        >
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div>
          <CardTitle className="text-2xl font-bold">Add New Tenant</CardTitle>
          <CardDescription>
            Create a new RetailSuite business account. A license key will be generated
            automatically.
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <TenantForm
          onSubmit={(data) => createMutation.mutate(data)}
          isSubmitting={createMutation.isPending}
          errorMessage={errorMessage}
        />
      </CardContent>
    </Card>
  );
}
