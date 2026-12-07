import { Info } from "lucide-react";
import { useTranslation } from "react-i18next";
import { SYSTEM_ACCESS_URL } from "@/lib/publicAppOrigin";
import { cn } from "@/lib/utils";

export interface InviteAccessNoticeProps { className?: string }

/** Highlighted notice telling invitees which address to use after signing up. */
export function InviteAccessNotice({ className }: InviteAccessNoticeProps) {
  const { t } = useTranslation();
  const text = t("invite.accessNotice", { defaultValue: `Depois de cadastrado, você irá acessar o sistema pelo endereço: ${SYSTEM_ACCESS_URL}` });
  const [before, after] = text.split(SYSTEM_ACCESS_URL);
  return (
    <div role="note" className={cn("flex gap-2 rounded-lg border border-primary/30 bg-primary/10 p-3 text-sm text-foreground", className)}>
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
      <p>
        {before}
        {after !== undefined && <a href={SYSTEM_ACCESS_URL} target="_blank" rel="noreferrer" className="font-semibold text-primary underline break-all">{SYSTEM_ACCESS_URL}</a>}
        {after}
      </p>
    </div>
  );
}
