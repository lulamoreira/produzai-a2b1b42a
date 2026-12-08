import { assertStoredImage } from "@/lib/assertStoredImage";
import { useState, useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useAddCampaignPiece, useUpdateCampaignPiece } from "@/hooks/useMultiClientData";
import { supabase } from "@/integrations/supabase/client";
import { compressImage } from "@/lib/compressImage";
import { Plus, Upload, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import ImportSpecFromCampaign from "./ImportSpecFromCampaign";
import CopySpecFromPiece from "./CopySpecFromPiece";

import { useQueryClient } from "@tanstack/react-query";
import { disambiguateKitPieceNames } from "@/lib/disambiguateKitPieces";
import { ensureCampaignLocations } from "@/lib/ensureCampaignLocations";
import { supabasePaginate } from "@/lib/supabasePaginate";
import { findCodeConflicts, parseItemCode } from "@/lib/itemCodeConflicts";
import { useCodeConflictConfirm } from "@/hooks/useCodeConflictConfirm";
import { CodeConflictHint } from "@/components/pieces/CodeConflictHint";

interface AddPieceDialogProps {
  existingPieces: any[];
  customFieldLabels?: (string | null)[];
  campaignId?: string;
  clientId?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  initialPiece?: any;
  addPieceMutation?: any;
  updatePieceMutation?: any;
  preserveScrollOnClose?: boolean;
  onBeforeSave?: () => void;
  hideTrigger?: boolean;
  existingKits?: any[];

}

const AddPieceDialog = ({ 
  existingPieces, 
  customFieldLabels, 
  campaignId, 
  clientId,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  initialPiece,
  addPieceMutation,
  updatePieceMutation,
  preserveScrollOnClose = false,
  onBeforeSave,
  hideTrigger = false,
  existingKits
}: AddPieceDialogProps) => {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [internalOpen, setInternalOpen] = useState(false);
  
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setOpen = controlledOnOpenChange !== undefined ? controlledOnOpenChange : setInternalOpen;

  const [form, setForm] = useState({ 
    code: "", 
    category: "", 
    sub_location: "",
    name: "", 
    width: "",
    height: "",
    length: "",
    image_url: "", 
    specification: t("pieces.videManual"), 
    installation_instructions: t("pieces.noSpecificInfo"),
    custom_field_1: "",
    custom_field_2: "",
    custom_field_3: "",
    custom_field_4: "",
    custom_field_5: "",
    kit_only: false,
    is_new: false,
    store_category: "",
  });
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [allCategories, setAllCategories] = useState<string[]>([]);
  
  // Sublocais cadastrados nesta campanha (para sugestões por Local)
  const [registeredSubs, setRegisteredSubs] = useState<{ location: string; name: string }[]>([]);
  useEffect(() => {
    if (!open || !campaignId) { setRegisteredSubs([]); return; }
    let cancelled = false;
    (async () => {
      try {
        const [locs, subs] = await Promise.all([
          supabasePaginate<{ id: string; name: string }>((from, to) =>
            supabase.from("campaign_piece_locations").select("id, name", { count: "exact" })
              .eq("campaign_id", campaignId).order("id").range(from, to)),
          supabasePaginate<{ id: string; location_id: string; name: string }>((from, to) =>
            supabase.from("campaign_piece_sub_locations").select("id, location_id, name", { count: "exact" })
              .eq("campaign_id", campaignId).order("id").range(from, to)),
        ]);
        const nameById = new Map(locs.map((l) => [l.id, (l.name || "").trim().toUpperCase()]));
        if (!cancelled) setRegisteredSubs(subs.map((s) => ({ location: nameById.get(s.location_id) || "", name: (s.name || "").trim() })).filter((s) => s.location && s.name));
      } catch (err) {
        console.error("Falha ao carregar sublocais:", err);
      }
    })();
    return () => { cancelled = true; };
  }, [open, campaignId]);

  const subLocationSuggestions = useMemo(() => {
    const cat = form.category.trim().toUpperCase();
    if (!cat) return [];
    const fromPieces = (Array.isArray(existingPieces) ? existingPieces : [])
      .filter((p: any) => (p.category || "").toString().trim().toUpperCase() === cat)
      .map((p: any) => (p.sub_location || "").toString().trim());
    const fromRegistry = registeredSubs.filter((s) => s.location === cat).map((s) => s.name);
    return Array.from(new Set([...fromRegistry, ...fromPieces].filter(Boolean))).sort((a, b) => a.localeCompare(b));
  }, [form.category, existingPieces, registeredSubs]);

  const focusLocation = Boolean(initialPiece?.__focusLocation);

  const addCampaignPiece = useAddCampaignPiece();
  const updateCampaignPiece = useUpdateCampaignPiece();
  
  const addPieceAction = addPieceMutation || addCampaignPiece;
  const updatePieceAction = updatePieceMutation || updateCampaignPiece;

  useEffect(() => {
    if (initialPiece) {
      const [w, h, l] = (initialPiece.size || "").split(/[x×]/i).map((s: string) => s.trim());
      setForm({
        code: String(initialPiece.code || ""),
        category: initialPiece.category || "",
        sub_location: initialPiece.sub_location || "",
        name: initialPiece.name || "",
        width: w || "",
        height: h || "",
        length: l || "",
        image_url: initialPiece.image_url || "",
        specification: initialPiece.specification || t("pieces.videManual"),
        installation_instructions: initialPiece.installation_instructions || t("pieces.noSpecificInfo"),
        custom_field_1: initialPiece.custom_field_1 || "",
        custom_field_2: initialPiece.custom_field_2 || "",
        custom_field_3: initialPiece.custom_field_3 || "",
        custom_field_4: initialPiece.custom_field_4 || "",
        custom_field_5: initialPiece.custom_field_5 || "",
        kit_only: initialPiece.kit_only ?? false,
        is_new: initialPiece.is_new ?? false,
        store_category: initialPiece.store_category || "",
      });
      setPreviewUrl(initialPiece.image_url || null);
    } else {
      setForm({ 
        code: "", 
        category: "", 
    sub_location: "",
        name: "", 
        width: "",
        height: "",
        length: "",
        image_url: "", 
        specification: t("pieces.videManual"), 
        installation_instructions: t("pieces.noSpecificInfo"),
        custom_field_1: "",
        custom_field_2: "",
        custom_field_3: "",
        custom_field_4: "",
        custom_field_5: "",
        kit_only: false,
        is_new: false,
        store_category: "",
      });
      setPreviewUrl(null);
    }
  }, [initialPiece, open, t]);

  useEffect(() => {
    const fetchAllCategories = async () => {
      try {
        // Scope to the current client's campaigns to avoid leaking other clients' categories.
        let campaignIds: string[] = [];
        if (clientId) {
          const { data: camps, error: cErr } = await supabase
            .from("campaigns")
            .select("id")
            .eq("client_id", clientId);
          if (cErr) throw cErr;
          campaignIds = (camps ?? []).map((c: { id: string }) => c.id);
        } else if (campaignId) {
          campaignIds = [campaignId];
        } else {
          setAllCategories([]);
          return;
        }

        if (campaignIds.length === 0) {
          setAllCategories([]);
          return;
        }

        const { data, error } = await supabase
          .from("campaign_pieces")
          .select("category")
          .in("campaign_id", campaignIds)
          .not("category", "is", null)
          .neq("category", "");

        if (error) throw error;

        const uniqueCats = Array.from(
          new Set(
            data.map((p: any) => p.category.toString().trim().toUpperCase())
          )
        ).sort();

        setAllCategories(uniqueCats);
      } catch (error) {
        console.error("Error fetching all categories:", error);
      }
    };

    if (open) {
      fetchAllCategories();
    }
  }, [open, clientId, campaignId]);


  const maxCode = Math.max(
    Array.isArray(existingPieces)
      ? existingPieces.reduce((max, p) => Math.max(max, Number(p.code) || 0), 0)
      : 0,
    Array.isArray(existingKits)
      ? existingKits.reduce((max, k) => Math.max(max, Number(k.code) || 0), 0)
      : 0
  );

  // Código digitado manualmente: aviso inline quando inválido ou repetido.
  const { confirmCode, dialog: codeConflictDialog } = useCodeConflictConfirm();
  const typedCode = form.code.trim();
  const parsedCode = parseItemCode(typedCode);
  const codeInvalid = typedCode !== "" && parsedCode === null;
  const originalCode = initialPiece ? Number(initialPiece.code) : null;
  const codeChanged = parsedCode !== null && parsedCode !== originalCode;
  const localCodeConflicts = codeChanged
    ? findCodeConflicts(
        parsedCode,
        { pieces: Array.isArray(existingPieces) ? existingPieces : [], kits: Array.isArray(existingKits) ? existingKits : [] },
        { pieceId: initialPiece?.id },
      )
    : [];

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const compressed = await compressImage(file, 800, 0.6);
      const path = `piece-${Date.now()}.jpg`;

      const { error: uploadError } = await supabase.storage
        .from("piece-images")
        .upload(path, compressed, { upsert: true, contentType: "image/jpeg" });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage.from("piece-images").getPublicUrl(path);
      await assertStoredImage(urlData.publicUrl);
      setForm((f) => ({ ...f, image_url: urlData.publicUrl }));
      setPreviewUrl(urlData.publicUrl);
      toast.success(t("imageUpload.uploadSuccess"));
    } catch (err: any) {
      toast.error(t("imageUpload.uploadError", { message: err.message }));
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveImage = () => {
    setForm((f) => ({ ...f, image_url: "" }));
    setPreviewUrl(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!form.width || !form.height) {
      toast.error("Largura e Altura são obrigatórios.");
      return;
    }

    if (codeInvalid) {
      toast.error("Código inválido. Use um número inteiro maior que zero.");
      return;
    }
    if (codeChanged && parsedCode !== null) {
      const ok = await confirmCode(campaignId, parsedCode, { pieceId: initialPiece?.id }, localCodeConflicts);
      if (!ok) return;
    }

    const size = [form.width, form.height, form.length]
      .map(v => v?.trim())
      .filter(Boolean)
      .join("×");

    const pieceData = {
      code: parsedCode ?? (initialPiece ? Number(initialPiece.code) || (maxCode + 1) : (maxCode + 1)),
      category: form.category.toUpperCase(),
      name: form.name,
      size: size,
      image_url: form.image_url || null,
      specification: form.specification,
      installation_instructions: form.installation_instructions,
      campaign_id: campaignId as string,
      custom_field_1: form.custom_field_1 || null,
      custom_field_2: form.custom_field_2 || null,
      custom_field_3: form.custom_field_3 || null,
      custom_field_4: form.custom_field_4 || null,
      custom_field_5: form.custom_field_5 || null,
      store_category: form.store_category || null,
      ...(campaignId ? { sub_location: form.sub_location.trim() || null } : {}),
    };

    try {
      onBeforeSave?.();
      if (initialPiece) {
        await updatePieceAction.mutateAsync({
          id: initialPiece.id,
          ...pieceData,
          kit_only: form.kit_only,
          is_new: form.is_new,
        });
        toast.success(t("pieces.pieceUpdated"));
      } else {
        await addPieceAction.mutateAsync({
          ...pieceData,
          display_order: maxCode + 1,
          is_mockup: false,
          kit_only: form.kit_only,
          is_new: form.is_new,
        });
      }
      // Desambiguação automática de nomes de peças de kit (idempotente).
      if (campaignId) {
        try {
          await disambiguateKitPieceNames(campaignId);
          await ensureCampaignLocations(campaignId);
          qc.invalidateQueries({ queryKey: ["campaign_pieces", campaignId] });
          qc.invalidateQueries({ queryKey: ["campaign_piece_locations"] });
          qc.invalidateQueries({ queryKey: ["campaign_piece_sub_locations"] });
        } catch (err) {
          console.error("Falha na desambiguação de nomes de peças de kit:", err);
        }
      }
      setOpen(false);
    } catch (error) {
      // toast.error is already handled by mutations
    }
  };

  return (
    <>
    {codeConflictDialog}
    <Dialog open={open} onOpenChange={setOpen}>
      {!initialPiece && !hideTrigger && (
        <DialogTrigger asChild>
          <Button size="sm" className="text-[10px] sm:text-xs gap-1 bg-primary hover:bg-primary/90 text-primary-foreground">
            <Plus className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> {t("pieces.newPiece")}
          </Button>
        </DialogTrigger>
      )}
      <DialogContent
        className="flex flex-col max-h-[90vh] overflow-hidden sm:max-w-[600px] p-0"
        onCloseAutoFocus={(event) => {
          if (preserveScrollOnClose) event.preventDefault();
        }}
      >
        <div className="p-6 pb-2 border-b shrink-0">
          <DialogHeader>
            <DialogTitle className="font-display">
              {initialPiece ? t("pieces.editPieceTitle") : t("pieces.addPieceTitle")}
            </DialogTitle>
          </DialogHeader>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="overflow-y-auto flex-1 px-6 py-4 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">{t("common.code")}</label>
                <Input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  step={1}
                  placeholder={String(maxCode + 1)}
                  value={form.code}
                  aria-invalid={codeInvalid || localCodeConflicts.length > 0}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                />
                <CodeConflictHint conflicts={localCodeConflicts} invalid={codeInvalid} />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">Localização na Loja</label>
                <Input
                  required
                  list="piece-categories-list"
                  autoFocus={focusLocation}
                  placeholder={t("pieces.pieceCategoryPlaceholder")}
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value.toUpperCase() })}
                />
                <datalist id="piece-categories-list">
                  {Array.from(
                    new Set([
                      ...allCategories,
                      ...(Array.isArray(existingPieces) ? existingPieces : [])
                        .map((p: any) => (p.category || "").toString().trim().toUpperCase())
                        .filter(Boolean)
                    ])
                  )
                    .sort()
                    .map((cat) => (
                      <option key={cat} value={cat} />
                    ))}
                </datalist>
              </div>
            </div>
            {campaignId && (
              <div className="space-y-2">
                <label htmlFor="piece-sub-location" className="text-xs font-medium text-muted-foreground">Sublocal (opcional)</label>
                <Input
                  id="piece-sub-location"
                  list="piece-sub-locations-list"
                  placeholder="Ex.: Shelftalk"
                  value={form.sub_location}
                  onChange={(e) => setForm({ ...form, sub_location: e.target.value })}
                />
                <datalist id="piece-sub-locations-list">
                  {subLocationSuggestions.map((s) => <option key={s} value={s} />)}
                </datalist>
                <p className="text-[11px] text-muted-foreground">Aparece na tabela como Local / Sublocal</p>
              </div>
            )}
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">{t("common.name")}</label>
              <Input
                required
                placeholder={t("pieces.pieceNamePlaceholder")}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">Largura</label>
                <Input
                  required
                  value={form.width}
                  onChange={(e) => setForm({ ...form, width: e.target.value })}
                  placeholder="Ex: 40"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">Altura</label>
                <Input
                  required
                  value={form.height}
                  onChange={(e) => setForm({ ...form, height: e.target.value })}
                  placeholder="Ex: 10"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">Comprimento</label>
                <Input
                  value={form.length}
                  onChange={(e) => setForm({ ...form, length: e.target.value })}
                  placeholder="Ex: 5 (opcional)"
                />
              </div>
            </div>

            {/* Kit piece toggle — only show when creating new piece OR when editing a kit_only piece */}
            {(!initialPiece || initialPiece.kit_only) && (
              <div className="flex items-center justify-between p-3 rounded-lg border border-primary/20 bg-primary/5">
                <div>
                  <label className="text-xs font-medium text-foreground">Peça de Kit</label>
                  <p className="text-[10px] text-muted-foreground">
                    Peças de kit são componentes internos de um Kit. Cada peça de kit pertence a exatamente um kit e não aparece no rateio individualmente.
                  </p>
                </div>
                <Switch
                  checked={form.kit_only}
                  onCheckedChange={(val) => setForm({ ...form, kit_only: val })}
                />
              </div>
            )}
            {/* Is New toggle */}
            <div className="flex items-center justify-between p-3 rounded-lg border border-green-500/20 bg-green-500/5">
              <div>
                <label className="text-xs font-medium text-foreground">Peça Nova</label>
                <p className="text-[10px] text-muted-foreground">
                  Marque se esta é uma peça nova nesta campanha (exibe badge "Novo").
                </p>
              </div>
              <Switch
                checked={form.is_new}
                onCheckedChange={(val) => setForm({ ...form, is_new: val })}
              />
            </div>
            {/* Store category (Modelo de Loja) */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">Modelo de Loja</label>
              <Input
                list="piece-store-models-datalist"
                value={form.store_category}
                onChange={(e) => setForm({ ...form, store_category: e.target.value })}
                placeholder="Ex: CONCEITO, PREMIUM (deixe vazio para todas as lojas)"
              />
              <datalist id="piece-store-models-datalist">
                {Array.from(
                  new Set(
                    (existingPieces || [])
                      .map((p: any) => (p?.store_category || "").trim())
                      .filter(Boolean)
                  )
                ).sort().map((m) => (
                  <option key={m} value={m} />
                ))}
              </datalist>
            </div>


            {customFieldLabels?.map((label, i) => {
              if (!label) return null;
              const fieldName = `custom_field_${i + 1}`;
              return (
                <div key={fieldName} className="space-y-2">
                  <label className="text-xs font-medium text-muted-foreground">{label}</label>
                  <Input
                    value={(form as any)[fieldName]}
                    onChange={(e) => setForm({ ...form, [fieldName]: e.target.value })}
                    placeholder={t("pieces.enterCustomFieldValue", { label })}
                  />
                </div>
              );
            })}

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <label className="text-xs font-medium text-muted-foreground">{t("pieces.specification")}</label>
                <div className="flex items-center gap-1">
                  <CopySpecFromPiece
                    pieces={Array.isArray(existingPieces) ? existingPieces : []}
                    campaignId={campaignId}
                    excludePieceId={initialPiece?.id}
                    onSelect={(specification, imageUrl) => {
                      setForm((f) => ({
                        ...f,
                        specification,
                        ...(imageUrl ? { image_url: imageUrl } : {}),
                      }));
                      if (imageUrl) setPreviewUrl(imageUrl);
                    }}
                  />

                  {clientId && campaignId && (
                    <ImportSpecFromCampaign
                      clientId={clientId}
                      currentCampaignId={campaignId}
                      onImport={({ specification }) =>
                        setForm((f) => ({ ...f, specification }))
                      }
                    />
                  )}
                </div>
              </div>

              <Textarea
                value={form.specification}
                onChange={(e) => setForm({ ...form, specification: e.target.value })}
                placeholder={t("pieces.videManual")}
                className="min-h-[80px]"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">{t("pieces.installationInstructions")}</label>
              <Textarea
                value={form.installation_instructions}
                onChange={(e) => setForm({ ...form, installation_instructions: e.target.value })}
                className="min-h-[80px]"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground mb-1 block">{t("pieces.piecePhoto")}</label>
              {previewUrl ? (
                <div className="relative group">
                  <img
                    src={previewUrl}
                    alt="Preview"
                    className="w-full h-48 object-contain rounded-lg border border-border bg-muted/30"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    className="absolute top-2 right-2 h-8 px-2 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={handleRemoveImage}
                  >
                    <X className="w-4 h-4 mr-1" /> {t("common.remove")}
                  </Button>
                </div>
              ) : (
                <div className="relative">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    disabled={uploading}
                  />
                  <div className="flex flex-col items-center justify-center gap-2 px-4 py-8 rounded-lg border-2 border-dashed border-border hover:border-primary/50 transition-colors bg-muted/20">
                    <Upload className="w-6 h-6 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">
                      {uploading ? t("common.sending") : t("common.clickOrDrag")}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="border-t pt-4 px-6 pb-6 shrink-0 flex gap-3">
            <Button type="button" variant="outline" className="flex-1" onClick={() => setOpen(false)} disabled={uploading}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" className="flex-1" disabled={addPieceAction.isPending || updatePieceAction.isPending || uploading}>
              {(addPieceAction.isPending || updatePieceAction.isPending) ? t("common.loading") : t("common.save")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
    </>
  );
};

export default AddPieceDialog;
