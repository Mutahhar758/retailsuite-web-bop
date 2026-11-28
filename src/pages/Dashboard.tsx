import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { format, differenceInDays, isPast } from 'date-fns';
import {
  Building2,
  CheckCircle2,
  PauseCircle,
  CalendarClock,
  Plus,
  ArrowRight,
  Loader2,
} from 'lucide-react';

import api from '@/lib/axios';
import { getTenantTypeBadge, type Tenant } from '@/types/tenant';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export function Dashboard() {
  const navigate = useNavigate();

  const { data: tenants = [], isLoading, error } = useQuery({
    queryKey: ['tenants'],
    queryFn: async () => {
      const response = await api.get('/tenants');
      return (response.data?.body || []) as Tenant[];
    },
  });

  // Hide the internal 'root' system account from business tenant counts
  const businessTenants = tenants.filter((t) => t.id.toLowerCase() !== 'root');

  const totalCount = businessTenants.length;
  const activeCount = businessTenants.filter((t) => t.isActive).length;
  const inactiveCount = totalCount - activeCount;

  const expiringSoonTenants = businessTenants.filter((t) => {
    if (!t.validUntil || !t.isActive) return false;
    const expiry = new Date(t.validUntil);
    const daysLeft = differenceInDays(expiry, new Date());
    return daysLeft <= 30;
  });

  const recentTenants = [...businessTenants]
    .sort((a, b) => new Date(b.validFrom).getTime() - new Date(a.validFrom).getTime())
    .slice(0, 6);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Overview</h1>
          <p className="text-sm text-muted-foreground">
            A quick look at all RetailSuite businesses and their account status.
          </p>
        </div>
        <Button onClick={() => navigate('/tenants/create')} className="w-full sm:w-auto">
          <Plus className="mr-2 h-4 w-4" />
          Add New Tenant
        </Button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-16 text-muted-foreground gap-2">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>Loading overview...</span>
        </div>
      ) : error ? (
        <Card className="border-destructive/30">
          <CardContent className="py-8 text-center text-destructive text-sm">
            Could not load tenant summary. Please check your connection and refresh.
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Total Businesses
                </CardTitle>
                <Building2 className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{totalCount}</div>
                <p className="text-xs text-muted-foreground mt-1">Registered on RetailSuite</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Active</CardTitle>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-emerald-700">{activeCount}</div>
                <p className="text-xs text-muted-foreground mt-1">Currently able to sign in</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Inactive</CardTitle>
                <PauseCircle className="h-4 w-4 text-slate-500" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{inactiveCount}</div>
                <p className="text-xs text-muted-foreground mt-1">Paused or suspended accounts</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Expiring Soon
                </CardTitle>
                <CalendarClock className="h-4 w-4 text-amber-600" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-amber-700">
                  {expiringSoonTenants.length}
                </div>
                <p className="text-xs text-muted-foreground mt-1">Due within 30 days</p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Recent Tenants</CardTitle>
                  <CardDescription>Latest retail businesses added to the portal</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => navigate('/tenants')}>
                  View All
                  <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                </Button>
              </CardHeader>
              <CardContent>
                {recentTenants.length === 0 ? (
                  <div className="py-10 text-center space-y-3">
                    <p className="text-sm text-muted-foreground">No tenants have been added yet.</p>
                    <Button size="sm" onClick={() => navigate('/tenants/create')}>
                      <Plus className="mr-1.5 h-4 w-4" />
                      Add Your First Tenant
                    </Button>
                  </div>
                ) : (
                  <div className="divide-y">
                    {recentTenants.map((tenant) => {
                      const expired = tenant.validUntil ? isPast(new Date(tenant.validUntil)) : false;
                      const typeBadge = getTenantTypeBadge(tenant);
                      return (
                        <div
                          key={tenant.id}
                          className="flex items-center justify-between py-3 gap-4"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-semibold text-foreground truncate">
                                {tenant.name}
                              </p>
                              <span
                                className={`hidden sm:inline-flex px-2 py-0.5 rounded-full text-[11px] font-medium shrink-0 ${typeBadge.className}`}
                              >
                                {typeBadge.label}
                              </span>
                            </div>
                            <p className="text-xs text-muted-foreground truncate">
                              {tenant.adminEmail || 'No email set'} •{' '}
                              {tenant.validUntil
                                ? `${expired ? 'Expired' : 'Valid until'} ${format(new Date(tenant.validUntil), 'MMM dd, yyyy')}`
                                : 'No expiry date'}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                tenant.isActive
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {tenant.isActive ? 'Active' : 'Inactive'}
                            </span>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => navigate(`/tenants/${tenant.id}/edit`)}
                            >
                              Manage
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Quick Actions</CardTitle>
                <CardDescription>Common everyday tasks</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <button
                  type="button"
                  onClick={() => navigate('/tenants/create')}
                  className="w-full text-left rounded-lg border p-4 hover:bg-muted/60 transition-colors flex items-center justify-between group"
                >
                  <div>
                    <div className="text-sm font-semibold">Add a New Tenant</div>
                    <div className="text-xs text-muted-foreground">
                      Set up a new retail account &amp; license key
                    </div>
                  </div>
                  <Plus className="h-4 w-4 text-muted-foreground group-hover:text-primary shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => navigate('/tenants')}
                  className="w-full text-left rounded-lg border p-4 hover:bg-muted/60 transition-colors flex items-center justify-between group"
                >
                  <div>
                    <div className="text-sm font-semibold">Manage Tenants</div>
                    <div className="text-xs text-muted-foreground">
                      Search, invite, activate, or pause accounts
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary shrink-0" />
                </button>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
