import { useState, useMemo, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/hooks/useAuth";
import { useUserRole } from "@/hooks/useUserRole";
import { useAdminUsers, type UserWithRole } from "@/hooks/useAdminUsers";
import { useUserClientAccess } from "@/hooks/useMultiClientData";
import { useUserAgencyAccess } from "@/hooks/useUserAgencyAccess";
import { useUserCampaignAccess } from "@/hooks/useUserCampaignAccess";
import { useAllUsersApproval, useUpdateApprovalStatus, type ApprovalStatus } from "@/hooks/useUserApproval";
import { Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { 
  Users, Mail, Tag, MessageSquare, Bell, CheckSquare, 
  Palette, Image as ImageIcon, Database, Home, 
  UserCheck, Search, ChevronRight, Menu, X, Plus, Clock, UserX, Trash2, Eye, ShieldAlert
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { CreateUserDialog } from "@/components/CreateUserDialog";
import UserPermissionCard from "@/components/admin/UserPermissionCard";
import UserApprovalDetailsDialog from "@/components/UserApprovalDetailsDialog";
import { InvitesPanel } from "@/components/admin/InvitesPanel";
import { MessagesPanel } from "@/components/admin/MessagesPanel";
import NotificationSettingsManager from "@/components/admin/NotificationSettingsManager";
import AppearancePanel from "@/components/admin/AppearancePanel";
import RegeneratePieceImagesPanel from "@/components/admin/RegeneratePieceImagesPanel";
import { BackupRestorePanel } from "@/components/BackupRestorePanel";
import CategoryManager from "@/components/admin/CategoryManager";
import { ADMIN_MENU_ITEMS } from "@/lib/adminMenuConfig";
import { AppShellV2 } from "@/components/v2/layout/AppShellV2";
import { BatchAuthorizationPanel } from "@/components/admin/BatchAuthorizationPanel";
import { UserFilterBar } from "@/components/admin/UserFilterBar";
import { useUserDirectory } from "@/hooks/useUserDirectory";
import { registrationUsers } from "@/lib/registrationNotification";
import {
  DEFAULT_USER_FILTERS,
  SORT_OPTIONS,
  activeFilterCount,
  countPendingInvites,
  filterUsers,
  searchUsers,
  sortUsers,
  toTime,
  type UserFilterState,
  type UserSortField,
} from "@/lib/userFilters";

import { cn, capitalizeName } from "@/lib/utils";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface AdminProps {
  initialTab?: string;
}

const Admin = ({ initialTab: propInitialTab }: AdminProps) => {
  const { t } = useTranslation();
  const { isAdminOrMaster, isLoading: loadingRole } = useUserRole();
  const [searchParams] = useSearchParams();
  
  const currentTab = searchParams.get("tab") || "home";

  if (loadingRole) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin w-10 h-10 border-3 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isAdminOrMaster) return <Navigate to="/" replace />;

  return (
    <AppShellV2>
      <div className="max-w-6xl mx-auto">
        <AdminContent tab={currentTab} />
      </div>
    </AppShellV2>
  );
};

const AdminContent = ({ tab }: { tab: string }) => {
  switch (tab) {
    case "home":         return <AdminHome />;
    case "users":        return <AdminUsers />;
    case "invites":      return <InvitesPanel />;
    case "categories":   return <CategoryManager />;
    case "messages":     return <MessagesPanel />;
    case "notificacoes": return <NotificationSettingsManager />;
    case "approvals":    return <AdminApprovals />;
    case "appearance":   return <AppearancePanel />;
    case "images":       return <RegeneratePieceImagesPanel />;
    case "backup":       return <BackupRestorePanel />;
    case "batch-access": return <BatchAuthorizationPanel />;
    
    default:             return <AdminHome />;

  }
};

const AdminHome = () => {
  const [_, setSearchParams] = useSearchParams();
  const { isAdmin } = useUserRole();
  const { data: users = [] } = useAdminUsers();
  const { data: approvals = [] } = useAllUsersApproval();
  
  const pendingApprovals = approvals.filter(u => u.approval_status === "pending").length;

  const stats: Array<{ label: string; value: number; icon: typeof Users; color: string; bg: string; tab: string }> = [
    { label: "Usuários Ativos", value: users.length, icon: Users, color: "text-blue-600", bg: "bg-blue-100", tab: "users" },
    { label: "Aprovações Pendentes", value: pendingApprovals, icon: UserCheck, color: "text-amber-600", bg: "bg-amber-100", tab: "approvals" },
  ];

  const quickActions = ADMIN_MENU_ITEMS.filter(item =>
    (item.access === "all" || isAdmin) && item.key !== "home"
  );

  return (
    <div className="space-y-6 md:space-y-8">
      <div>
        <h2 className="text-2xl md:text-3xl font-bold tracking-tight">Painel Administrativo</h2>
        <p className="text-sm md:text-base text-muted-foreground mt-1">Gerencie usuários, permissões e configurações globais do sistema.</p>
      </div>

      <div className="grid gap-3 grid-cols-2">
        {stats.map((stat, i) => (
          <button
            key={i}
            type="button"
            onClick={() => stat.tab && setSearchParams({ tab: stat.tab })}
            className="p-4 md:p-6 bg-card border rounded-xl shadow-sm hover:border-primary hover:shadow-md transition-all text-left"
          >
            <div className="flex items-center gap-3 md:gap-4">
              <div className={cn("p-2 md:p-3 rounded-lg shrink-0", stat.bg)}>
                <stat.icon className={cn("w-5 h-5 md:w-6 md:h-6", stat.color)} />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] md:text-sm font-medium text-muted-foreground leading-tight">{stat.label}</p>
                <p className="text-xl md:text-2xl font-bold">{stat.value}</p>
              </div>
            </div>
          </button>
        ))}
      </div>


      <div>
        <h3 className="text-base md:text-lg font-semibold mb-3 md:mb-4">Acesso Rápido</h3>
        <div className="grid gap-2 md:gap-4 grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {quickActions.map((item) => (
            <button
              key={item.key}
              onClick={() => setSearchParams({ tab: item.key })}
              className="p-3 md:p-4 bg-card border rounded-xl flex flex-col items-center justify-center gap-2 hover:bg-muted hover:border-primary transition-colors text-center min-h-[88px]"
            >
              <div className="p-2 bg-primary/10 rounded-full">
                <item.icon className="w-4 h-4 md:w-5 md:h-5 text-primary" />
              </div>
              <span className="text-xs md:text-sm font-medium leading-tight">{item.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};



type AdminUserRow = Omit<UserWithRole, "email"> & { email: string | null };

const AdminUsers = () => {
  const { t } = useTranslation();
  const { data: users = [], isLoading: loadingUsers } = useAdminUsers();
  const { data: allAccess = [] } = useUserClientAccess();
  const { data: allAgencyAccess = [] } = useUserAgencyAccess();
  const { data: allCampaignAccess = [] } = useUserCampaignAccess();
  const { emailByUserId, invitesByEmail } = useUserDirectory();
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<UserSortField>("name");
  const [filters, setFilters] = useState<UserFilterState>(DEFAULT_USER_FILTERS);
  const targetUserId = searchParams.get("userId");
  const registrationName = searchParams.get("registrationName");
  const hasRegistrationTarget = Boolean(targetUserId || registrationName);

  // profiles não guarda e-mail: juntamos aqui para a busca e para o vínculo de convite.
  const rows = useMemo<AdminUserRow[]>(
    () => users.map((u) => ({ ...u, email: emailByUserId.get(u.user_id) ?? null })),
    [users, emailByUserId],
  );

  const filteredUsers = useMemo(
    () =>
      hasRegistrationTarget ? registrationUsers(rows, targetUserId, registrationName) : sortUsers(
        filterUsers(searchUsers(rows, searchQuery), filters, {
          now: Date.now(),
          invitesByEmail,
        }),
        sortBy,
      ),
    [rows, searchQuery, filters, sortBy, invitesByEmail, hasRegistrationTarget, targetUserId, registrationName],
  );

  const roles = useMemo(
    () => Array.from(new Set(users.map((u) => u.role).filter(Boolean))).sort(),
    [users],
  );

  const activeFilters = activeFilterCount(filters);
  const pendingInvites30d = countPendingInvites(invitesByEmail, Date.now(), 30);

  const lastRegistered = useMemo(
    () =>
      rows.reduce<AdminUserRow | null>(
        (best, u) =>
          !best || (toTime(u.created_at) ?? 0) > (toTime(best.created_at) ?? 0) ? u : best,
        null,
      ),
    [rows],
  );

  const clearEverything = () => {
    setFilters(DEFAULT_USER_FILTERS);
    setSearchQuery("");
  };

  const hasAnyFilter = activeFilters > 0 || searchQuery.trim().length > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
        <div>
          <h2 className="text-xl font-bold">Gerenciamento de Usuários</h2>
          <p className="text-sm text-muted-foreground">Visualize e edite permissões de todos os usuários do sistema.</p>
        </div>
        <CreateUserDialog />
      </div>

      {hasRegistrationTarget && (
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => {
            const next = new URLSearchParams(searchParams);
            next.delete("userId");
            next.delete("registrationName");
            setSearchParams(next);
          }}>
            <Users className="h-4 w-4 mr-2" />
            {t("adminUsers.viewAll", { defaultValue: "Ver todos os usuários" })}
          </Button>
          {!loadingUsers && filteredUsers.length > 1 && (
            <span className="text-sm text-muted-foreground">
              {t("adminUsers.sameRegistrationName", { defaultValue: "Há mais de um usuário com esse nome. Selecione o cadastro correto." })}
            </span>
          )}
        </div>
      )}

      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar usuário por nome, e-mail, ID ou empresa..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">Ordenar por:</span>
          <Select value={sortBy} onValueChange={(val: any) => setSortBy(val)}>
            <SelectTrigger className="w-[180px] h-10">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <UserFilterBar
        filters={filters}
        onChange={setFilters}
        onClear={() => setFilters(DEFAULT_USER_FILTERS)}
        roles={roles}
        activeCount={activeFilters}
      />

      {!loadingUsers && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground -mt-2">
          <span>
            {hasAnyFilter
              ? t("adminUsers.showing", {
                  defaultValue: "Mostrando {{visible}} de {{total}} usuários",
                  visible: filteredUsers.length,
                  total: users.length,
                })
              : t("adminUsers.total", {
                  defaultValue: "{{total}} usuários cadastrados",
                  total: users.length,
                })}
          </span>
          {lastRegistered && (
            <span>
              {t("adminUsers.lastRegistration", { defaultValue: "Último cadastro:" })}{" "}
              <span className="font-medium text-foreground">
                {capitalizeName(lastRegistered.display_name) || lastRegistered.user_id.slice(0, 8)}
              </span>
              {" — "}
              {new Date(lastRegistered.created_at).toLocaleString("pt-BR", {
                dateStyle: "short",
                timeStyle: "short",
              })}
            </span>
          )}
          {pendingInvites30d > 0 && (
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              {t("adminUsers.pendingInvites", {
                defaultValue: "{{total}} convites pendentes nos últimos 30 dias",
                total: pendingInvites30d,
              })}
              <button
                type="button"
                onClick={() => setSearchParams({ ...Object.fromEntries(searchParams), tab: "invites" })}
                className="underline underline-offset-2 hover:text-foreground"
              >
                {t("adminUsers.viewInvites", { defaultValue: "Ver convites" })}
              </button>
            </span>
          )}
        </div>
      )}

      {loadingUsers ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin w-8 h-8 border-3 border-primary border-t-transparent rounded-full" />
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="text-center py-12 border border-dashed rounded-xl">
          <p className="text-muted-foreground">Nenhum usuário encontrado.</p>
          {hasAnyFilter && (
            <Button type="button" variant="ghost" size="sm" onClick={clearEverything} className="mt-2">
              <X className="w-3.5 h-3.5 mr-1" />
              {t("adminUsers.clearAll", { defaultValue: "Limpar busca e filtros" })}
            </Button>
          )}
        </div>
      ) : (
        <div className="grid gap-4">
          {filteredUsers.map(u => (
            <UserPermissionCard
              key={`${u.user_id}-${hasRegistrationTarget}`}
              initiallyExpanded={hasRegistrationTarget && filteredUsers.length === 1}
              initiallyEditing={hasRegistrationTarget && filteredUsers.length === 1}
              userInfo={{ ...u, email: u.email ?? "" }}
              allClientAccess={allAccess}
              allAgencyAccess={allAgencyAccess}
              allCampaignAccess={allCampaignAccess}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const AdminApprovals = () => {
  const { user } = useAuth();
  const { t } = useTranslation();
  const { isAdmin } = useUserRole();
  const { data: users = [], isLoading } = useAllUsersApproval();
  const updateStatus = useUpdateApprovalStatus();
  const qc = useQueryClient();
  const [detailsUserId, setDetailsUserId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<ApprovalStatus | "all">("all");

  const deleteUser = useMutation({
    mutationFn: async (userId: string) => {
      const { data, error } = await supabase.functions.invoke("delete-user", {
        body: { userId },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["all_users_approval"] });
      qc.invalidateQueries({ queryKey: ["pending_users_count"] });
      toast.success("Usuário excluído com sucesso.");
    },
    onError: (e: any) => toast.error(`Erro: ${e.message}`),
  });

  const filtered = useMemo(() => {
    return users.filter(u => {
      const search = searchQuery.toLowerCase().trim();
      const matchesSearch = 
        !search ||
        (u.display_name || "").toLowerCase().includes(search) ||
        (u.email || "").toLowerCase().includes(search) ||
        u.user_id.toLowerCase().includes(search);
      
      const matchesStatus = 
        statusFilter === "all" || 
        u.approval_status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [users, searchQuery, statusFilter]);

  // Keep every hook unconditional when the approval query finishes loading.
  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin w-8 h-8 border-3 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  const pending = filtered.filter((u) => u.approval_status === "pending");
  const approved = filtered.filter((u) => u.approval_status === "approved");
  const rejected = filtered.filter((u) => u.approval_status === "rejected");
  const sorted = [...pending, ...approved, ...rejected];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-stone-900">Aprovação de Novos Usuários</h2>
        <p className="text-sm text-stone-600">Gerencie as solicitações de acesso ao sistema.</p>
      </div>

      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por nome, e-mail ou ID..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={(val: any) => setStatusFilter(val)}>
          <SelectTrigger className="w-full md:w-[180px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os Status</SelectItem>
            <SelectItem value="pending">Pendentes</SelectItem>
            <SelectItem value="approved">Aprovados</SelectItem>
            <SelectItem value="rejected">Rejeitados</SelectItem>
          </SelectContent>
        </Select>
      </div>


      <div className="grid gap-4 md:grid-cols-3">
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-700">
          <div className="flex items-center gap-2 mb-1">
            <Clock className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-wider">Pendentes</span>
          </div>
          <p className="text-2xl font-bold">{pending.length}</p>
        </div>
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700">
          <div className="flex items-center gap-2 mb-1">
            <UserCheck className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-wider">Aprovados</span>
          </div>
          <p className="text-2xl font-bold">{approved.length}</p>
        </div>
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-700">
          <div className="flex items-center gap-2 mb-1">
            <UserX className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-wider">Rejeitados</span>
          </div>
          <p className="text-2xl font-bold">{rejected.length}</p>
        </div>
      </div>

      {/* Mobile: cards */}
      <div className="md:hidden space-y-3">
        {sorted.map((u) => {
          const isCurrentUser = u.user_id === user?.id;
          const bg =
            u.approval_status === "pending"
              ? "bg-amber-500/5 border-amber-500/20"
              : u.approval_status === "rejected"
              ? "bg-red-500/5 border-red-500/20"
              : "bg-emerald-500/5 border-emerald-500/20";
          return (
            <div key={u.user_id} className={cn("rounded-xl border p-3", bg)}>
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-stone-900 text-base truncate">{capitalizeName(u.display_name) || "Sem nome"}</p>
                  <p className="text-xs text-stone-700 font-medium">{new Date(u.created_at).toLocaleDateString("pt-BR")}</p>


                </div>
                <Badge variant="outline" className={cn(
                  "shrink-0",
                  u.approval_status === "approved" && "bg-emerald-500/10 text-emerald-700 border-emerald-500/30",
                  u.approval_status === "pending" && "bg-amber-500/10 text-amber-700 border-amber-500/30",
                  u.approval_status === "rejected" && "bg-red-500/10 text-red-700 border-red-500/30",
                )}>
                  {u.approval_status === "approved" ? "Aprovado" : u.approval_status === "pending" ? "Pendente" : "Rejeitado"}
                </Badge>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 shrink-0"
                  title="Ver detalhes"
                  onClick={() => setDetailsUserId(u.user_id)}
                >
                  <Eye className="w-4 h-4" />
                </Button>
                {isCurrentUser ? (
                  <span className="text-xs text-muted-foreground italic">Você</span>
                ) : (
                <div className="flex items-center gap-2 flex-1">
                  <Select

                    value={u.approval_status}
                    onValueChange={(val) => updateStatus.mutate({ userId: u.user_id, status: val as ApprovalStatus })}
                  >
                    <SelectTrigger className="flex-1 h-9 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="approved">Aprovar</SelectItem>
                      <SelectItem value="rejected">Rejeitar</SelectItem>
                      <SelectItem value="pending">Pendente</SelectItem>
                    </SelectContent>
                  </Select>
                  {isAdmin && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0 text-destructive">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Excluir usuário?</AlertDialogTitle>
                          <AlertDialogDescription>Esta ação é permanente.</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction onClick={() => deleteUser.mutate(u.user_id)} className="bg-destructive">Excluir</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                </div>
                )}
              </div>
            </div>

          );
        })}
      </div>

      {/* Desktop/tablet: table */}
      <div className="hidden md:block border rounded-xl overflow-hidden bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Usuário</TableHead>
              <TableHead>Cadastro</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sorted.map((u) => {
              const isCurrentUser = u.user_id === user?.id;
              return (
                <TableRow key={u.user_id}>
                  <TableCell>
                    <p className="font-medium">{capitalizeName(u.display_name) || "Sem nome"}</p>
                    <p className="text-xs text-muted-foreground">{u.user_id.slice(0, 8)}…</p>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {new Date(u.created_at).toLocaleDateString("pt-BR")}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={cn(
                      u.approval_status === "approved" && "bg-emerald-500/10 text-emerald-700 border-emerald-500/30",
                      u.approval_status === "pending" && "bg-amber-500/10 text-amber-700 border-amber-500/30",
                      u.approval_status === "rejected" && "bg-red-500/10 text-red-700 border-red-500/30",
                    )}>
                      {u.approval_status === "approved" ? "Aprovado" : u.approval_status === "pending" ? "Pendente" : "Rejeitado"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        title="Ver detalhes"
                        onClick={() => setDetailsUserId(u.user_id)}
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                      {!isCurrentUser && (
                        <>
                          <Select
                            value={u.approval_status}
                            onValueChange={(val) =>
                              updateStatus.mutate({ userId: u.user_id, status: val as ApprovalStatus })
                            }
                          >
                            <SelectTrigger className="w-[130px] h-8 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="approved">Aprovar</SelectItem>
                              <SelectItem value="rejected">Rejeitar</SelectItem>
                              <SelectItem value="pending">Pendente</SelectItem>
                            </SelectContent>
                          </Select>
                          {isAdmin && (
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive">
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Excluir usuário?</AlertDialogTitle>
                                  <AlertDialogDescription>Esta ação é permanente.</AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => deleteUser.mutate(u.user_id)} className="bg-destructive">Excluir</AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          )}
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {detailsUserId && (
        <UserApprovalDetailsDialog
          open={!!detailsUserId}
          onOpenChange={(o) => !o && setDetailsUserId(null)}
          userId={detailsUserId}
        />
      )}
    </div>

  );
};

export default Admin;
