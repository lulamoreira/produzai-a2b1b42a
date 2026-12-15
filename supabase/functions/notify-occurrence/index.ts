import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  hashIdempotencyKey,
  sendTemplateEmailAndLog,
} from "../_shared/transactional-email-templates/send-and-log.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

/** Replace {var} placeholders in a template string */
function applyVars(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, key) => vars[key] ?? `{${key}}`);
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { record, event_type } = await req.json();
    if (!record) return new Response("No record", { status: 400, headers: corsHeaders });

    const eventType = event_type || "created";

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    const campaignId = record.campaign_id;
    const occurrenceId = record.id;

    const isGeral = record.location_in_store === "GERAL - NA LOJA TODA";

    const [campaignRes, storeRes, pieceRes, motiveRes, emailsRes, statusRes, sysMessagesRes] = await Promise.all([
      supabase.from("campaigns").select("name, client_id, clients(name, agencies(name))").eq("id", campaignId).single(),
      supabase.from("client_stores").select("name, nickname").eq("id", record.store_id).single(),
      !isGeral && record.piece_id
        ? supabase.from("campaign_pieces").select("name").eq("id", record.piece_id).single()
        : Promise.resolve({ data: null }),
      record.motive_id
        ? supabase.from("occurrence_motives").select("description").eq("id", record.motive_id).single()
        : Promise.resolve({ data: null }),
      supabase.from("campaign_notification_emails").select("email").eq("campaign_id", campaignId),
      record.status
        ? supabase.from("occurrence_statuses").select("label, color").eq("value", record.status).maybeSingle()
        : Promise.resolve({ data: null }),
      supabase.from("system_messages").select("key, content").eq("category", "email").is("agency_id", null),
    ]);

    const emails = emailsRes.data?.map((e: any) => e.email) || [];

    // Also include the reporter's email if present (store person who created the occurrence)
    const reporterEmail = record.reporter_email;
    if (reporterEmail && !emails.includes(reporterEmail)) {
      emails.push(reporterEmail);
    }

    if (emails.length === 0) {
      return new Response(JSON.stringify({ message: "No notification emails configured" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const campaign = campaignRes.data;
    const store = storeRes.data;
    const piece = pieceRes.data;
    const motive = motiveRes.data;
    const statusData = statusRes.data;
    const clientName = (campaign as any)?.clients?.name || "—";
    const agencyName = (campaign as any)?.clients?.agencies?.name || null;
    const storeName = store?.nickname || store?.name || "—";
    const campaignName = campaign?.name || "—";
    const pieceName = isGeral ? "GERAL - NA LOJA TODA" : (piece?.name || "—");
    const motiveDesc = motive?.description || "—";
    const statusLabel = statusData?.label || record.status || undefined;
    const statusColor = statusData?.color || "#6366f1";
    const description = record.description || undefined;
    const actionsTaken = record.actions_taken || undefined;
    const expectedResolutionDate = record.expected_resolution_date
      ? new Date(record.expected_resolution_date).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })
      : undefined;
    const date = new Date(record.created_at || new Date().toISOString()).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
    const shortId = occurrenceId?.substring(0, 8) || "";

    const publicUrl = occurrenceId
      ? `https://produzai.lovable.app/ocorrencia/${occurrenceId}`
      : undefined;

    // Build system messages map
    const sysMap: Record<string, string> = {};
    for (const msg of (sysMessagesRes.data || []) as any[]) {
      sysMap[msg.key] = msg.content;
    }

    // Variable context for replacements
    const vars: Record<string, string> = {
      id: shortId,
      campaign: campaignName,
      client: clientName,
      store: storeName,
      piece: pieceName,
      motive: motiveDesc,
      date,
      status: statusLabel || "",
      description: description || "",
    };

    // Resolve texts from system_messages with variable substitution
    const subjectText = sysMap["email_occurrence_subject"]
      ? applyVars(sysMap["email_occurrence_subject"], vars)
      : undefined;
    const emailTitle = sysMap["email_occurrence_title"]
      ? applyVars(sysMap["email_occurrence_title"], vars)
      : undefined;
    const footerText = sysMap["email_occurrence_footer"]
      ? applyVars(sysMap["email_occurrence_footer"], vars)
      : undefined;
    const buttonText = sysMap["email_occurrence_button"]
      ? applyVars(sysMap["email_occurrence_button"], vars)
      : undefined;

    // Resolve banner based on event type
    let bannerText: string | undefined;
    if (eventType === "created" && sysMap["email_occurrence_new_banner"]) {
      bannerText = applyVars(sysMap["email_occurrence_new_banner"], vars);
    } else if (eventType === "status_changed" && sysMap["email_occurrence_status_banner"]) {
      bannerText = applyVars(sysMap["email_occurrence_status_banner"], vars);
    } else if (eventType === "updated" && sysMap["email_occurrence_updated_banner"]) {
      bannerText = applyVars(sysMap["email_occurrence_updated_banner"], vars);
    }

    // Send one transactional email per recipient
    const results = [];
    // Strip characters that could break the From header (same rule as before).
    const fromName = agencyName
      ? String(agencyName).trim().replace(/["<>\r\n]/g, "").slice(0, 80) || undefined
      : undefined;
    for (const email of emails) {
      // Hashed so the recipient address never appears in the key Lovable logs.
      const idempotencyKey = await hashIdempotencyKey(`occurrence-${eventType}-${occurrenceId}-${email}`);
      try {
        await sendTemplateEmailAndLog(supabase, "occurrence-notification", email, {
          idempotencyKey,
          fromName,
          templateData: {
            eventType,
            date,
            clientName,
            campaignName,
            storeName,
            pieceName,
            motiveDesc,
            statusLabel,
            statusColor,
            description,
            publicUrl,
            actionsTaken,
            expectedResolutionDate,
            subjectText,
            emailTitle,
            bannerText,
            footerText,
            buttonText,
          },
        });
        // A suppressed recipient is an expected outcome, not an error.
        results.push({ email, error: null });
      } catch (err) {
        results.push({ email, error: err instanceof Error ? err.message : String(err) });
      }
    }

    console.log("Occurrence notification sent:", { eventType, occurrenceId, recipients: emails.length });

    return new Response(
      JSON.stringify({ success: true, message: `Emails sent for ${emails.length} recipient(s)`, results }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (error) {
    console.error("Error in notify-occurrence:", error);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
