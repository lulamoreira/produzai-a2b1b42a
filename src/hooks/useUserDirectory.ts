import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { supabasePaginate } from "@/lib/supabasePaginate";
import type { InviteSummary } from "@/lib/userFilters";

type InviteRow = {
  id: string;
  email: string | null;
  name: string | null;
  created_at: string;
  used_at: string | null;
  expires_at: string;
  invited_by_name: string | null;
};

/**
 * Diretório de apoio da tela de Usuários:
 *  - e-mail por usuário (profiles não guarda e-mail);
 *  - convite mais recente por e-mail.
 *
 * Somente leitura. Falha ao ler um e-mail isolado não derruba a tela:
 * o usuário simplesmente fica sem e-mail (e therefore sem vínculo de convite).
 */
export function useUserDirectory(enabled = true) {
  const emails = useQuery({
    queryKey: ["admin_user_emails"],
    queryFn: async () => {
      const { data: profiles, error } = await supabase.from("profiles").select("user_id");
      if (error) throw error;

      const pairs = await Promise.all(
        (profiles ?? []).map(async (p): Promise<[string, string] | null> => {
          try {
            const { data } = await supabase.rpc("get_user_email_admin" as any, {
              _user_id: p.user_id,
            });
            const email = typeof data === "string" ? data.trim().toLowerCase() : "";
            return email ? [p.user_id, email] : null;
          } catch {
            return null;
          }
        }),
      );

      const map = new Map<string, string>();
      for (const pair of pairs) {
        if (pair) map.set(pair[0], pair[1]);
      }
      return map;
    },
    enabled,
    staleTime: 5 * 60_000,
  });

  const invites = useQuery({
    queryKey: ["admin_invites_directory"],
    queryFn: async () => {
      const rows = await supabasePaginate<InviteRow>((from, to) =>
        supabase
          .from("invites")
          .select("id, email, name, created_at, used_at, expires_at, invited_by_name", {
            count: "exact",
          })
          .order("created_at", { ascending: false })
          .order("id")
          .range(from, to),
      );

      // rows já vêm do mais recente para o mais antigo: o primeiro por e-mail é o convite atual.
      const map = new Map<string, InviteSummary>();
      for (const row of rows) {
        const email = (row.email || "").trim().toLowerCase();
        if (!email || map.has(email)) continue;
        map.set(email, {
          email,
          createdAt: row.created_at,
          usedAt: row.used_at,
          expiresAt: row.expires_at,
          name: row.name,
          invitedByName: row.invited_by_name,
        });
      }
      return map;
    },
    enabled,
    staleTime: 60_000,
  });

  return {
    emailByUserId: emails.data ?? new Map<string, string>(),
    invitesByEmail: invites.data ?? new Map<string, InviteSummary>(),
    isLoading: emails.isLoading || invites.isLoading,
  };
}
