interface RegistrationNotification {
  type: string;
  body: string;
  action_url: string | null;
  metadata: Record<string, unknown>;
}

/** Old signup alerts contain only a name. Never guess an ID from their recipient. */
export function registrationNotificationUrl(notification: RegistrationNotification): string | null {
  if (notification.type !== "novo_usuario_pendente") return notification.action_url;
  const params = new URLSearchParams({ tab: "users" });
  const userId = notification.metadata.new_user_id;
  if (typeof userId === "string" && userId.trim()) {
    params.set("userId", userId);
  } else {
    const match = notification.body.match(/^(.+) se cadastrou e aguarda aprovação\.$/);
    if (match?.[1]) params.set("registrationName", match[1]);
  }
  return `/admin?${params.toString()}`;
}

/** Name-only legacy alerts open an editor only when exactly one visible user matches. */
export function registrationUsers<T extends { user_id: string; display_name: string | null }>(
  users: T[], userId: string | null, name: string | null,
): T[] {
  if (userId) return users.filter((user) => user.user_id === userId);
  if (name) return users.filter((user) => user.display_name === name);
  return users;
}