import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Pencil,
  Copy,
  Check,
  Share2,
  Search,
  Power,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { format, isPast, differenceInDays } from 'date-fns';

import api, { getApiErrorMessage } from '@/lib/axios';
import { getTenantTypeBadge, type Tenant } from '@/types/tenant';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { TenantInviteModal } from '@/components/TenantInviteModal';

type StatusFilter = 'all' | 'active' | 'inactive';

export function TenantList() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [invitingTenant, setInvitingTenant] = useState<Tenant | null>(null);
  const [confirmToggleTenant, setConfirmToggleTenant] = useState<Tenant | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const { data = [], isLoading, error } = useQuery({
    queryKey: ['tenants'],
    queryFn: async () => {
      const response = await api.get('/tenants');
      return (response.data?.body || []) as Tenant[];
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: async (tenant: Tenant) => {
      setActionError(null);
      const action = tenant.isActive ? 'deactivate' : 'activate';
      await api.post(`/tenants/${tenant.id}/${action}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tenants'] });
      setConfirmToggleTenant(null);
    },
    onError: (err: unknown) => {
      setActionError(getApiErrorMessage(err, 'Could not update tenant status.'));
      setConfirmToggleTenant(null);
    },
  });

  const businessTenants = useMemo(
    () => data.filter((t) => t.id.toLowerCase() !== 'root'),
    [data]
  );

  const filteredTenants = useMemo(() => {
    const q = search.trim().toLowerCase();
    return businessTenants.filter((tenant) => {
      if (statusFilter === 'active' && !tenant.isActive) return false;
      if (statusFilter === 'inactive' && tenant.isActive) return false;
      if (!q) return true;
      return (
        tenant.name.toLowerCase().includes(q) ||
        tenant.identifier.toLowerCase().includes(q) ||
        (tenant.adminEmail || '').toLowerCase().includes(q)
      );
    });
  }, [businessTenants, search, statusFilter]);

  const handleCopyKey = (tenant: Tenant) => {
    if (!tenant.licenseKey) return;
    navigator.clipboard.writeText(tenant.licenseKey);
    setCopiedId(tenant.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between pb-5">
          <div>
            <CardTitle className="text-2xl font-bold">Tenants</CardTitle>
            <CardDescription>
              Manage retail businesses, share license keys, and control account access.
            </CardDescription>
          </div>
          <Button onClick={() => navigate('/tenants/create')} className="w-full sm:w-auto">
            <Plus className="w-4 h-4 mr-2" />
            Add New Tenant
          </Button>
        </CardHeader>

        <CardContent className="space-y-4">
          {actionError && (
            <div
              role="alert"
              className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive flex items-center gap-2"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{actionError}</span>
            </div>
          )}

          {/* Search & Status Filters */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by business name, code, or email..."
                className="pl-9"
              />
            </div>

            <div className="flex items-center gap-1.5">
              {(['all', 'active', 'inactive'] as StatusFilter[]).map((status) => (
                <Button
                  key={status}
                  type="button"
                  size="sm"
                  variant={statusFilter === status ? 'default' : 'outline'}
                  onClick={() => setStatusFilter(status)}
                  className="capitalize"
                >
                  {status}
                </Button>
              ))}
            </div>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground gap-2">
              <Loader2 className="h-5 w-5 animate-spin" />
              <span>Loading tenants...</span>
            </div>
          ) : error ? (
            <div className="py-12 text-center text-destructive text-sm">
              Could not load tenants. Please refresh the page.
            </div>
          ) : (
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Business</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Contact Email</TableHead>
                    <TableHead>License Key</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Valid Until</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTenants.map((tenant) => {
                    const expiryDate = tenant.validUntil ? new Date(tenant.validUntil) : null;
                    const expired = expiryDate ? isPast(expiryDate) : false;
                    const expiringSoon =
                      expiryDate && !expired && differenceInDays(expiryDate, new Date()) <= 30;
                    const typeBadge = getTenantTypeBadge(tenant);

                    return (
                      <TableRow key={tenant.id}>
                        <TableCell>
                          <div className="font-semibold text-foreground">{tenant.name}</div>
                          <div className="text-xs text-muted-foreground">{tenant.identifier}</div>
                        </TableCell>

                        <TableCell>
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${typeBadge.className}`}
                          >
                            {typeBadge.label}
                          </span>
                        </TableCell>

                        <TableCell className="text-sm text-muted-foreground">
                          {tenant.adminEmail || '—'}
                        </TableCell>

                        <TableCell>
                          {tenant.licenseKey ? (
                            <div className="flex items-center gap-1">
                              <code
                                className="text-xs font-mono bg-muted px-2 py-0.5 rounded max-w-[125px] truncate"
                                title={tenant.licenseKey}
                              >
                                {tenant.licenseKey}
                              </code>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-muted-foreground hover:text-foreground"
                                title="Copy License Key"
                                onClick={() => handleCopyKey(tenant)}
                              >
                                {copiedId === tenant.id ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </Button>
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </TableCell>

                        <TableCell>
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              tenant.isActive
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {tenant.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </TableCell>

                        <TableCell className="text-sm whitespace-nowrap">
                          {expiryDate ? (
                            <span
                              className={
                                expired
                                  ? 'text-destructive font-medium'
                                  : expiringSoon
                                  ? 'text-amber-700 font-medium'
                                  : 'text-foreground'
                              }
                            >
                              {format(expiryDate, 'MMM dd, yyyy')}
                              {expired ? ' (Expired)' : ''}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">No Expiry</span>
                          )}
                        </TableCell>

                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 gap-1 text-xs border-primary/30 text-primary hover:bg-primary/10"
                              onClick={() => setInvitingTenant(tenant)}
                            >
                              <Share2 className="w-3.5 h-3.5" />
                              <span>Invite</span>
                            </Button>

                            <Button
                              variant="ghost"
                              size="icon"
                              className={`h-8 w-8 ${
                                tenant.isActive
                                  ? 'text-muted-foreground hover:text-destructive'
                                  : 'text-emerald-700 hover:bg-emerald-50'
                              }`}
                              title={tenant.isActive ? 'Pause Account' : 'Activate Account'}
                              onClick={() => setConfirmToggleTenant(tenant)}
                            >
                              <Power className="w-4 h-4" />
                            </Button>

                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              title="Edit Tenant"
                              onClick={() => navigate(`/tenants/${tenant.id}/edit`)}
                            >
                              <Pencil className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}

                  {filteredTenants.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} className="h-28 text-center text-muted-foreground">
                        {businessTenants.length === 0
                          ? 'No tenants yet. Click "Add New Tenant" to get started.'
                          : 'No tenants match your search or filter.'}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Invite Modal */}
      <TenantInviteModal
        tenant={invitingTenant}
        open={!!invitingTenant}
        onOpenChange={(open) => {
          if (!open) setInvitingTenant(null);
        }}
      />

      {/* Activate / Pause Confirmation Dialog */}
      <Dialog
        open={!!confirmToggleTenant}
        onOpenChange={(open) => {
          if (!open) setConfirmToggleTenant(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {confirmToggleTenant?.isActive ? 'Pause Tenant Account?' : 'Activate Tenant Account?'}
            </DialogTitle>
            <DialogDescription>
              {confirmToggleTenant?.isActive ? (
                <>
                  Pausing <strong>{confirmToggleTenant.name}</strong> will temporarily prevent their
                  team from signing in. Their data will stay safe and you can reactivate them
                  anytime.
                </>
              ) : (
                <>
                  Activating <strong>{confirmToggleTenant?.name}</strong> will immediately restore
                  access for their team.
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmToggleTenant(null)}
              disabled={toggleStatusMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant={confirmToggleTenant?.isActive ? 'destructive' : 'default'}
              disabled={toggleStatusMutation.isPending}
              onClick={() => confirmToggleTenant && toggleStatusMutation.mutate(confirmToggleTenant)}
            >
              {toggleStatusMutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              {confirmToggleTenant?.isActive ? 'Pause Account' : 'Activate Account'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
