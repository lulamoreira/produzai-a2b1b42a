/** Single source of the system-access invite text (PT-BR, used by mailto and clipboard). */
import { format } from "date-fns";
import { SYSTEM_ACCESS_URL } from "@/lib/publicAppOrigin";

export const INVITE_ACCESS_NOTICE = `Depois de cadastrado, você irá acessar o sistema pelo endereço: ${SYSTEM_ACCESS_URL}`;

export interface InviteMessageInput {
  name?: string | null;
  inviterName?: string | null;
  personalMessage?: string | null;
  joinUrl: string;
  expiresAt?: string | Date | null;
  resend?: boolean;
  /** Optional numbered steps, placed after the IMPORTANT line. */
  steps?: string[];
}

export function buildInviteMessage(i: InviteMessageInput): string {
  const name = i.name?.trim();
  const blocks: string[] = [name ? `Olá, ${name}!` : "Olá!"];
  if (i.personalMessage?.trim()) blocks.push(i.personalMessage.trim());
  blocks.push(
    i.resend
      ? "Estamos reenviando seu convite para acessar o ProduzAI — plataforma de gestão de campanhas PDV."
      : `Você foi convidado${i.inviterName?.trim() ? ` por ${i.inviterName.trim()}` : ""} para acessar o ProduzAI — plataforma de gestão de campanhas PDV.`,
  );
  blocks.push(`Para criar sua conta, clique no link abaixo:\n${i.joinUrl}`);
  blocks.push(`IMPORTANTE: ${INVITE_ACCESS_NOTICE}`);
  if (i.steps?.length) blocks.push(["Passos simples:", ...i.steps.map((s, n) => `${n + 1}. ${s}`)].join("\n"));
  if (i.expiresAt) blocks.push(`Convite válido até: ${format(new Date(i.expiresAt), "dd/MM/yyyy")}`);
  blocks.push("Qualquer dúvida, responda este e-mail.");
  return blocks.join("\n\n");
}
