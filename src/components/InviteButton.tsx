import { useState } from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useUserRole } from "@/hooks/useUserRole";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Link2, Check } from "lucide-react";
import { toast } from "sonner";
import { buildInviteMessage } from "@/lib/inviteMessage";
import { buildPublicAppUrl } from "@/lib/publicAppOrigin";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export function InviteButton() {
  const { user } = useAuth();
  const { isAdminOrMaster } = useUserRole();
  const { agencyId, clientId } = useParams();
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [lastUrl, setLastUrl] = useState<string | null>(null);

  if (!isAdminOrMaster) return null;
  if (!agencyId || !clientId) return null;

  const handleInvite = async () => {
    if (loading) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("invites" as any)
        .insert({
          created_by: user!.id,
          agency_id: agencyId,
          client_id: clientId || null,
        })
        .select("token")
        .single();

      if (error) throw error;

      const url = buildPublicAppUrl(`/auth?invite=${(data as any).token}`);
      await navigator.clipboard.writeText(buildInviteMessage({ joinUrl: url }));
      setCopied(true);
      setLastUrl(url);
      toast.success("Convite copiado (mensagem com link e endereço de acesso)");
      setTimeout(() => setCopied(false), 2500);
    } catch (err) {
      console.error("Invite error:", err);
      toast.error("Erro ao gerar convite");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center gap-1">
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          size="icon"
          variant="outline"
          className="h-8 w-8 sm:h-9 sm:w-auto sm:px-3 sm:gap-1 bg-card text-foreground border-border shadow-lg hover:bg-accent"
          onClick={handleInvite}
          disabled={loading}
        >
          {copied ? (
            <Check className="w-3.5 h-3.5" />
          ) : (
            <Link2 className="w-3.5 h-3.5" />
          )}
          <span className="hidden sm:inline text-xs font-semibold">
            {copied ? "Copiado!" : "Convite"}
          </span>
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        <p>Copiar convite (mensagem com link) para este cliente</p>
      </TooltipContent>
    </Tooltip>
    {lastUrl && (
      <Button size="sm" variant="ghost" className="h-8 text-xs" onClick={() => navigator.clipboard.writeText(lastUrl).then(() => toast.success("Link copiado"))}>
        Copiar só o link
      </Button>
    )}
    </div>
  );
}
