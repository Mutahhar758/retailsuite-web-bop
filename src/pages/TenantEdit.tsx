import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2, Power, Share2, CheckCircle2 } from 'lucide-react';

import api, { getApiErrorMessage } from '@/lib/axios';
import type { Tenant } from '@/types/tenant';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { TenantForm, type TenantFormValues } from '@/components/TenantForm';
import { TenantInviteModal } from '@/components/TenantInviteModal';

export function TenantEdit() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);

  const { data: tenant, isLoading, error } = useQuery({
    queryKey: ['tenants', id],
    queryFn: async () => {
      const response = await api.get(`/tenants/${id}`);
      return response.data?.body as Tenant;
    },
    enabled: !!id,
  });

  const updateMutation = useMutation({
    mutationFn: async (values: TenantFormValues) => {
      setErrorMessage(null);
      const effectiveIndustry = tenant?.industryType ?? values.industryType;
      const payload = {
        id: tenant?.id || id,
        name: values.name,
        adminEmail: values.adminEmail || undefined,
        dbProvider: tenant?.dbProvider || values.dbProvider || 'postgresql',
        industryType: effectiveIndustry,
        businessSubType: tenant?.businessSubType ?? values.businessSubType,
        hasVariablePackFeature: effectiveIndustry === 'wanda',
        hasMobileShopFeature: effectiveIndustry === 'mobile',
        validFrom: values.validFrom || undefined,
        validUntil: values.validUntil || undefined,
      };
      const response = await api.put(`/tenants/${id}`, payload);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tenants'] });
      queryClient.invalidateQueries({ queryKey: ['tenants', id] });
      navigate('/tenants');
    },
    onError: (err: unknown) => {
      setErrorMessage(getApiErrorMessage(err, 'Could not save changes. Please try again.'));
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: async (activate: boolean) => {
      setErrorMessage(null);
      setStatusNotice(null);
      await api.post(`/tenants/${id}/${activate ? 'activate' : 'deactivate'}`);
      return activate;
    },
    onSuccess: (activate) => {
      queryClient.invalidateQueries({ queryKey: ['tenants'] });
      queryClient.invalidateQueries({ queryKey: ['tenants', id] });
      setStatusNotice(activate ? 'Account is now active.' : 'Account has been paused.');
    },
    onError: (err: unknown) => {
      setErrorMessage(getApiErrorMessage(err, 'Could not update account status.'));
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16 text-muted-foreground gap-2">
        <Loader2 className="h-5 w-5 animate-spin" />
        <span>Loading tenant details...</span>
      </div>
    );
  }

  if (error || !tenant) {
    return (
      <Card className="max-w-2xl mx-auto">
        <CardContent className="py-10 text-center space-y-3">
          <p className="text-destructive text-sm">Could not load this tenant.</p>
          <Button variant="outline" onClick={() => navigate('/tenants')}>
            Back to Tenants
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 space-y-0 pb-4">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate('/tenants')}
              aria-label="Back to tenants"
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div>
              <CardTitle className="text-xl sm:text-2xl font-bold">{tenant.name}</CardTitle>
              <CardDescription>
                Update business details, email, or subscription dates.
              </CardDescription>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={() => setInviteOpen(true)}>
            <Share2 className="w-4 h-4 mr-1.5" />
            Send Invite
          </Button>
        </CardHeader>

        <CardContent className="space-y-6">
          {statusNotice && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>{statusNotice}</span>
            </div>
          )}

          {/* Account Status Toggle */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border bg-muted/30 p-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold">Account Status</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                    tenant.isActive
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {tenant.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                {tenant.isActive
                  ? 'Users in this business can sign in normally.'
                  : 'Access is paused. Users cannot sign in until reactivated.'}
              </p>
            </div>
            <Button
              type="button"
              variant={tenant.isActive ? 'outline' : 'default'}
              size="sm"
              disabled={toggleStatusMutation.isPending}
              onClick={() => toggleStatusMutation.mutate(!tenant.isActive)}
              className={
                tenant.isActive
                  ? 'border-destructive/40 text-destructive hover:bg-destructive/10'
                  : ''
              }
            >
              {toggleStatusMutation.isPending ? (
                <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
              ) : (
                <Power className="w-4 h-4 mr-1.5" />
              )}
              {tenant.isActive ? 'Pause Account' : 'Activate Account'}
            </Button>
          </div>

          <TenantForm
            initialValues={tenant}
            onSubmit={(data) => updateMutation.mutate(data)}
            isSubmitting={updateMutation.isPending}
            isEdit={true}
            errorMessage={errorMessage}
          />
        </CardContent>
      </Card>

      <TenantInviteModal tenant={tenant} open={inviteOpen} onOpenChange={setInviteOpen} />
    </div>
  );
}
