import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, CheckCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNotifications } from "@/hooks/useNotifications";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useFormatters } from "@/lib/formatters";
import { registrationNotificationUrl } from "@/lib/registrationNotification";

const NOTIFICATION_CATEGORY_LABELS: Record<string, string> = {
  installation_photo: "Instalação",
  store_occurrence_report: "Ocorrências",
  ocorrencia_resolvida: "Ocorrências",
  store_maintenance_request: "Portal da Loja",
  store_replacement_request: "Portal da Loja",
  store_compliance_check: "Portal da Loja",
};

const CATEGORY_ORDER = ["Instalação", "Ocorrências", "Portal da Loja", "Outros"];

function getCategoryLabel(type: string): string {
  return NOTIFICATION_CATEGORY_LABELS[type] ?? "Outros";
}

const SHORT_LABELS: Record<string, string> = {
  "Instalação": "Instalação",
  "Ocorrências": "Ocorr.",
  "Portal da Loja": "Portal",
  "Outros": "Outros",
};

export default function NotificationBell() {
  const { t } = useTranslation();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const fmt = useFormatters();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleClick = async (notif: (typeof notifications)[0]) => {
    if (!notif.read) {
      await markAsRead(notif.id);
    }
    const actionUrl = registrationNotificationUrl(notif);
    if (actionUrl) {
      navigate(actionUrl);
    }
    setOpen(false);
  };

  const groupedNotifications = useMemo(() => {
    const groups: Record<string, typeof notifications> = {};
    notifications.slice(0, 50).forEach((n) => {
      const cat = getCategoryLabel(n.type);
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(n);
    });
    return CATEGORY_ORDER.filter((cat) => groups[cat]?.length > 0).map((cat) => ({
      label: cat,
      items: groups[cat],
      unread: groups[cat].filter((n) => !n.read).length,
    }));
  }, [notifications]);

  const defaultTab = groupedNotifications[0]?.label ?? "Outros";

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          size="icon"
          variant="outline"
          className="relative h-8 w-8 sm:h-9 sm:w-9 bg-card text-foreground border-border shadow-lg hover:bg-accent"
        >
          <Bell className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 flex items-center justify-center w-4 h-4 text-[10px] font-bold text-white bg-destructive rounded-full">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between px-3 py-2 border-b">
          <span className="text-sm font-semibold">{t("notifications.title", { defaultValue: "Notificações" })}</span>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs gap-1 text-muted-foreground hover:text-foreground"
              onClick={(e) => {
                e.stopPropagation();
                markAllAsRead();
              }}
            >
              <CheckCheck className="w-3 h-3" />
              {t("notifications.markAllAsRead", { defaultValue: "Marcar todas" })}
            </Button>
          )}
        </div>

        {notifications.length === 0 ? (
          <div className="px-4 py-8 text-center text-sm text-muted-foreground">
            {t("notifications.noNotifications", { defaultValue: "Nenhuma notificação" })}
          </div>
        ) : (
          <Tabs defaultValue={defaultTab} className="w-full">
            <TabsList className="w-full justify-start h-auto p-1 rounded-none bg-muted/40 border-b overflow-x-auto flex-nowrap">
              {groupedNotifications.map((group) => (
                <TabsTrigger
                  key={group.label}
                  value={group.label}
                  className="text-[11px] px-2 py-1.5 gap-1.5 flex-shrink-0 data-[state=active]:bg-background"
                >
                  {SHORT_LABELS[group.label] ?? group.label}
                  {group.unread > 0 && (
                    <span className="inline-flex items-center justify-center min-w-[16px] h-4 px-1 text-[9px] font-bold text-white bg-destructive rounded-full">
                      {group.unread > 9 ? "9+" : group.unread}
                    </span>
                  )}
                </TabsTrigger>
              ))}
            </TabsList>

            {groupedNotifications.map((group) => (
              <TabsContent key={group.label} value={group.label} className="mt-0">
                <ScrollArea className="h-[360px]">
                  {group.items.map((notif) => (
                    <DropdownMenuItem
                      key={notif.id}
                      className="flex items-start gap-2 px-3 py-2.5 cursor-pointer rounded-none border-b border-border/30 last:border-0"
                      onClick={() => handleClick(notif)}
                    >
                      {!notif.read ? (
                        <span className="mt-1.5 w-2 h-2 rounded-full bg-primary flex-shrink-0" />
                      ) : (
                        <span className="mt-1.5 w-2 h-2 flex-shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium leading-tight truncate">{notif.title}</p>
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{notif.body}</p>
                        <p className="text-[10px] text-muted-foreground/70 mt-1">
                          {fmt.relative(new Date(notif.created_at))}
                        </p>
                      </div>
                    </DropdownMenuItem>
                  ))}
                </ScrollArea>
              </TabsContent>
            ))}
          </Tabs>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
