import React, { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/components/ui/use-toast";
import {
  Users, Search, Shield, AlertTriangle, TrendingUp, Building,
  Settings, Briefcase, DollarSign, Clock, CheckCircle, UserX, UserCheck
} from "lucide-react";
import { format } from "date-fns";
import { User, AdminAPI } from "@/api/api-client";

export default function Admin() {
  const [currentUser, setCurrentUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  const [users, setUsers] = useState([]);
  const [orgs, setOrgs] = useState([]);
  const [orgSettings, setOrgSettings] = useState([]);
  const [stats, setStats] = useState(null);
  const [creatorPerf, setCreatorPerf] = useState([]);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const me = await User.me();
      setCurrentUser(me);
      if (me.role !== 'admin') { setIsAdmin(false); setIsLoading(false); return; }
      setIsAdmin(true);

      const [usersData, orgsData, settingsData, statsData, perfData] = await Promise.all([
        AdminAPI.getUsers(),
        AdminAPI.getOrgs(),
        AdminAPI.getOrgSettings(),
        AdminAPI.getStats(),
        AdminAPI.getCreatorPerformance(),
      ]);
      setUsers(usersData);
      setOrgs(orgsData);
      setOrgSettings(settingsData);
      setStats(statsData);
      setCreatorPerf(perfData);
    } catch (error) {
      console.error('Error loading admin data:', error);
    }
    setIsLoading(false);
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      await AdminAPI.updateRole(userId, newRole);
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: newRole } : u));
      toast({ title: "Role updated" });
    } catch (err) {
      toast({ title: "Failed to update role", description: err.message, variant: "destructive" });
    }
  };

  const handleToggleActive = async (userId, currentlyActive) => {
    try {
      if (currentlyActive) {
        await AdminAPI.deactivateUser(userId);
      } else {
        await AdminAPI.activateUser(userId);
      }
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, is_active: !currentlyActive } : u));
      toast({ title: currentlyActive ? "User deactivated" : "User activated" });
    } catch (err) {
      toast({ title: "Failed", description: err.message, variant: "destructive" });
    }
  };

  const handleToggleFeature = async (settingsId, field, value) => {
    try {
      await AdminAPI.updateOrgSettings(settingsId, { [field]: value });
      setOrgSettings(prev => prev.map(s => s.id === settingsId ? { ...s, [field]: value } : s));
      toast({ title: "Setting updated" });
    } catch (err) {
      toast({ title: "Failed", description: err.message, variant: "destructive" });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto text-center py-16">
        <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-slate-800 mb-2">Access Denied</h2>
        <p className="text-slate-500 text-sm">You need admin privileges to access this page.</p>
      </div>
    );
  }

  const filteredUsers = users.filter(u =>
    u.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Shield className="w-5 h-5 text-blue-600" />
          <h1 className="text-xl font-bold text-slate-800">Admin Dashboard</h1>
          <Badge className="bg-blue-100 text-blue-700 text-xs">ADMIN</Badge>
        </div>
        <p className="text-sm text-slate-500">System management, users, orgs, and feature control</p>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3">
          {[
            { label: "Users", value: stats.total_users, icon: Users, color: "text-blue-600 bg-blue-50" },
            { label: "Agencies", value: stats.total_agencies, icon: Building, color: "text-indigo-600 bg-indigo-50" },
            { label: "Active Creators", value: stats.active_creators, icon: UserCheck, color: "text-cyan-600 bg-cyan-50" },
            { label: "Organisations", value: stats.total_orgs, icon: Building, color: "text-violet-600 bg-violet-50" },
            { label: "Campaigns", value: `${stats.active_campaigns}/${stats.total_campaigns}`, sub: "active/total", icon: Briefcase, color: "text-purple-600 bg-purple-50" },
            { label: "Revenue", value: `$${stats.total_revenue.toLocaleString()}`, icon: DollarSign, color: "text-green-600 bg-green-50" },
            { label: "Invoices Paid", value: `${stats.paid_invoices}/${stats.total_invoices}`, icon: CheckCircle, color: "text-emerald-600 bg-emerald-50" },
          ].map(s => (
            <Card key={s.label} className="border-slate-200">
              <CardContent className="p-4">
                <div className={`w-8 h-8 rounded-lg ${s.color} flex items-center justify-center mb-2`}>
                  <s.icon className="w-4 h-4" />
                </div>
                <p className="text-xs text-slate-500">{s.label}</p>
                <p className="text-lg font-bold text-slate-800">{s.value}</p>
                {s.sub && <p className="text-[10px] text-slate-400">{s.sub}</p>}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Tabs defaultValue="users">
        <TabsList>
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="orgs">Organisations</TabsTrigger>
          <TabsTrigger value="features">Feature Control</TabsTrigger>
        </TabsList>

        {/* ─── Users Tab ─── */}
        <TabsContent value="users" className="space-y-4">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input placeholder="Search users..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pl-9" />
          </div>

          <div className="bg-white rounded-lg border border-slate-200 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs text-slate-500">
                  <th className="p-3">User</th>
                  <th className="p-3">Role</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 hidden sm:table-cell">Joined</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map(user => {
                  const isActive = user.is_active !== false;
                  const isSelf = user.id === currentUser.id;
                  const org = orgs.find(o => o.created_by === user.email);
                  return (
                    <tr key={user.id} className={`border-b border-slate-50 ${!isActive ? 'opacity-50' : ''}`}>
                      <td className="p-3">
                        <p className="font-medium text-slate-800">{user.full_name || 'Unnamed'}</p>
                        <p className="text-xs text-slate-400">{user.email}</p>
                        {org && <p className="text-xs text-blue-500">{org.display_name}</p>}
                      </td>
                      <td className="p-3">
                        <Select value={user.role} onValueChange={v => handleRoleChange(user.id, v)} disabled={isSelf}>
                          <SelectTrigger className="w-28 h-8 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="admin">Admin</SelectItem>
                            <SelectItem value="agency">Agency</SelectItem>
                            <SelectItem value="creator">Creator</SelectItem>
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="p-3">
                        <Badge className={isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}>
                          {isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>
                      <td className="p-3 hidden sm:table-cell text-xs text-slate-400">
                        {user.created_date ? format(new Date(user.created_date), 'MMM d, yyyy') : '—'}
                      </td>
                      <td className="p-3">
                        {!isSelf && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleToggleActive(user.id, isActive)}
                            className={`text-xs ${isActive ? 'text-red-600 hover:bg-red-50' : 'text-green-600 hover:bg-green-50'}`}
                          >
                            {isActive ? <><UserX className="w-3 h-3 mr-1" /> Deactivate</> : <><UserCheck className="w-3 h-3 mr-1" /> Activate</>}
                          </Button>
                        )}
                        {isSelf && <span className="text-xs text-slate-400">You</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </TabsContent>

        {/* ─── Performance Tab ─── */}
        <TabsContent value="performance" className="space-y-4">
          <div className="bg-white rounded-lg border border-slate-200 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs text-slate-500">
                  <th className="p-3">User</th>
                  <th className="p-3 text-right">Campaigns</th>
                  <th className="p-3 text-right">Deliverables</th>
                  <th className="p-3 text-right">Avg Delivery</th>
                  <th className="p-3 text-right">Revenue</th>
                  <th className="p-3 text-right">Collection</th>
                  <th className="p-3 text-right">Invoices</th>
                </tr>
              </thead>
              <tbody>
                {creatorPerf.length === 0 ? (
                  <tr><td colSpan={7} className="p-8 text-center text-slate-400">No performance data yet.</td></tr>
                ) : creatorPerf.map(p => (
                  <tr key={p.id} className="border-b border-slate-50">
                    <td className="p-3">
                      <p className="font-medium text-slate-800">{p.name}</p>
                      <p className="text-xs text-slate-400">{p.email}</p>
                      <Badge variant="outline" className="text-[10px] mt-0.5">{p.role}</Badge>
                    </td>
                    <td className="p-3 text-right font-medium">{p.total_campaigns}</td>
                    <td className="p-3 text-right">
                      <span className="font-medium">{p.completed_deliverables}</span>
                      <span className="text-slate-400">/{p.total_deliverables}</span>
                    </td>
                    <td className="p-3 text-right">
                      {p.avg_delivery_days !== null ? (
                        <span className={p.avg_delivery_days <= 7 ? 'text-green-600 font-medium' : p.avg_delivery_days <= 14 ? 'text-amber-600 font-medium' : 'text-red-600 font-medium'}>
                          {p.avg_delivery_days}d
                        </span>
                      ) : <span className="text-slate-300">—</span>}
                    </td>
                    <td className="p-3 text-right font-medium text-green-700">${p.total_revenue.toLocaleString()}</td>
                    <td className="p-3 text-right">
                      {p.collection_rate !== null ? (
                        <span className={p.collection_rate >= 80 ? 'text-green-600 font-medium' : p.collection_rate >= 50 ? 'text-amber-600 font-medium' : 'text-red-600 font-medium'}>
                          {p.collection_rate}%
                        </span>
                      ) : <span className="text-slate-300">—</span>}
                    </td>
                    <td className="p-3 text-right">
                      <span className="font-medium">{p.paid_invoices}</span>
                      <span className="text-slate-400">/{p.total_invoices}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TabsContent>

        {/* ─── Orgs Tab ─── */}
        <TabsContent value="orgs" className="space-y-4">
          {orgs.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">No organisations yet.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {orgs.map(org => {
                const owner = users.find(u => u.email === org.created_by);
                return (
                  <Card key={org.id} className="border-slate-200">
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between">
                        <div>
                          <CardTitle className="text-base">{org.display_name || 'Unnamed Org'}</CardTitle>
                          <p className="text-xs text-slate-400">{org.org_type} • {org.created_by}</p>
                        </div>
                        <Badge variant="outline" className="text-xs">{org.org_type}</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="text-xs text-slate-500 space-y-1">
                      {org.legal_name && <p>Legal: {org.legal_name}</p>}
                      {org.abn && <p>ABN: {org.abn}</p>}
                      {org.email && <p>Email: {org.email}</p>}
                      {org.city && <p>Location: {org.city}, {org.state} {org.country}</p>}
                      {owner && <p>Owner: {owner.full_name || owner.email} ({owner.role})</p>}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* ─── Feature Control Tab ─── */}
        <TabsContent value="features" className="space-y-4">
          {orgSettings.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">No org settings configured yet.</p>
          ) : (
            <div className="space-y-4">
              {orgSettings.map(settings => {
                const org = orgs.find(o => o.id === settings.org_id || o._id === settings.org_id);
                return (
                  <Card key={settings.id} className="border-slate-200">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base flex items-center gap-2">
                        <Settings className="w-4 h-4 text-slate-400" />
                        {org?.display_name || settings.org_id}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {[
                        { field: 'enable_gmail_backend', label: 'Gmail Integration' },
                        { field: 'enable_beta_intake', label: 'Beta Email Intake' },
                      ].map(({ field, label }) => (
                        <div key={field} className="flex items-center justify-between">
                          <span className="text-sm text-slate-600">{label}</span>
                          <Switch
                            checked={!!settings[field]}
                            onCheckedChange={v => handleToggleFeature(settings.id, field, v)}
                          />
                        </div>
                      ))}
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-slate-600">Intake Mode</span>
                        <Select
                          value={settings.intake_mode || 'beta_only'}
                          onValueChange={v => handleToggleFeature(settings.id, 'intake_mode', v)}
                        >
                          <SelectTrigger className="w-36 h-8 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="beta_only">Beta Only</SelectItem>
                            <SelectItem value="gmail_only">Gmail Only</SelectItem>
                            <SelectItem value="both">Both</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      {settings.gmail_status_banner && (
                        <p className="text-xs text-slate-400 bg-slate-50 rounded p-2">{settings.gmail_status_banner}</p>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
