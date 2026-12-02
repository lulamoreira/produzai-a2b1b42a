import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { AppRole } from "./useUserRole";

export type UserWithRole = {
  user_id: string;
  email: string;
  display_name: string | null;
  company: string | null;
  role: AppRole;
  created_at: string;
  login_count?: number;
  last_seen_at?: string;
  approval_status?: string | null;
};

export function useAdminUsers() {
  return useQuery({
    queryKey: ["admin_users_list"],
    queryFn: async () => {
      // Fetch profiles
      const { data: profiles, error: pErr } = await supabase
        .from("profiles")
        .select("user_id, display_name, company, created_at, login_count, last_seen_at, approval_status");
      if (pErr) throw pErr;

      // Fetch roles
      const { data: roles, error: rErr } = await supabase
        .from("user_roles")
        .select("user_id, role");
      if (rErr) throw rErr;

      const roleMap = new Map(roles.map((r) => [r.user_id, r.role as AppRole]));

      return profiles.map((p) => ({
        user_id: p.user_id,
        email: "", // will be enriched if needed
        display_name: p.display_name,
        company: (p as any).company ?? null,
        role: roleMap.get(p.user_id) ?? "viewer",
        created_at: p.created_at,
        login_count: (p as any).login_count ?? 0,
        last_seen_at: (p as any).last_seen_at ?? null,
        approval_status: (p as any).approval_status ?? null,
      })) as UserWithRole[];
    },
    staleTime: 5 * 60 * 1000, // reference data — rarely changes
  });
}

export function useUpdateUserRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, newRole }: { userId: string; newRole: AppRole }) => {
      const { error } = await supabase
        .from("user_roles")
        .update({ role: newRole })
        .eq("user_id", userId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin_users_list"] });
      toast.success("Role atualizada com sucesso!");
    },
    onError: (error) => {
      toast.error("Erro ao atualizar role: " + error.message);
    },
  });
}
