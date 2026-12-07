export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      _backup_showcase_count: {
        Row: {
          backed_up_at: string
          backup_id: string
          client_id: string
          previous_showcase_count: number | null
          store_id: string
        }
        ComputedFields: never
        Insert: {
          backed_up_at?: string
          backup_id: string
          client_id: string
          previous_showcase_count?: number | null
          store_id: string
        }
        Update: {
          backed_up_at?: string
          backup_id?: string
          client_id?: string
          previous_showcase_count?: number | null
          store_id?: string
        }
        Relationships: []
      }
      activity_logs: {
        Row: {
          action: string
          campaign_id: string
          created_at: string
          details: string | null
          id: string
          module: string
          store_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          campaign_id: string
          created_at?: string
          details?: string | null
          id?: string
          module: string
          store_id: string
          user_id: string
        }
        Update: {
          action?: string
          campaign_id?: string
          created_at?: string
          details?: string | null
          id?: string
          module?: string
          store_id?: string
          user_id?: string
        }
        Relationships: []
      }
      agencies: {
        Row: {
          color: string | null
          created_at: string
          deleted_at: string | null
          id: string
          interface_mode: string
          logo_url: string | null
          name: string
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          interface_mode?: string
          logo_url?: string | null
          name: string
        }
        Update: {
          color?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          interface_mode?: string
          logo_url?: string | null
          name?: string
        }
        Relationships: []
      }
      agency_supplier_audit_log: {
        Row: {
          agency_id: string | null
          changed_by: string | null
          changed_fields: string[] | null
          created_at: string
          id: string
          new_data: Json | null
          old_data: Json | null
          operation: string
          source: string
          supplier_id: string | null
        }
        ComputedFields: never
        Insert: {
          agency_id?: string | null
          changed_by?: string | null
          changed_fields?: string[] | null
          created_at?: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          operation: string
          source?: string
          supplier_id?: string | null
        }
        Update: {
          agency_id?: string | null
          changed_by?: string | null
          changed_fields?: string[] | null
          created_at?: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          operation?: string
          source?: string
          supplier_id?: string | null
        }
        Relationships: []
      }
      agency_suppliers: {
        Row: {
          address: string | null
          agency_id: string
          bairro: string | null
          cep: string | null
          cidade: string | null
          cnpj: string | null
          company_name: string
          complemento: string | null
          contact_name: string | null
          contacts: Json | null
          country: string
          created_at: string
          email: string | null
          estado: string | null
          facebook: string | null
          file_urls: Json | null
          id: string
          instagram: string | null
          linkedin: string | null
          logradouro: string | null
          numero: string | null
          observations: string | null
          phone: string | null
          services: Json | null
          trade_name: string | null
          updated_at: string
          website: string | null
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          agency_id: string
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          cnpj?: string | null
          company_name: string
          complemento?: string | null
          contact_name?: string | null
          contacts?: Json | null
          country?: string
          created_at?: string
          email?: string | null
          estado?: string | null
          facebook?: string | null
          file_urls?: Json | null
          id?: string
          instagram?: string | null
          linkedin?: string | null
          logradouro?: string | null
          numero?: string | null
          observations?: string | null
          phone?: string | null
          services?: Json | null
          trade_name?: string | null
          updated_at?: string
          website?: string | null
          whatsapp?: string | null
        }
        Update: {
          address?: string | null
          agency_id?: string
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          cnpj?: string | null
          company_name?: string
          complemento?: string | null
          contact_name?: string | null
          contacts?: Json | null
          country?: string
          created_at?: string
          email?: string | null
          estado?: string | null
          facebook?: string | null
          file_urls?: Json | null
          id?: string
          instagram?: string | null
          linkedin?: string | null
          logradouro?: string | null
          numero?: string | null
          observations?: string | null
          phone?: string | null
          services?: Json | null
          trade_name?: string | null
          updated_at?: string
          website?: string | null
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agency_suppliers_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
        ]
      }
      app_ui_settings: {
        Row: {
          id: number
          ui_version: string
          updated_at: string | null
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          id?: number
          ui_version?: string
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          id?: number
          ui_version?: string
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: []
      }
      automation_group_items: {
        Row: {
          created_at: string
          display_order: number
          enabled: boolean
          group_id: string
          id: string
          template_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          enabled?: boolean
          group_id: string
          id?: string
          template_id: string
        }
        Update: {
          created_at?: string
          display_order?: number
          enabled?: boolean
          group_id?: string
          id?: string
          template_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "automation_group_items_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "automation_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_group_items_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "automation_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_groups: {
        Row: {
          campaign_id: string
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          campaign_id?: string
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "automation_groups_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_templates: {
        Row: {
          base_field: string | null
          campaign_id: string
          created_at: string
          filter_field: string
          filter_value: string
          id: string
          items: NonNullable<Json>
          kind: string
          name: string
          outside_action: string
        }
        ComputedFields: never
        Insert: {
          base_field?: string | null
          campaign_id: string
          created_at?: string
          filter_field: string
          filter_value: string
          id?: string
          items?: NonNullable<Json>
          kind?: string
          name: string
          outside_action?: string
        }
        Update: {
          base_field?: string | null
          campaign_id?: string
          created_at?: string
          filter_field?: string
          filter_value?: string
          id?: string
          items?: NonNullable<Json>
          kind?: string
          name?: string
          outside_action?: string
        }
        Relationships: [
          {
            foreignKeyName: "automation_templates_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      batch_access_history: {
        Row: {
          admin_id: string
          category_id: string | null
          created_at: string
          error_message: string | null
          id: string
          replace_existing: boolean
          resource_ids: string[]
          resource_type: string
          status: string
          summary: string | null
          user_ids: string[]
        }
        ComputedFields: never
        Insert: {
          admin_id: string
          category_id?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          replace_existing?: boolean
          resource_ids: string[]
          resource_type: string
          status: string
          summary?: string | null
          user_ids: string[]
        }
        Update: {
          admin_id?: string
          category_id?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          replace_existing?: boolean
          resource_ids?: string[]
          resource_type?: string
          status?: string
          summary?: string | null
          user_ids?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "batch_access_history_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "permission_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      blocked_installers: {
        Row: {
          blocked_by: string | null
          client_id: string | null
          created_at: string
          doc_norm: string
          doc_type: string
          id: string
          name: string | null
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          blocked_by?: string | null
          client_id?: string | null
          created_at?: string
          doc_norm: string
          doc_type: string
          id?: string
          name?: string | null
          reason?: string | null
        }
        Update: {
          blocked_by?: string | null
          client_id?: string | null
          created_at?: string
          doc_norm?: string
          doc_type?: string
          id?: string
          name?: string | null
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "blocked_installers_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      budget_extra_costs: {
        Row: {
          adjusted_discount_value: number | null
          adjusted_freight_value: number | null
          adjusted_installation_value: number | null
          created_at: string | null
          discount_value: number
          freight_value: number | null
          id: string
          installation_value: number | null
          supplier_id: string
        }
        ComputedFields: never
        Insert: {
          adjusted_discount_value?: number | null
          adjusted_freight_value?: number | null
          adjusted_installation_value?: number | null
          created_at?: string | null
          discount_value?: number
          freight_value?: number | null
          id?: string
          installation_value?: number | null
          supplier_id: string
        }
        Update: {
          adjusted_discount_value?: number | null
          adjusted_freight_value?: number | null
          adjusted_installation_value?: number | null
          created_at?: string | null
          discount_value?: number
          freight_value?: number | null
          id?: string
          installation_value?: number | null
          supplier_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "budget_extra_costs_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: true
            referencedRelation: "budget_suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      budget_negotiation_store_pieces: {
        Row: {
          campaign_id: string
          created_at: string | null
          id: string
          original_quantity: number | null
          piece_id: string
          quantity: number
          store_id: string
          supplier_id: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string | null
          id?: string
          original_quantity?: number | null
          piece_id: string
          quantity?: number
          store_id: string
          supplier_id?: string | null
          updated_at?: string | null
        }
        Update: {
          campaign_id?: string
          created_at?: string | null
          id?: string
          original_quantity?: number | null
          piece_id?: string
          quantity?: number
          store_id?: string
          supplier_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "budget_negotiation_store_pieces_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "budget_negotiation_store_pieces_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "budget_suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      budget_price_history: {
        Row: {
          campaign_id: string
          created_at: string
          created_by: string | null
          id: string
          reason: string | null
          snapshot: NonNullable<Json>
          supplier_id: string
          version: number
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          reason?: string | null
          snapshot: NonNullable<Json>
          supplier_id: string
          version: number
        }
        Update: {
          campaign_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          reason?: string | null
          snapshot?: NonNullable<Json>
          supplier_id?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "budget_price_history_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "budget_price_history_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "budget_suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      budget_prices: {
        Row: {
          adjusted_unit_price: number | null
          campaign_id: string
          created_at: string | null
          id: string
          kit_id: string | null
          piece_id: string | null
          supplier_id: string
          unit_price: number | null
        }
        ComputedFields: never
        Insert: {
          adjusted_unit_price?: number | null
          campaign_id: string
          created_at?: string | null
          id?: string
          kit_id?: string | null
          piece_id?: string | null
          supplier_id: string
          unit_price?: number | null
        }
        Update: {
          adjusted_unit_price?: number | null
          campaign_id?: string
          created_at?: string | null
          id?: string
          kit_id?: string | null
          piece_id?: string | null
          supplier_id?: string
          unit_price?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "budget_prices_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "budget_prices_kit_id_fkey"
            columns: ["kit_id"]
            isOneToOne: false
            referencedRelation: "campaign_kits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "budget_prices_piece_id_fkey"
            columns: ["piece_id"]
            isOneToOne: false
            referencedRelation: "campaign_pieces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "budget_prices_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "budget_suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      budget_qty_requotes: {
        Row: {
          access_token: string
          campaign_id: string
          created_at: string | null
          expires_at: string | null
          id: string
          notes: string | null
          qty_changes: NonNullable<Json>
          rejection_notes: string | null
          status: string
          submitted_at: string | null
          submitted_prices: Json | null
          supplier_id: string
        }
        ComputedFields: never
        Insert: {
          access_token?: string
          campaign_id: string
          created_at?: string | null
          expires_at?: string | null
          id?: string
          notes?: string | null
          qty_changes?: NonNullable<Json>
          rejection_notes?: string | null
          status?: string
          submitted_at?: string | null
          submitted_prices?: Json | null
          supplier_id: string
        }
        Update: {
          access_token?: string
          campaign_id?: string
          created_at?: string | null
          expires_at?: string | null
          id?: string
          notes?: string | null
          qty_changes?: NonNullable<Json>
          rejection_notes?: string | null
          status?: string
          submitted_at?: string | null
          submitted_prices?: Json | null
          supplier_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "budget_qty_requotes_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "budget_qty_requotes_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "budget_suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      budget_settings: {
        Row: {
          budget_amount: number | null
          campaign_id: string
          created_at: string | null
          currency_code: string
          currency_locked: boolean
          current_phase: string
          deadline: string | null
          id: string
          negotiation_mode: string | null
          negotiation_target: number | null
          notify_user_ids: string[] | null
          phase_locked_at: Json | null
          winner_book_url: string | null
          winner_cc_email: string | null
          winner_mockup_url: string | null
        }
        ComputedFields: never
        Insert: {
          budget_amount?: number | null
          campaign_id: string
          created_at?: string | null
          currency_code?: string
          currency_locked?: boolean
          current_phase?: string
          deadline?: string | null
          id?: string
          negotiation_mode?: string | null
          negotiation_target?: number | null
          notify_user_ids?: string[] | null
          phase_locked_at?: Json | null
          winner_book_url?: string | null
          winner_cc_email?: string | null
          winner_mockup_url?: string | null
        }
        Update: {
          budget_amount?: number | null
          campaign_id?: string
          created_at?: string | null
          currency_code?: string
          currency_locked?: boolean
          current_phase?: string
          deadline?: string | null
          id?: string
          negotiation_mode?: string | null
          negotiation_target?: number | null
          notify_user_ids?: string[] | null
          phase_locked_at?: Json | null
          winner_book_url?: string | null
          winner_cc_email?: string | null
          winner_mockup_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "budget_settings_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: true
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      budget_suppliers: {
        Row: {
          access_token: string
          campaign_id: string
          company_name: string
          consulted_only: boolean
          contact_name: string
          created_at: string | null
          decline_reason: string | null
          declined_at: string | null
          email: string
          id: string
          invited_at: string | null
          is_winner: boolean
          locked: boolean | null
          negotiation_locked_total: number | null
          negotiation_status: string | null
          negotiation_submitted_at: string | null
          phone: string
          status: string
          submitted_at: string | null
          winner_declared_at: string | null
          winner_locked_total: number | null
        }
        ComputedFields: never
        Insert: {
          access_token?: string
          campaign_id: string
          company_name: string
          consulted_only?: boolean
          contact_name: string
          created_at?: string | null
          decline_reason?: string | null
          declined_at?: string | null
          email: string
          id?: string
          invited_at?: string | null
          is_winner?: boolean
          locked?: boolean | null
          negotiation_locked_total?: number | null
          negotiation_status?: string | null
          negotiation_submitted_at?: string | null
          phone: string
          status?: string
          submitted_at?: string | null
          winner_declared_at?: string | null
          winner_locked_total?: number | null
        }
        Update: {
          access_token?: string
          campaign_id?: string
          company_name?: string
          consulted_only?: boolean
          contact_name?: string
          created_at?: string | null
          decline_reason?: string | null
          declined_at?: string | null
          email?: string
          id?: string
          invited_at?: string | null
          is_winner?: boolean
          locked?: boolean | null
          negotiation_locked_total?: number | null
          negotiation_status?: string | null
          negotiation_submitted_at?: string | null
          phone?: string
          status?: string
          submitted_at?: string | null
          winner_declared_at?: string | null
          winner_locked_total?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "budget_suppliers_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      budget_timeline_entries: {
        Row: {
          campaign_id: string
          created_at: string | null
          description: string
          display_order: number
          entry_date: string
          id: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string | null
          description: string
          display_order?: number
          entry_date: string
          id?: string
        }
        Update: {
          campaign_id?: string
          created_at?: string | null
          description?: string
          display_order?: number
          entry_date?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "budget_timeline_entries_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_activity_log: {
        Row: {
          action: string
          actor_name: string | null
          actor_type: string | null
          campaign_id: string
          created_at: string
          description: string | null
          id: string
          metadata: Json | null
          store_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_name?: string | null
          actor_type?: string | null
          campaign_id: string
          created_at?: string
          description?: string | null
          id?: string
          metadata?: Json | null
          store_id?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          actor_name?: string | null
          actor_type?: string | null
          campaign_id?: string
          created_at?: string
          description?: string | null
          id?: string
          metadata?: Json | null
          store_id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      campaign_adjustment_budget_request: {
        Row: {
          access_token: string
          adjusted_extras_jsonb: Json | null
          adjusted_prices_jsonb: Json | null
          adjustment_id: string
          created_at: string | null
          deadline_days: number | null
          id: string
          is_late_submission: boolean | null
          notes: string | null
          rejection_notes: string | null
          request_sent_at: string | null
          response_received_at: string | null
          status: string
          submitted_at: string | null
          supplier_id: string
          token_expires_at: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          access_token: string
          adjusted_extras_jsonb?: Json | null
          adjusted_prices_jsonb?: Json | null
          adjustment_id: string
          created_at?: string | null
          deadline_days?: number | null
          id?: string
          is_late_submission?: boolean | null
          notes?: string | null
          rejection_notes?: string | null
          request_sent_at?: string | null
          response_received_at?: string | null
          status?: string
          submitted_at?: string | null
          supplier_id: string
          token_expires_at?: string | null
          updated_at?: string | null
        }
        Update: {
          access_token?: string
          adjusted_extras_jsonb?: Json | null
          adjusted_prices_jsonb?: Json | null
          adjustment_id?: string
          created_at?: string | null
          deadline_days?: number | null
          id?: string
          is_late_submission?: boolean | null
          notes?: string | null
          rejection_notes?: string | null
          request_sent_at?: string | null
          response_received_at?: string | null
          status?: string
          submitted_at?: string | null
          supplier_id?: string
          token_expires_at?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "campaign_adjustment_budget_request_adjustment_id_fkey"
            columns: ["adjustment_id"]
            isOneToOne: false
            referencedRelation: "campaign_adjustments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_adjustment_budget_request_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "budget_suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_adjustment_kit_pieces: {
        Row: {
          adjustment_id: string
          created_at: string | null
          id: string
          kit_id: string
          piece_id: string
          quantity: number
        }
        ComputedFields: never
        Insert: {
          adjustment_id: string
          created_at?: string | null
          id?: string
          kit_id: string
          piece_id: string
          quantity?: number
        }
        Update: {
          adjustment_id?: string
          created_at?: string | null
          id?: string
          kit_id?: string
          piece_id?: string
          quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "campaign_adjustment_kit_pieces_adjustment_id_fkey"
            columns: ["adjustment_id"]
            isOneToOne: false
            referencedRelation: "campaign_adjustments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_adjustment_kit_pieces_kit_id_fkey"
            columns: ["kit_id"]
            isOneToOne: false
            referencedRelation: "campaign_adjustment_kits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_adjustment_kit_pieces_piece_id_fkey"
            columns: ["piece_id"]
            isOneToOne: false
            referencedRelation: "campaign_adjustment_pieces"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_adjustment_kits: {
        Row: {
          adjustment_id: string
          change_type: string
          created_at: string | null
          id: string
          is_deleted: boolean | null
          name: string
          source_kit_id: string | null
        }
        ComputedFields: never
        Insert: {
          adjustment_id: string
          change_type?: string
          created_at?: string | null
          id?: string
          is_deleted?: boolean | null
          name: string
          source_kit_id?: string | null
        }
        Update: {
          adjustment_id?: string
          change_type?: string
          created_at?: string | null
          id?: string
          is_deleted?: boolean | null
          name?: string
          source_kit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "campaign_adjustment_kits_adjustment_id_fkey"
            columns: ["adjustment_id"]
            isOneToOne: false
            referencedRelation: "campaign_adjustments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_adjustment_kits_source_kit_id_fkey"
            columns: ["source_kit_id"]
            isOneToOne: false
            referencedRelation: "campaign_kits"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_adjustment_pieces: {
        Row: {
          adjustment_id: string
          category: string | null
          change_type: string
          code: number
          created_at: string | null
          id: string
          is_deleted: boolean | null
          is_new: boolean | null
          kit_only: boolean | null
          name: string
          original_snapshot: Json | null
          size: string | null
          source_piece_id: string | null
          specification: string | null
          sub_location: string | null
        }
        ComputedFields: never
        Insert: {
          adjustment_id: string
          category?: string | null
          change_type?: string
          code: number
          created_at?: string | null
          id?: string
          is_deleted?: boolean | null
          is_new?: boolean | null
          kit_only?: boolean | null
          name: string
          original_snapshot?: Json | null
          size?: string | null
          source_piece_id?: string | null
          specification?: string | null
          sub_location?: string | null
        }
        Update: {
          adjustment_id?: string
          category?: string | null
          change_type?: string
          code?: number
          created_at?: string | null
          id?: string
          is_deleted?: boolean | null
          is_new?: boolean | null
          kit_only?: boolean | null
          name?: string
          original_snapshot?: Json | null
          size?: string | null
          source_piece_id?: string | null
          specification?: string | null
          sub_location?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "campaign_adjustment_pieces_adjustment_id_fkey"
            columns: ["adjustment_id"]
            isOneToOne: false
            referencedRelation: "campaign_adjustments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_adjustment_pieces_source_piece_id_fkey"
            columns: ["source_piece_id"]
            isOneToOne: false
            referencedRelation: "campaign_pieces"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_adjustment_store_pieces: {
        Row: {
          adjustment_id: string
          created_at: string | null
          id: string
          piece_id: string
          quantity: number
          store_id: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          adjustment_id: string
          created_at?: string | null
          id?: string
          piece_id: string
          quantity?: number
          store_id: string
          updated_at?: string | null
        }
        Update: {
          adjustment_id?: string
          created_at?: string | null
          id?: string
          piece_id?: string
          quantity?: number
          store_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "campaign_adjustment_store_pieces_adjustment_id_fkey"
            columns: ["adjustment_id"]
            isOneToOne: false
            referencedRelation: "campaign_adjustments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_adjustment_store_pieces_piece_id_fkey"
            columns: ["piece_id"]
            isOneToOne: false
            referencedRelation: "campaign_adjustment_pieces"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_adjustment_stores: {
        Row: {
          adjustment_id: string
          change_type: string
          city: string | null
          created_at: string
          id: string
          is_deleted: boolean
          is_new: boolean
          name: string
          nickname: string | null
          original_snapshot: Json | null
          showcase_count: number
          source_store_id: string | null
          state: string | null
          store_code: string | null
        }
        ComputedFields: never
        Insert: {
          adjustment_id: string
          change_type?: string
          city?: string | null
          created_at?: string
          id?: string
          is_deleted?: boolean
          is_new?: boolean
          name: string
          nickname?: string | null
          original_snapshot?: Json | null
          showcase_count?: number
          source_store_id?: string | null
          state?: string | null
          store_code?: string | null
        }
        Update: {
          adjustment_id?: string
          change_type?: string
          city?: string | null
          created_at?: string
          id?: string
          is_deleted?: boolean
          is_new?: boolean
          name?: string
          nickname?: string | null
          original_snapshot?: Json | null
          showcase_count?: number
          source_store_id?: string | null
          state?: string | null
          store_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "campaign_adjustment_stores_adjustment_id_fkey"
            columns: ["adjustment_id"]
            isOneToOne: false
            referencedRelation: "campaign_adjustments"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_adjustments: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          campaign_id: string
          created_at: string | null
          created_by: string | null
          id: string
          name: string
          notes: string | null
          status: string
          synced_with: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          campaign_id: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          name: string
          notes?: string | null
          status?: string
          synced_with?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          campaign_id?: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          name?: string
          notes?: string | null
          status?: string
          synced_with?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_adjustments_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_briefing_media: {
        Row: {
          briefing_id: string
          created_at: string
          duration_sec: number | null
          external_url: string | null
          id: string
          kind: Database["public"]["Enums"]["briefing_media_kind"]
          mime_type: string | null
          order_index: number
          section_key: Database["public"]["Enums"]["briefing_section_key"]
          size_bytes: number | null
          storage_path: string | null
          thumbnail_url: string | null
          title: string | null
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          briefing_id: string
          created_at?: string
          duration_sec?: number | null
          external_url?: string | null
          id?: string
          kind: Database["public"]["Enums"]["briefing_media_kind"]
          mime_type?: string | null
          order_index?: number
          section_key: Database["public"]["Enums"]["briefing_section_key"]
          size_bytes?: number | null
          storage_path?: string | null
          thumbnail_url?: string | null
          title?: string | null
          uploaded_by?: string | null
        }
        Update: {
          briefing_id?: string
          created_at?: string
          duration_sec?: number | null
          external_url?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["briefing_media_kind"]
          mime_type?: string | null
          order_index?: number
          section_key?: Database["public"]["Enums"]["briefing_section_key"]
          size_bytes?: number | null
          storage_path?: string | null
          thumbnail_url?: string | null
          title?: string | null
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "campaign_briefing_media_briefing_id_fkey"
            columns: ["briefing_id"]
            isOneToOne: false
            referencedRelation: "campaign_briefings"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_briefing_sections: {
        Row: {
          body: string
          briefing_id: string
          created_at: string
          id: string
          section_key: Database["public"]["Enums"]["briefing_section_key"]
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string
          briefing_id: string
          created_at?: string
          id?: string
          section_key: Database["public"]["Enums"]["briefing_section_key"]
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          body?: string
          briefing_id?: string
          created_at?: string
          id?: string
          section_key?: Database["public"]["Enums"]["briefing_section_key"]
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "campaign_briefing_sections_briefing_id_fkey"
            columns: ["briefing_id"]
            isOneToOne: false
            referencedRelation: "campaign_briefings"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_briefing_video_comments: {
        Row: {
          author_id: string
          body: string
          created_at: string
          id: string
          media_id: string
          parent_id: string | null
          timestamp_sec: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body: string
          created_at?: string
          id?: string
          media_id: string
          parent_id?: string | null
          timestamp_sec?: number
          updated_at?: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          media_id?: string
          parent_id?: string | null
          timestamp_sec?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_briefing_video_comments_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "campaign_briefing_media"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_briefing_video_comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "campaign_briefing_video_comments"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_briefings: {
        Row: {
          campaign_id: string
          created_at: string
          created_by: string | null
          deadline: string | null
          id: string
          status: Database["public"]["Enums"]["briefing_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          created_by?: string | null
          deadline?: string | null
          id?: string
          status?: Database["public"]["Enums"]["briefing_status"]
          updated_at?: string
        }
        Update: {
          campaign_id?: string
          created_at?: string
          created_by?: string | null
          deadline?: string | null
          id?: string
          status?: Database["public"]["Enums"]["briefing_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_briefings_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: true
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_cycle_assignments: {
        Row: {
          campaign_id: string
          created_at: string
          cycle_year: number | null
          deleted_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          cycle_year?: number | null
          deleted_at?: string | null
          updated_at?: string
        }
        Update: {
          campaign_id?: string
          created_at?: string
          cycle_year?: number | null
          deleted_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_cycle_assignments_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: true
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_kit_pieces: {
        Row: {
          created_at: string
          display_order: number
          id: string
          kit_id: string
          piece_id: string
          quantity: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          kit_id: string
          piece_id: string
          quantity?: number
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          kit_id?: string
          piece_id?: string
          quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "campaign_kit_pieces_kit_id_fkey"
            columns: ["kit_id"]
            isOneToOne: false
            referencedRelation: "campaign_kits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_kit_pieces_piece_id_fkey"
            columns: ["piece_id"]
            isOneToOne: false
            referencedRelation: "campaign_pieces"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_kits: {
        Row: {
          campaign_id: string
          category: string | null
          code: number
          created_at: string
          deleted_at: string | null
          display_order: number
          id: string
          image_url: string | null
          is_deleted: boolean
          is_mockup: boolean
          is_new: boolean
          name: string
          sub_location: string | null
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          category?: string | null
          code: number
          created_at?: string
          deleted_at?: string | null
          display_order?: number
          id?: string
          image_url?: string | null
          is_deleted?: boolean
          is_mockup?: boolean
          is_new?: boolean
          name: string
          sub_location?: string | null
        }
        Update: {
          campaign_id?: string
          category?: string | null
          code?: number
          created_at?: string
          deleted_at?: string | null
          display_order?: number
          id?: string
          image_url?: string | null
          is_deleted?: boolean
          is_mockup?: boolean
          is_new?: boolean
          name?: string
          sub_location?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "campaign_kits_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_message_reads: {
        Row: {
          campaign_id: string
          id: string
          last_read_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          id?: string
          last_read_at?: string
          user_id: string
        }
        Update: {
          campaign_id?: string
          id?: string
          last_read_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_message_reads_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_messages: {
        Row: {
          campaign_id: string
          content: string
          created_at: string
          id: string
          image_url: string | null
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          content: string
          created_at?: string
          id?: string
          image_url?: string | null
          sender_id: string
        }
        Update: {
          campaign_id?: string
          content?: string
          created_at?: string
          id?: string
          image_url?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_messages_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_mockups: {
        Row: {
          alt_installation: string | null
          alt_installation_active: boolean | null
          alt_name: string | null
          alt_name_active: boolean | null
          alt_size: string | null
          alt_size_active: boolean | null
          alt_specification: string | null
          alt_specification_active: boolean | null
          annotated_image_url: string | null
          campaign_id: string
          created_at: string | null
          id: string
          kit_id: string | null
          observations: string | null
          parent_mockup_id: string | null
          photo_urls: string[] | null
          piece_id: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          alt_installation?: string | null
          alt_installation_active?: boolean | null
          alt_name?: string | null
          alt_name_active?: boolean | null
          alt_size?: string | null
          alt_size_active?: boolean | null
          alt_specification?: string | null
          alt_specification_active?: boolean | null
          annotated_image_url?: string | null
          campaign_id: string
          created_at?: string | null
          id?: string
          kit_id?: string | null
          observations?: string | null
          parent_mockup_id?: string | null
          photo_urls?: string[] | null
          piece_id?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string | null
        }
        Update: {
          alt_installation?: string | null
          alt_installation_active?: boolean | null
          alt_name?: string | null
          alt_name_active?: boolean | null
          alt_size?: string | null
          alt_size_active?: boolean | null
          alt_specification?: string | null
          alt_specification_active?: boolean | null
          annotated_image_url?: string | null
          campaign_id?: string
          created_at?: string | null
          id?: string
          kit_id?: string | null
          observations?: string | null
          parent_mockup_id?: string | null
          photo_urls?: string[] | null
          piece_id?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "campaign_mockups_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_mockups_kit_id_fkey"
            columns: ["kit_id"]
            isOneToOne: false
            referencedRelation: "campaign_kits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_mockups_parent_mockup_id_fkey"
            columns: ["parent_mockup_id"]
            isOneToOne: false
            referencedRelation: "campaign_mockups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_mockups_piece_id_fkey"
            columns: ["piece_id"]
            isOneToOne: false
            referencedRelation: "campaign_pieces"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_notification_emails: {
        Row: {
          campaign_id: string
          created_at: string | null
          email: string
          id: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string | null
          email: string
          id?: string
        }
        Update: {
          campaign_id?: string
          created_at?: string | null
          email?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_notification_emails_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_piece_locations: {
        Row: {
          campaign_id: string
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          campaign_id?: string
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_piece_locations_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_piece_sub_locations: {
        Row: {
          campaign_id: string
          created_at: string
          id: string
          location_id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          id?: string
          location_id: string
          name: string
        }
        Update: {
          campaign_id?: string
          created_at?: string
          id?: string
          location_id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_piece_sub_locations_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_piece_sub_locations_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "campaign_piece_locations"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_pieces: {
        Row: {
          campaign_id: string
          category: string
          code: number
          created_at: string
          custom_field_1: string | null
          custom_field_2: string | null
          custom_field_3: string | null
          custom_field_4: string | null
          custom_field_5: string | null
          deleted_at: string | null
          display_order: number
          id: string
          image_full_url: string | null
          image_hash: string | null
          image_report_url: string | null
          image_thumb_url: string | null
          image_url: string | null
          installation_instructions: string
          is_deleted: boolean
          is_mockup: boolean
          is_new: boolean
          kit_only: boolean
          name: string
          size: string
          specification: string
          store_category: string | null
          sub_location: string | null
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          category: string
          code: number
          created_at?: string
          custom_field_1?: string | null
          custom_field_2?: string | null
          custom_field_3?: string | null
          custom_field_4?: string | null
          custom_field_5?: string | null
          deleted_at?: string | null
          display_order?: number
          id?: string
          image_full_url?: string | null
          image_hash?: string | null
          image_report_url?: string | null
          image_thumb_url?: string | null
          image_url?: string | null
          installation_instructions?: string
          is_deleted?: boolean
          is_mockup?: boolean
          is_new?: boolean
          kit_only?: boolean
          name: string
          size: string
          specification?: string
          store_category?: string | null
          sub_location?: string | null
        }
        Update: {
          campaign_id?: string
          category?: string
          code?: number
          created_at?: string
          custom_field_1?: string | null
          custom_field_2?: string | null
          custom_field_3?: string | null
          custom_field_4?: string | null
          custom_field_5?: string | null
          deleted_at?: string | null
          display_order?: number
          id?: string
          image_full_url?: string | null
          image_hash?: string | null
          image_report_url?: string | null
          image_thumb_url?: string | null
          image_url?: string | null
          installation_instructions?: string
          is_deleted?: boolean
          is_mockup?: boolean
          is_new?: boolean
          kit_only?: boolean
          name?: string
          size?: string
          specification?: string
          store_category?: string | null
          sub_location?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "campaign_pieces_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_portal_tokens: {
        Row: {
          campaign_id: string
          created_at: string
          id: string
          token: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          id?: string
          token?: string
        }
        Update: {
          campaign_id?: string
          created_at?: string
          id?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_portal_tokens_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: true
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_quotations: {
        Row: {
          campaign_id: string
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          campaign_id?: string
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_quotations_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_schedules: {
        Row: {
          campaign_id: string
          checkin_accuracy: number | null
          checkin_device_info: Json | null
          checkin_lat: number | null
          checkin_lng: number | null
          checkin_timestamp: string | null
          code_sent_at: string | null
          completed_at: string | null
          completed_by: string | null
          created_at: string
          id: string
          install_code: string | null
          install_code_expires_at: string | null
          install_code_generated_at: string | null
          installation_os: string | null
          installation_os_file_url: string | null
          installation_preference: string | null
          locked: boolean
          manual_checkin_at: string | null
          manual_checkin_by: string | null
          manual_checkin_by_name: string | null
          manual_checkout_at: string | null
          manual_checkout_by: string | null
          manual_checkout_by_name: string | null
          parent_installation_id: string | null
          photo_checkin: boolean
          photo_checkin_at: string | null
          reinstall_reason: string | null
          reinstall_seq: number
          reschedule_date: string | null
          reschedule_enabled: boolean
          reschedule_os: string | null
          reschedule_preference: string | null
          reschedule_responsibility: string | null
          reschedule_responsibility_at: string | null
          reschedule_store_approval_status: string
          reschedule_store_approved_at: string | null
          reschedule_suggested_date: string | null
          reschedule_suggested_date_2: string | null
          reschedule_suggested_time: string | null
          reschedule_suggested_time_2: string | null
          reschedule_team_approval_status: string
          reschedule_team_approved_at: string | null
          reschedule_time: string | null
          responsibility: string | null
          responsibility_at: string | null
          scheduled_date: string | null
          scheduled_time: string | null
          store_approval_status: string
          store_approved: boolean
          store_approved_at: string | null
          store_id: string
          suggested_date: string | null
          suggested_date_2: string | null
          suggested_time: string | null
          suggested_time_2: string | null
          team_approval_status: string
          team_approved: boolean
          team_approved_at: string | null
          team_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          checkin_accuracy?: number | null
          checkin_device_info?: Json | null
          checkin_lat?: number | null
          checkin_lng?: number | null
          checkin_timestamp?: string | null
          code_sent_at?: string | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          id?: string
          install_code?: string | null
          install_code_expires_at?: string | null
          install_code_generated_at?: string | null
          installation_os?: string | null
          installation_os_file_url?: string | null
          installation_preference?: string | null
          locked?: boolean
          manual_checkin_at?: string | null
          manual_checkin_by?: string | null
          manual_checkin_by_name?: string | null
          manual_checkout_at?: string | null
          manual_checkout_by?: string | null
          manual_checkout_by_name?: string | null
          parent_installation_id?: string | null
          photo_checkin?: boolean
          photo_checkin_at?: string | null
          reinstall_reason?: string | null
          reinstall_seq?: number
          reschedule_date?: string | null
          reschedule_enabled?: boolean
          reschedule_os?: string | null
          reschedule_preference?: string | null
          reschedule_responsibility?: string | null
          reschedule_responsibility_at?: string | null
          reschedule_store_approval_status?: string
          reschedule_store_approved_at?: string | null
          reschedule_suggested_date?: string | null
          reschedule_suggested_date_2?: string | null
          reschedule_suggested_time?: string | null
          reschedule_suggested_time_2?: string | null
          reschedule_team_approval_status?: string
          reschedule_team_approved_at?: string | null
          reschedule_time?: string | null
          responsibility?: string | null
          responsibility_at?: string | null
          scheduled_date?: string | null
          scheduled_time?: string | null
          store_approval_status?: string
          store_approved?: boolean
          store_approved_at?: string | null
          store_id: string
          suggested_date?: string | null
          suggested_date_2?: string | null
          suggested_time?: string | null
          suggested_time_2?: string | null
          team_approval_status?: string
          team_approved?: boolean
          team_approved_at?: string | null
          team_id?: string | null
          updated_at?: string
        }
        Update: {
          campaign_id?: string
          checkin_accuracy?: number | null
          checkin_device_info?: Json | null
          checkin_lat?: number | null
          checkin_lng?: number | null
          checkin_timestamp?: string | null
          code_sent_at?: string | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          id?: string
          install_code?: string | null
          install_code_expires_at?: string | null
          install_code_generated_at?: string | null
          installation_os?: string | null
          installation_os_file_url?: string | null
          installation_preference?: string | null
          locked?: boolean
          manual_checkin_at?: string | null
          manual_checkin_by?: string | null
          manual_checkin_by_name?: string | null
          manual_checkout_at?: string | null
          manual_checkout_by?: string | null
          manual_checkout_by_name?: string | null
          parent_installation_id?: string | null
          photo_checkin?: boolean
          photo_checkin_at?: string | null
          reinstall_reason?: string | null
          reinstall_seq?: number
          reschedule_date?: string | null
          reschedule_enabled?: boolean
          reschedule_os?: string | null
          reschedule_preference?: string | null
          reschedule_responsibility?: string | null
          reschedule_responsibility_at?: string | null
          reschedule_store_approval_status?: string
          reschedule_store_approved_at?: string | null
          reschedule_suggested_date?: string | null
          reschedule_suggested_date_2?: string | null
          reschedule_suggested_time?: string | null
          reschedule_suggested_time_2?: string | null
          reschedule_team_approval_status?: string
          reschedule_team_approved_at?: string | null
          reschedule_time?: string | null
          responsibility?: string | null
          responsibility_at?: string | null
          scheduled_date?: string | null
          scheduled_time?: string | null
          store_approval_status?: string
          store_approved?: boolean
          store_approved_at?: string | null
          store_id?: string
          suggested_date?: string | null
          suggested_date_2?: string | null
          suggested_time?: string | null
          suggested_time_2?: string | null
          team_approval_status?: string
          team_approved?: boolean
          team_approved_at?: string | null
          team_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_schedules_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_schedules_parent_installation_id_fkey"
            columns: ["parent_installation_id"]
            isOneToOne: false
            referencedRelation: "campaign_schedules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_schedules_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "client_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_schedules_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "installation_teams"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_snapshots: {
        Row: {
          campaign_id: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          kind: string | null
          name: string
          snapshot_data: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          kind?: string | null
          name: string
          snapshot_data: NonNullable<Json>
        }
        Update: {
          campaign_id?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          kind?: string | null
          name?: string
          snapshot_data?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "campaign_snapshots_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_store_pieces: {
        Row: {
          campaign_id: string
          id: string
          piece_id: string
          quantity: number
          store_id: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          id?: string
          piece_id: string
          quantity?: number
          store_id: string
        }
        Update: {
          campaign_id?: string
          id?: string
          piece_id?: string
          quantity?: number
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_store_pieces_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_store_pieces_piece_id_fkey"
            columns: ["piece_id"]
            isOneToOne: false
            referencedRelation: "campaign_pieces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_store_pieces_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "client_stores"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_store_status: {
        Row: {
          campaign_id: string
          created_at: string
          enabled: boolean
          id: string
          store_id: string
          tipo_entrega: string | null
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          enabled?: boolean
          id?: string
          store_id: string
          tipo_entrega?: string | null
        }
        Update: {
          campaign_id?: string
          created_at?: string
          enabled?: boolean
          id?: string
          store_id?: string
          tipo_entrega?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "campaign_store_status_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_store_status_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "client_stores"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_supplier_change_markers: {
        Row: {
          aspects: string[]
          campaign_id: string
          change_type: string
          created_at: string
          created_by: string | null
          id: string
          kit_id: string | null
          note: string | null
          piece_id: string | null
          removed_code: number | null
          removed_kind: string | null
          removed_name: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aspects?: string[]
          campaign_id: string
          change_type: string
          created_at?: string
          created_by?: string | null
          id?: string
          kit_id?: string | null
          note?: string | null
          piece_id?: string | null
          removed_code?: number | null
          removed_kind?: string | null
          removed_name?: string | null
          updated_at?: string
        }
        Update: {
          aspects?: string[]
          campaign_id?: string
          change_type?: string
          created_at?: string
          created_by?: string | null
          id?: string
          kit_id?: string | null
          note?: string | null
          piece_id?: string | null
          removed_code?: number | null
          removed_kind?: string | null
          removed_name?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_supplier_change_markers_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_supplier_change_markers_kit_id_fkey"
            columns: ["kit_id"]
            isOneToOne: false
            referencedRelation: "campaign_kits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_supplier_change_markers_piece_id_fkey"
            columns: ["piece_id"]
            isOneToOne: false
            referencedRelation: "campaign_pieces"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_support_materials: {
        Row: {
          campaign_id: string
          created_at: string
          display_order: number
          file_name: string | null
          file_type: string | null
          file_url: string | null
          id: string
          share_with_supplier: boolean
          title: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          display_order?: number
          file_name?: string | null
          file_type?: string | null
          file_url?: string | null
          id?: string
          share_with_supplier?: boolean
          title?: string
        }
        Update: {
          campaign_id?: string
          created_at?: string
          display_order?: number
          file_name?: string | null
          file_type?: string | null
          file_url?: string | null
          id?: string
          share_with_supplier?: boolean
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_support_materials_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      campaigns: {
        Row: {
          access_days_after: number | null
          access_days_before: number | null
          access_hours_after: number | null
          access_hours_before: number | null
          access_ignore_date: boolean | null
          access_ignore_time: boolean | null
          client_id: string
          color: string | null
          cover_images: Json | null
          created_at: string
          display_order: number | null
          id: string
          is_active: boolean
          name: string
          occurrence_end_date: string | null
          occurrence_start_date: string | null
          origin_label: string | null
          parent_campaign_id: string | null
          piece_custom_field_1_label: string | null
          piece_custom_field_2_label: string | null
          piece_custom_field_3_label: string | null
          piece_custom_field_4_label: string | null
          piece_custom_field_5_label: string | null
          root_campaign_id: string | null
        }
        ComputedFields: never
        Insert: {
          access_days_after?: number | null
          access_days_before?: number | null
          access_hours_after?: number | null
          access_hours_before?: number | null
          access_ignore_date?: boolean | null
          access_ignore_time?: boolean | null
          client_id: string
          color?: string | null
          cover_images?: Json | null
          created_at?: string
          display_order?: number | null
          id?: string
          is_active?: boolean
          name: string
          occurrence_end_date?: string | null
          occurrence_start_date?: string | null
          origin_label?: string | null
          parent_campaign_id?: string | null
          piece_custom_field_1_label?: string | null
          piece_custom_field_2_label?: string | null
          piece_custom_field_3_label?: string | null
          piece_custom_field_4_label?: string | null
          piece_custom_field_5_label?: string | null
          root_campaign_id?: string | null
        }
        Update: {
          access_days_after?: number | null
          access_days_before?: number | null
          access_hours_after?: number | null
          access_hours_before?: number | null
          access_ignore_date?: boolean | null
          access_ignore_time?: boolean | null
          client_id?: string
          color?: string | null
          cover_images?: Json | null
          created_at?: string
          display_order?: number | null
          id?: string
          is_active?: boolean
          name?: string
          occurrence_end_date?: string | null
          occurrence_start_date?: string | null
          origin_label?: string | null
          parent_campaign_id?: string | null
          piece_custom_field_1_label?: string | null
          piece_custom_field_2_label?: string | null
          piece_custom_field_3_label?: string | null
          piece_custom_field_4_label?: string | null
          piece_custom_field_5_label?: string | null
          root_campaign_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "campaigns_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaigns_parent_campaign_id_fkey"
            columns: ["parent_campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaigns_root_campaign_id_fkey"
            columns: ["root_campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      change_logs: {
        Row: {
          action: string
          created_at: string
          description: string | null
          id: number
          new_value: number | null
          old_value: number | null
          piece_id: number | null
          store_id: number
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          description?: string | null
          id?: number
          new_value?: number | null
          old_value?: number | null
          piece_id?: number | null
          store_id: number
        }
        Update: {
          action?: string
          created_at?: string
          description?: string | null
          id?: number
          new_value?: number | null
          old_value?: number | null
          piece_id?: number | null
          store_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "change_logs_piece_id_fkey"
            columns: ["piece_id"]
            isOneToOne: false
            referencedRelation: "pieces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "change_logs_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      client_custom_field_config: {
        Row: {
          client_id: string
          created_at: string
          field_index: number
          field_type: string
          fillable_by_store: boolean
          help_text: string | null
          id: string
          options: NonNullable<Json>
          required: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          field_index: number
          field_type?: string
          fillable_by_store?: boolean
          help_text?: string | null
          id?: string
          options?: NonNullable<Json>
          required?: boolean
          updated_at?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          field_index?: number
          field_type?: string
          fillable_by_store?: boolean
          help_text?: string | null
          id?: string
          options?: NonNullable<Json>
          required?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_custom_field_config_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      client_email_memory: {
        Row: {
          agency_id: string
          client_id: string
          contact_name: string | null
          created_at: string
          email: string
          id: string
          last_used_at: string
          usage_count: number
        }
        ComputedFields: never
        Insert: {
          agency_id: string
          client_id: string
          contact_name?: string | null
          created_at?: string
          email: string
          id?: string
          last_used_at?: string
          usage_count?: number
        }
        Update: {
          agency_id?: string
          client_id?: string
          contact_name?: string | null
          created_at?: string
          email?: string
          id?: string
          last_used_at?: string
          usage_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "client_email_memory_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_email_memory_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      client_form_tokens: {
        Row: {
          client_id: string
          created_at: string
          id: string
          token: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          id?: string
          token?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          id?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_form_tokens_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: true
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      client_store_models: {
        Row: {
          client_id: string
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          client_id?: string
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_store_models_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      client_stores: {
        Row: {
          active: boolean
          auto_distribute: boolean
          city: string | null
          client_id: string
          cnpj: string | null
          complement: string | null
          country: string | null
          created_at: string
          custom_field_1: string | null
          custom_field_10: string | null
          custom_field_11: string | null
          custom_field_12: string | null
          custom_field_13: string | null
          custom_field_14: string | null
          custom_field_15: string | null
          custom_field_16: string | null
          custom_field_17: string | null
          custom_field_18: string | null
          custom_field_19: string | null
          custom_field_2: string | null
          custom_field_20: string | null
          custom_field_3: string | null
          custom_field_4: string | null
          custom_field_5: string | null
          custom_field_6: string | null
          custom_field_7: string | null
          custom_field_8: string | null
          custom_field_9: string | null
          email: string | null
          form_locked: boolean
          form_submitted_at: string | null
          id: string
          latitude: number | null
          longitude: number | null
          manager_name: string | null
          name: string
          neighborhood: string | null
          nickname: string | null
          number: string | null
          observations: string | null
          phone: string | null
          show_in_scheduling: boolean
          showcase_count: number
          state: string | null
          state_registration: string | null
          store_code: string | null
          store_model: string | null
          street: string | null
          tipo_entrega: string
          zip_code: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          auto_distribute?: boolean
          city?: string | null
          client_id: string
          cnpj?: string | null
          complement?: string | null
          country?: string | null
          created_at?: string
          custom_field_1?: string | null
          custom_field_10?: string | null
          custom_field_11?: string | null
          custom_field_12?: string | null
          custom_field_13?: string | null
          custom_field_14?: string | null
          custom_field_15?: string | null
          custom_field_16?: string | null
          custom_field_17?: string | null
          custom_field_18?: string | null
          custom_field_19?: string | null
          custom_field_2?: string | null
          custom_field_20?: string | null
          custom_field_3?: string | null
          custom_field_4?: string | null
          custom_field_5?: string | null
          custom_field_6?: string | null
          custom_field_7?: string | null
          custom_field_8?: string | null
          custom_field_9?: string | null
          email?: string | null
          form_locked?: boolean
          form_submitted_at?: string | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          manager_name?: string | null
          name: string
          neighborhood?: string | null
          nickname?: string | null
          number?: string | null
          observations?: string | null
          phone?: string | null
          show_in_scheduling?: boolean
          showcase_count?: number
          state?: string | null
          state_registration?: string | null
          store_code?: string | null
          store_model?: string | null
          street?: string | null
          tipo_entrega?: string
          zip_code?: string | null
        }
        Update: {
          active?: boolean
          auto_distribute?: boolean
          city?: string | null
          client_id?: string
          cnpj?: string | null
          complement?: string | null
          country?: string | null
          created_at?: string
          custom_field_1?: string | null
          custom_field_10?: string | null
          custom_field_11?: string | null
          custom_field_12?: string | null
          custom_field_13?: string | null
          custom_field_14?: string | null
          custom_field_15?: string | null
          custom_field_16?: string | null
          custom_field_17?: string | null
          custom_field_18?: string | null
          custom_field_19?: string | null
          custom_field_2?: string | null
          custom_field_20?: string | null
          custom_field_3?: string | null
          custom_field_4?: string | null
          custom_field_5?: string | null
          custom_field_6?: string | null
          custom_field_7?: string | null
          custom_field_8?: string | null
          custom_field_9?: string | null
          email?: string | null
          form_locked?: boolean
          form_submitted_at?: string | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          manager_name?: string | null
          name?: string
          neighborhood?: string | null
          nickname?: string | null
          number?: string | null
          observations?: string | null
          phone?: string | null
          show_in_scheduling?: boolean
          showcase_count?: number
          state?: string | null
          state_registration?: string | null
          store_code?: string | null
          store_model?: string | null
          street?: string | null
          tipo_entrega?: string
          zip_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_stores_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      client_suppliers: {
        Row: {
          client_id: string
          company_name: string
          contact_name: string | null
          created_at: string
          email: string
          id: string
          observations: string | null
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          company_name: string
          contact_name?: string | null
          created_at?: string
          email: string
          id?: string
          observations?: string | null
          phone?: string | null
          updated_at?: string
        }
        Update: {
          client_id?: string
          company_name?: string
          contact_name?: string | null
          created_at?: string
          email?: string
          id?: string
          observations?: string | null
          phone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_suppliers_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          agency_id: string
          color: string | null
          country_code: string | null
          created_at: string
          currency_code: string | null
          custom_field_1_label: string | null
          custom_field_10_label: string | null
          custom_field_11_label: string | null
          custom_field_12_label: string | null
          custom_field_13_label: string | null
          custom_field_14_label: string | null
          custom_field_15_label: string | null
          custom_field_16_label: string | null
          custom_field_17_label: string | null
          custom_field_18_label: string | null
          custom_field_19_label: string | null
          custom_field_2_label: string | null
          custom_field_20_label: string | null
          custom_field_3_label: string | null
          custom_field_4_label: string | null
          custom_field_5_label: string | null
          custom_field_6_label: string | null
          custom_field_7_label: string | null
          custom_field_8_label: string | null
          custom_field_9_label: string | null
          display_order: number | null
          email: string | null
          id: string
          language: string | null
          name: string
        }
        ComputedFields: never
        Insert: {
          agency_id: string
          color?: string | null
          country_code?: string | null
          created_at?: string
          currency_code?: string | null
          custom_field_1_label?: string | null
          custom_field_10_label?: string | null
          custom_field_11_label?: string | null
          custom_field_12_label?: string | null
          custom_field_13_label?: string | null
          custom_field_14_label?: string | null
          custom_field_15_label?: string | null
          custom_field_16_label?: string | null
          custom_field_17_label?: string | null
          custom_field_18_label?: string | null
          custom_field_19_label?: string | null
          custom_field_2_label?: string | null
          custom_field_20_label?: string | null
          custom_field_3_label?: string | null
          custom_field_4_label?: string | null
          custom_field_5_label?: string | null
          custom_field_6_label?: string | null
          custom_field_7_label?: string | null
          custom_field_8_label?: string | null
          custom_field_9_label?: string | null
          display_order?: number | null
          email?: string | null
          id?: string
          language?: string | null
          name: string
        }
        Update: {
          agency_id?: string
          color?: string | null
          country_code?: string | null
          created_at?: string
          currency_code?: string | null
          custom_field_1_label?: string | null
          custom_field_10_label?: string | null
          custom_field_11_label?: string | null
          custom_field_12_label?: string | null
          custom_field_13_label?: string | null
          custom_field_14_label?: string | null
          custom_field_15_label?: string | null
          custom_field_16_label?: string | null
          custom_field_17_label?: string | null
          custom_field_18_label?: string | null
          custom_field_19_label?: string | null
          custom_field_2_label?: string | null
          custom_field_20_label?: string | null
          custom_field_3_label?: string | null
          custom_field_4_label?: string | null
          custom_field_5_label?: string | null
          custom_field_6_label?: string | null
          custom_field_7_label?: string | null
          custom_field_8_label?: string | null
          custom_field_9_label?: string | null
          display_order?: number | null
          email?: string | null
          id?: string
          language?: string | null
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "clients_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
        ]
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      import_mapping_history: {
        Row: {
          ai_mapped_columns: NonNullable<Json>
          campaign_id: string | null
          client_id: string | null
          columns: NonNullable<Json>
          created_at: string
          created_by: string | null
          file_name: string
          id: string
          mapping: NonNullable<Json>
          mode: string
          rows_count: number
          source: string
        }
        ComputedFields: never
        Insert: {
          ai_mapped_columns?: NonNullable<Json>
          campaign_id?: string | null
          client_id?: string | null
          columns?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          file_name: string
          id?: string
          mapping?: NonNullable<Json>
          mode: string
          rows_count?: number
          source?: string
        }
        Update: {
          ai_mapped_columns?: NonNullable<Json>
          campaign_id?: string | null
          client_id?: string | null
          columns?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          file_name?: string
          id?: string
          mapping?: NonNullable<Json>
          mode?: string
          rows_count?: number
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "import_mapping_history_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "import_mapping_history_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      install_access_log: {
        Row: {
          accessed_at: string | null
          action: string | null
          campaign_id: string | null
          id: string
          install_code: string
          ip_address: unknown
          store_id: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          accessed_at?: string | null
          action?: string | null
          campaign_id?: string | null
          id?: string
          install_code: string
          ip_address?: unknown
          store_id?: string | null
          user_agent?: string | null
        }
        Update: {
          accessed_at?: string | null
          action?: string | null
          campaign_id?: string | null
          id?: string
          install_code?: string
          ip_address?: unknown
          store_id?: string | null
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "install_access_log_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "install_access_log_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "client_stores"
            referencedColumns: ["id"]
          },
        ]
      }
      installation_photos: {
        Row: {
          campaign_id: string
          caption: string | null
          category: string
          created_at: string
          id: string
          media_type: string
          photo_url: string
          reinstall_seq: number
          store_id: string
          upload_method: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          caption?: string | null
          category?: string
          created_at?: string
          id?: string
          media_type?: string
          photo_url: string
          reinstall_seq?: number
          store_id: string
          upload_method?: string
          uploaded_by?: string | null
        }
        Update: {
          campaign_id?: string
          caption?: string | null
          category?: string
          created_at?: string
          id?: string
          media_type?: string
          photo_url?: string
          reinstall_seq?: number
          store_id?: string
          upload_method?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "installation_photos_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "installation_photos_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "client_stores"
            referencedColumns: ["id"]
          },
        ]
      }
      installation_team_members: {
        Row: {
          cpf: string | null
          created_at: string
          id: string
          is_leader: boolean
          is_unified_doc: boolean
          name: string
          phone: string | null
          rg: string | null
          team_id: string
        }
        ComputedFields: never
        Insert: {
          cpf?: string | null
          created_at?: string
          id?: string
          is_leader?: boolean
          is_unified_doc?: boolean
          name: string
          phone?: string | null
          rg?: string | null
          team_id: string
        }
        Update: {
          cpf?: string | null
          created_at?: string
          id?: string
          is_leader?: boolean
          is_unified_doc?: boolean
          name?: string
          phone?: string | null
          rg?: string | null
          team_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "installation_team_members_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "installation_teams"
            referencedColumns: ["id"]
          },
        ]
      }
      installation_team_vehicles: {
        Row: {
          brand: string | null
          color: string | null
          created_at: string
          id: string
          name: string
          plate: string | null
          team_id: string
        }
        ComputedFields: never
        Insert: {
          brand?: string | null
          color?: string | null
          created_at?: string
          id?: string
          name?: string
          plate?: string | null
          team_id: string
        }
        Update: {
          brand?: string | null
          color?: string | null
          created_at?: string
          id?: string
          name?: string
          plate?: string | null
          team_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "installation_team_vehicles_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "installation_teams"
            referencedColumns: ["id"]
          },
        ]
      }
      installation_teams: {
        Row: {
          campaign_id: string
          coverage_scope: string
          coverage_values: string[]
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          coverage_scope?: string
          coverage_values?: string[]
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          campaign_id?: string
          coverage_scope?: string
          coverage_values?: string[]
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "installation_teams_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      installer_documents: {
        Row: {
          created_at: string | null
          file_name: string | null
          file_path: string
          id: string
          label: string
          member_id: string
          mime_type: string | null
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          file_name?: string | null
          file_path: string
          id?: string
          label: string
          member_id: string
          mime_type?: string | null
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string | null
          file_name?: string | null
          file_path?: string
          id?: string
          label?: string
          member_id?: string
          mime_type?: string | null
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "installer_documents_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "installation_team_members"
            referencedColumns: ["id"]
          },
        ]
      }
      invites: {
        Row: {
          agency_id: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string | null
          invited_by_name: string | null
          name: string
          permissions: Json | null
          personal_message: string | null
          role: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          agency_id?: string | null
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          invited_by_name?: string | null
          name: string
          permissions?: Json | null
          personal_message?: string | null
          role: string
          token?: string
          used_at?: string | null
        }
        Update: {
          agency_id?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          invited_by_name?: string | null
          name?: string
          permissions?: Json | null
          personal_message?: string | null
          role?: string
          token?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invites_agency_id_fkey1"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
        ]
      }
      lal_tratativa_statuses: {
        Row: {
          admin_only: boolean
          ativo: boolean
          client_id: string
          color: string
          conta_como_ocorrencia: boolean
          created_at: string
          display_order: number
          fallback_status: string | null
          id: string
          is_default: boolean
          is_resolved: boolean
          label: string
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          admin_only?: boolean
          ativo?: boolean
          client_id: string
          color?: string
          conta_como_ocorrencia?: boolean
          created_at?: string
          display_order?: number
          fallback_status?: string | null
          id?: string
          is_default?: boolean
          is_resolved?: boolean
          label: string
          updated_at?: string
          value: string
        }
        Update: {
          admin_only?: boolean
          ativo?: boolean
          client_id?: string
          color?: string
          conta_como_ocorrencia?: boolean
          created_at?: string
          display_order?: number
          fallback_status?: string | null
          id?: string
          is_default?: boolean
          is_resolved?: boolean
          label?: string
          updated_at?: string
          value?: string
        }
        Relationships: [
          {
            foreignKeyName: "lal_tratativa_statuses_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      loja_a_loja_lojas: {
        Row: {
          ativo: boolean | null
          campaign_id: string
          created_at: string | null
          id: string
          store_id: string
          subdivisao_id: string | null
          tipo_id: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          campaign_id: string
          created_at?: string | null
          id?: string
          store_id: string
          subdivisao_id?: string | null
          tipo_id?: string | null
        }
        Update: {
          ativo?: boolean | null
          campaign_id?: string
          created_at?: string | null
          id?: string
          store_id?: string
          subdivisao_id?: string | null
          tipo_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "loja_a_loja_lojas_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loja_a_loja_lojas_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "client_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loja_a_loja_lojas_subdivisao_id_fkey"
            columns: ["subdivisao_id"]
            isOneToOne: false
            referencedRelation: "loja_a_loja_subdivisoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loja_a_loja_lojas_tipo_id_fkey"
            columns: ["tipo_id"]
            isOneToOne: false
            referencedRelation: "loja_a_loja_tipos"
            referencedColumns: ["id"]
          },
        ]
      }
      loja_a_loja_pecas: {
        Row: {
          campaign_id: string
          created_at: string | null
          display_order: number | null
          id: string
          image_url: string | null
          nome: string
          subdivisao_id: string | null
          tipo_id: string | null
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string | null
          display_order?: number | null
          id?: string
          image_url?: string | null
          nome: string
          subdivisao_id?: string | null
          tipo_id?: string | null
        }
        Update: {
          campaign_id?: string
          created_at?: string | null
          display_order?: number | null
          id?: string
          image_url?: string | null
          nome?: string
          subdivisao_id?: string | null
          tipo_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "loja_a_loja_pecas_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loja_a_loja_pecas_subdivisao_id_fkey"
            columns: ["subdivisao_id"]
            isOneToOne: false
            referencedRelation: "loja_a_loja_subdivisoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loja_a_loja_pecas_tipo_id_fkey"
            columns: ["tipo_id"]
            isOneToOne: false
            referencedRelation: "loja_a_loja_tipos"
            referencedColumns: ["id"]
          },
        ]
      }
      loja_a_loja_subdivisoes: {
        Row: {
          created_at: string | null
          display_order: number | null
          id: string
          nome: string
          tipo_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          display_order?: number | null
          id?: string
          nome: string
          tipo_id: string
        }
        Update: {
          created_at?: string | null
          display_order?: number | null
          id?: string
          nome?: string
          tipo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "loja_a_loja_subdivisoes_tipo_id_fkey"
            columns: ["tipo_id"]
            isOneToOne: false
            referencedRelation: "loja_a_loja_tipos"
            referencedColumns: ["id"]
          },
        ]
      }
      loja_a_loja_tipos: {
        Row: {
          campaign_id: string
          created_at: string | null
          display_order: number | null
          id: string
          is_deleted: boolean | null
          letra: string
          nome: string
          tem_subdivisao: boolean | null
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string | null
          display_order?: number | null
          id?: string
          is_deleted?: boolean | null
          letra: string
          nome: string
          tem_subdivisao?: boolean | null
        }
        Update: {
          campaign_id?: string
          created_at?: string | null
          display_order?: number | null
          id?: string
          is_deleted?: boolean | null
          letra?: string
          nome?: string
          tem_subdivisao?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "loja_a_loja_tipos_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          agency_id: string | null
          category: string
          channel: string
          content: string
          content_en: string | null
          content_es: string | null
          content_pt_br: string | null
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          is_customized: boolean
          key: string
          last_translated_at: string | null
          name: string | null
          updated_at: string
          variables: Json | null
        }
        ComputedFields: never
        Insert: {
          agency_id?: string | null
          category?: string
          channel?: string
          content?: string
          content_en?: string | null
          content_es?: string | null
          content_pt_br?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          is_customized?: boolean
          key: string
          last_translated_at?: string | null
          name?: string | null
          updated_at?: string
          variables?: Json | null
        }
        Update: {
          agency_id?: string | null
          category?: string
          channel?: string
          content?: string
          content_en?: string | null
          content_es?: string | null
          content_pt_br?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          is_customized?: boolean
          key?: string
          last_translated_at?: string | null
          name?: string | null
          updated_at?: string
          variables?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "system_messages_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_settings: {
        Row: {
          agency_id: string
          category_id: string | null
          created_at: string
          enabled: boolean
          event_type: string
          id: string
          role_scope: string | null
          updated_at: string | null
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          agency_id: string
          category_id?: string | null
          created_at?: string
          enabled?: boolean
          event_type: string
          id?: string
          role_scope?: string | null
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          agency_id?: string
          category_id?: string | null
          created_at?: string
          enabled?: boolean
          event_type?: string
          id?: string
          role_scope?: string | null
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notification_settings_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_settings_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "permission_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          action_url: string | null
          body: string
          campaign_id: string | null
          client_id: string | null
          created_at: string
          id: string
          metadata: Json | null
          read: boolean
          store_id: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action_url?: string | null
          body: string
          campaign_id?: string | null
          client_id?: string | null
          created_at?: string
          id?: string
          metadata?: Json | null
          read?: boolean
          store_id?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          action_url?: string | null
          body?: string
          campaign_id?: string | null
          client_id?: string | null
          created_at?: string
          id?: string
          metadata?: Json | null
          read?: boolean
          store_id?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "client_stores"
            referencedColumns: ["id"]
          },
        ]
      }
      occurrence_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          occurrence_id: string
          user_display_name: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          occurrence_id: string
          user_display_name: string
          user_id?: string | null
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          occurrence_id?: string
          user_display_name?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "occurrence_comments_occurrence_id_fkey"
            columns: ["occurrence_id"]
            isOneToOne: false
            referencedRelation: "occurrences"
            referencedColumns: ["id"]
          },
        ]
      }
      occurrence_motives: {
        Row: {
          active: boolean | null
          created_at: string | null
          description: string
          display_order: number
          id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          created_at?: string | null
          description: string
          display_order?: number
          id?: string
        }
        Update: {
          active?: boolean | null
          created_at?: string | null
          description?: string
          display_order?: number
          id?: string
        }
        Relationships: []
      }
      occurrence_photos: {
        Row: {
          category: string
          created_at: string
          id: string
          occurrence_id: string
          photo_url: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          id?: string
          occurrence_id: string
          photo_url: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          occurrence_id?: string
          photo_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "occurrence_photos_occurrence_id_fkey"
            columns: ["occurrence_id"]
            isOneToOne: false
            referencedRelation: "occurrences"
            referencedColumns: ["id"]
          },
        ]
      }
      occurrence_statuses: {
        Row: {
          active: boolean
          color: string
          created_at: string
          id: string
          is_default: boolean
          label: string
          order: number
          value: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          color?: string
          created_at?: string
          id?: string
          is_default?: boolean
          label: string
          order?: number
          value: string
        }
        Update: {
          active?: boolean
          color?: string
          created_at?: string
          id?: string
          is_default?: boolean
          label?: string
          order?: number
          value?: string
        }
        Relationships: []
      }
      occurrences: {
        Row: {
          actions_taken: string | null
          agency_observation: string | null
          campaign_id: string
          created_at: string | null
          description: string | null
          expected_resolution_date: string | null
          id: string
          kit_id: string | null
          location_in_store: string | null
          locked: boolean
          motive_id: string | null
          needs_reinstallation: boolean | null
          photo_url: string | null
          piece_id: string | null
          priority: string
          reinstallation_datetime: string | null
          reinstallation_os: string | null
          reporter_email: string | null
          reporter_name: string | null
          reporter_phone_ddd: string | null
          reporter_phone_number: string | null
          reporter_type: string
          resolved_date: string | null
          status: string | null
          store_id: string | null
        }
        ComputedFields: never
        Insert: {
          actions_taken?: string | null
          agency_observation?: string | null
          campaign_id: string
          created_at?: string | null
          description?: string | null
          expected_resolution_date?: string | null
          id?: string
          kit_id?: string | null
          location_in_store?: string | null
          locked?: boolean
          motive_id?: string | null
          needs_reinstallation?: boolean | null
          photo_url?: string | null
          piece_id?: string | null
          priority?: string
          reinstallation_datetime?: string | null
          reinstallation_os?: string | null
          reporter_email?: string | null
          reporter_name?: string | null
          reporter_phone_ddd?: string | null
          reporter_phone_number?: string | null
          reporter_type?: string
          resolved_date?: string | null
          status?: string | null
          store_id?: string | null
        }
        Update: {
          actions_taken?: string | null
          agency_observation?: string | null
          campaign_id?: string
          created_at?: string | null
          description?: string | null
          expected_resolution_date?: string | null
          id?: string
          kit_id?: string | null
          location_in_store?: string | null
          locked?: boolean
          motive_id?: string | null
          needs_reinstallation?: boolean | null
          photo_url?: string | null
          piece_id?: string | null
          priority?: string
          reinstallation_datetime?: string | null
          reinstallation_os?: string | null
          reporter_email?: string | null
          reporter_name?: string | null
          reporter_phone_ddd?: string | null
          reporter_phone_number?: string | null
          reporter_type?: string
          resolved_date?: string | null
          status?: string | null
          store_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "occurrences_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "occurrences_kit_id_fkey"
            columns: ["kit_id"]
            isOneToOne: false
            referencedRelation: "campaign_kits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "occurrences_motive_id_fkey"
            columns: ["motive_id"]
            isOneToOne: false
            referencedRelation: "occurrence_motives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "occurrences_piece_id_fkey"
            columns: ["piece_id"]
            isOneToOne: false
            referencedRelation: "campaign_pieces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "occurrences_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "client_stores"
            referencedColumns: ["id"]
          },
        ]
      }
      permission_categories: {
        Row: {
          can_delete_campaign_stores: boolean
          can_delete_campaigns: boolean
          can_delete_clients: boolean
          can_delete_installations: boolean
          can_delete_lal_acessos: boolean
          can_delete_lal_classificacao: boolean
          can_delete_lal_config: boolean
          can_delete_lal_estrutura: boolean
          can_delete_lal_ocorrencias: boolean
          can_delete_loja_a_loja: boolean
          can_delete_occurrences: boolean
          can_delete_pieces: boolean
          can_delete_schedules: boolean
          can_delete_stores: boolean
          can_edit_campaign_stores: boolean
          can_edit_campaigns: boolean
          can_edit_clients: boolean
          can_edit_installations: boolean
          can_edit_lal_acessos: boolean
          can_edit_lal_classificacao: boolean
          can_edit_lal_config: boolean
          can_edit_lal_estrutura: boolean
          can_edit_lal_ocorrencias: boolean
          can_edit_loja_a_loja: boolean | null
          can_edit_occurrences: boolean
          can_edit_pieces: boolean
          can_edit_reporter_data: boolean
          can_edit_schedules: boolean
          can_edit_stores: boolean
          can_lock_cards: boolean
          can_manage_team_codes: boolean
          can_view_campaign_stores: boolean
          can_view_campaigns: boolean
          can_view_clients: boolean
          can_view_installations: boolean
          can_view_lal_acessos: boolean
          can_view_lal_classificacao: boolean
          can_view_lal_config: boolean
          can_view_lal_estrutura: boolean
          can_view_lal_ocorrencias: boolean
          can_view_loja_a_loja: boolean | null
          can_view_occurrences: boolean
          can_view_photo_checkin: boolean
          can_view_pieces: boolean
          can_view_schedules: boolean
          can_view_stores: boolean
          color: string | null
          created_at: string
          description: string | null
          display_order: number | null
          id: string
          is_default: boolean
          is_system: boolean | null
          name: string
        }
        ComputedFields: never
        Insert: {
          can_delete_campaign_stores?: boolean
          can_delete_campaigns?: boolean
          can_delete_clients?: boolean
          can_delete_installations?: boolean
          can_delete_lal_acessos?: boolean
          can_delete_lal_classificacao?: boolean
          can_delete_lal_config?: boolean
          can_delete_lal_estrutura?: boolean
          can_delete_lal_ocorrencias?: boolean
          can_delete_loja_a_loja?: boolean
          can_delete_occurrences?: boolean
          can_delete_pieces?: boolean
          can_delete_schedules?: boolean
          can_delete_stores?: boolean
          can_edit_campaign_stores?: boolean
          can_edit_campaigns?: boolean
          can_edit_clients?: boolean
          can_edit_installations?: boolean
          can_edit_lal_acessos?: boolean
          can_edit_lal_classificacao?: boolean
          can_edit_lal_config?: boolean
          can_edit_lal_estrutura?: boolean
          can_edit_lal_ocorrencias?: boolean
          can_edit_loja_a_loja?: boolean | null
          can_edit_occurrences?: boolean
          can_edit_pieces?: boolean
          can_edit_reporter_data?: boolean
          can_edit_schedules?: boolean
          can_edit_stores?: boolean
          can_lock_cards?: boolean
          can_manage_team_codes?: boolean
          can_view_campaign_stores?: boolean
          can_view_campaigns?: boolean
          can_view_clients?: boolean
          can_view_installations?: boolean
          can_view_lal_acessos?: boolean
          can_view_lal_classificacao?: boolean
          can_view_lal_config?: boolean
          can_view_lal_estrutura?: boolean
          can_view_lal_ocorrencias?: boolean
          can_view_loja_a_loja?: boolean | null
          can_view_occurrences?: boolean
          can_view_photo_checkin?: boolean
          can_view_pieces?: boolean
          can_view_schedules?: boolean
          can_view_stores?: boolean
          color?: string | null
          created_at?: string
          description?: string | null
          display_order?: number | null
          id?: string
          is_default?: boolean
          is_system?: boolean | null
          name: string
        }
        Update: {
          can_delete_campaign_stores?: boolean
          can_delete_campaigns?: boolean
          can_delete_clients?: boolean
          can_delete_installations?: boolean
          can_delete_lal_acessos?: boolean
          can_delete_lal_classificacao?: boolean
          can_delete_lal_config?: boolean
          can_delete_lal_estrutura?: boolean
          can_delete_lal_ocorrencias?: boolean
          can_delete_loja_a_loja?: boolean
          can_delete_occurrences?: boolean
          can_delete_pieces?: boolean
          can_delete_schedules?: boolean
          can_delete_stores?: boolean
          can_edit_campaign_stores?: boolean
          can_edit_campaigns?: boolean
          can_edit_clients?: boolean
          can_edit_installations?: boolean
          can_edit_lal_acessos?: boolean
          can_edit_lal_classificacao?: boolean
          can_edit_lal_config?: boolean
          can_edit_lal_estrutura?: boolean
          can_edit_lal_ocorrencias?: boolean
          can_edit_loja_a_loja?: boolean | null
          can_edit_occurrences?: boolean
          can_edit_pieces?: boolean
          can_edit_reporter_data?: boolean
          can_edit_schedules?: boolean
          can_edit_stores?: boolean
          can_lock_cards?: boolean
          can_manage_team_codes?: boolean
          can_view_campaign_stores?: boolean
          can_view_campaigns?: boolean
          can_view_clients?: boolean
          can_view_installations?: boolean
          can_view_lal_acessos?: boolean
          can_view_lal_classificacao?: boolean
          can_view_lal_config?: boolean
          can_view_lal_estrutura?: boolean
          can_view_lal_ocorrencias?: boolean
          can_view_loja_a_loja?: boolean | null
          can_view_occurrences?: boolean
          can_view_photo_checkin?: boolean
          can_view_pieces?: boolean
          can_view_schedules?: boolean
          can_view_stores?: boolean
          color?: string | null
          created_at?: string
          description?: string | null
          display_order?: number | null
          id?: string
          is_default?: boolean
          is_system?: boolean | null
          name?: string
        }
        Relationships: []
      }
      permission_grants: {
        Row: {
          action: string
          category_id: string
          created_at: string | null
          granted: boolean
          id: string
          module_key: string
        }
        ComputedFields: never
        Insert: {
          action: string
          category_id: string
          created_at?: string | null
          granted?: boolean
          id?: string
          module_key: string
        }
        Update: {
          action?: string
          category_id?: string
          created_at?: string | null
          granted?: boolean
          id?: string
          module_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "permission_grants_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "permission_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      pieces: {
        Row: {
          category: string
          code: number
          created_at: string
          id: number
          image_full_url: string | null
          image_hash: string | null
          image_report_url: string | null
          image_thumb_url: string | null
          image_url: string | null
          installation_instructions: string
          name: string
          size: string
          specification: string
        }
        ComputedFields: never
        Insert: {
          category: string
          code: number
          created_at?: string
          id?: number
          image_full_url?: string | null
          image_hash?: string | null
          image_report_url?: string | null
          image_thumb_url?: string | null
          image_url?: string | null
          installation_instructions?: string
          name: string
          size: string
          specification?: string
        }
        Update: {
          category?: string
          code?: number
          created_at?: string
          id?: number
          image_full_url?: string | null
          image_hash?: string | null
          image_report_url?: string | null
          image_thumb_url?: string | null
          image_url?: string | null
          installation_instructions?: string
          name?: string
          size?: string
          specification?: string
        }
        Relationships: []
      }
      portal_config_layout: {
        Row: {
          card_order: string[]
          collapsed_cards: string[]
          id: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          card_order?: string[]
          collapsed_cards?: string[]
          id?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          card_order?: string[]
          collapsed_cards?: string[]
          id?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          agency_id: string | null
          approval_status: Database["public"]["Enums"]["approval_status"]
          avatar_url: string | null
          client_id: string | null
          company: string | null
          created_at: string
          display_name: string | null
          first_login_at: string | null
          id: string
          job_title: string | null
          last_seen_at: string | null
          login_count: number | null
          loja_a_loja_tab_order: string[] | null
          name_confirmed: boolean
          nickname: string | null
          phone: string | null
          phone_is_whatsapp: boolean | null
          preferred_language: string | null
          preferred_theme: string
          theme_hue: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          agency_id?: string | null
          approval_status?: Database["public"]["Enums"]["approval_status"]
          avatar_url?: string | null
          client_id?: string | null
          company?: string | null
          created_at?: string
          display_name?: string | null
          first_login_at?: string | null
          id?: string
          job_title?: string | null
          last_seen_at?: string | null
          login_count?: number | null
          loja_a_loja_tab_order?: string[] | null
          name_confirmed?: boolean
          nickname?: string | null
          phone?: string | null
          phone_is_whatsapp?: boolean | null
          preferred_language?: string | null
          preferred_theme?: string
          theme_hue?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          agency_id?: string | null
          approval_status?: Database["public"]["Enums"]["approval_status"]
          avatar_url?: string | null
          client_id?: string | null
          company?: string | null
          created_at?: string
          display_name?: string | null
          first_login_at?: string | null
          id?: string
          job_title?: string | null
          last_seen_at?: string | null
          login_count?: number | null
          loja_a_loja_tab_order?: string[] | null
          name_confirmed?: boolean
          nickname?: string | null
          phone?: string | null
          phone_is_whatsapp?: boolean | null
          preferred_language?: string | null
          preferred_theme?: string
          theme_hue?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      q3d_cost_settings: {
        Row: {
          desired_margin: number | null
          energy_cost_per_hour: number | null
          filament_price_per_kg: number | null
          id: string
          ml_commission_rate: number | null
          packaging_cost: number | null
          shopee_commission_rate: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          desired_margin?: number | null
          energy_cost_per_hour?: number | null
          filament_price_per_kg?: number | null
          id?: string
          ml_commission_rate?: number | null
          packaging_cost?: number | null
          shopee_commission_rate?: number | null
          updated_at?: string | null
        }
        Update: {
          desired_margin?: number | null
          energy_cost_per_hour?: number | null
          filament_price_per_kg?: number | null
          id?: string
          ml_commission_rate?: number | null
          packaging_cost?: number | null
          shopee_commission_rate?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      q3d_drops: {
        Row: {
          created_at: string | null
          description: string | null
          drop_image_url: string | null
          drop_link: string | null
          drop_name: string
          id: string
          source: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          drop_image_url?: string | null
          drop_link?: string | null
          drop_name: string
          id?: string
          source?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          drop_image_url?: string | null
          drop_link?: string | null
          drop_name?: string
          id?: string
          source?: string | null
        }
        Relationships: []
      }
      q3d_listings: {
        Row: {
          caption_instagram: string | null
          caption_tiktok: string | null
          description_ml: string | null
          description_shopee: string | null
          hashtags: string | null
          id: string
          piece_id: string | null
          platform: string
          price: number | null
          published_at: string | null
          status: string | null
          title: string | null
        }
        ComputedFields: never
        Insert: {
          caption_instagram?: string | null
          caption_tiktok?: string | null
          description_ml?: string | null
          description_shopee?: string | null
          hashtags?: string | null
          id?: string
          piece_id?: string | null
          platform: string
          price?: number | null
          published_at?: string | null
          status?: string | null
          title?: string | null
        }
        Update: {
          caption_instagram?: string | null
          caption_tiktok?: string | null
          description_ml?: string | null
          description_shopee?: string | null
          hashtags?: string | null
          id?: string
          piece_id?: string | null
          platform?: string
          price?: number | null
          published_at?: string | null
          status?: string | null
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "q3d_listings_piece_id_fkey"
            columns: ["piece_id"]
            isOneToOne: false
            referencedRelation: "q3d_pieces"
            referencedColumns: ["id"]
          },
        ]
      }
      q3d_pieces: {
        Row: {
          active: boolean | null
          available_as: string | null
          created_at: string | null
          drop_id: string | null
          filament_grams: number | null
          id: string
          image_url: string | null
          name: string
          piece_url: string | null
          price_chaveiro: number | null
          price_figura: number | null
          print_hours: number | null
          status: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          available_as?: string | null
          created_at?: string | null
          drop_id?: string | null
          filament_grams?: number | null
          id?: string
          image_url?: string | null
          name: string
          piece_url?: string | null
          price_chaveiro?: number | null
          price_figura?: number | null
          print_hours?: number | null
          status?: string | null
        }
        Update: {
          active?: boolean | null
          available_as?: string | null
          created_at?: string | null
          drop_id?: string | null
          filament_grams?: number | null
          id?: string
          image_url?: string | null
          name?: string
          piece_url?: string | null
          price_chaveiro?: number | null
          price_figura?: number | null
          print_hours?: number | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "q3d_pieces_drop_id_fkey"
            columns: ["drop_id"]
            isOneToOne: false
            referencedRelation: "q3d_drops"
            referencedColumns: ["id"]
          },
        ]
      }
      q3d_sales: {
        Row: {
          commission_rate: number | null
          created_at: string | null
          gross_revenue: number | null
          id: string
          listing_id: string | null
          net_profit: number | null
          piece_id: string | null
          platform: string | null
          production_cost: number | null
          quantity: number | null
          sale_date: string | null
          unit_price: number | null
        }
        ComputedFields: never
        Insert: {
          commission_rate?: number | null
          created_at?: string | null
          gross_revenue?: number | null
          id?: string
          listing_id?: string | null
          net_profit?: number | null
          piece_id?: string | null
          platform?: string | null
          production_cost?: number | null
          quantity?: number | null
          sale_date?: string | null
          unit_price?: number | null
        }
        Update: {
          commission_rate?: number | null
          created_at?: string | null
          gross_revenue?: number | null
          id?: string
          listing_id?: string | null
          net_profit?: number | null
          piece_id?: string | null
          platform?: string | null
          production_cost?: number | null
          quantity?: number | null
          sale_date?: string | null
          unit_price?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "q3d_sales_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "q3d_listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "q3d_sales_piece_id_fkey"
            columns: ["piece_id"]
            isOneToOne: false
            referencedRelation: "q3d_pieces"
            referencedColumns: ["id"]
          },
        ]
      }
      rateio_review_justificativas: {
        Row: {
          client_id: string
          created_at: string
          created_by: string | null
          escopo: string
          finding_type: string
          fingerprint: string
          id: string
          item_name: string | null
          motivo: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          created_by?: string | null
          escopo?: string
          finding_type: string
          fingerprint: string
          id?: string
          item_name?: string | null
          motivo: string
        }
        Update: {
          client_id?: string
          created_at?: string
          created_by?: string | null
          escopo?: string
          finding_type?: string
          fingerprint?: string
          id?: string
          item_name?: string | null
          motivo?: string
        }
        Relationships: []
      }
      schedule_history: {
        Row: {
          campaign_id: string
          content: string
          created_at: string
          id: string
          store_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          content: string
          created_at?: string
          id?: string
          store_id: string
          user_id: string
        }
        Update: {
          campaign_id?: string
          content?: string
          created_at?: string
          id?: string
          store_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "schedule_history_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_history_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "client_stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_cluster_presets: {
        Row: {
          client_id: string
          created_at: string
          created_by: string | null
          field_key: string
          groups: NonNullable<Json>
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          created_by?: string | null
          field_key: string
          groups?: NonNullable<Json>
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          created_by?: string | null
          field_key?: string
          groups?: NonNullable<Json>
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_cluster_presets_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      store_compliance_checks: {
        Row: {
          campaign_id: string
          checked_at: string | null
          checked_by_token: string | null
          created_at: string | null
          id: string
          notes: string | null
          overall_status: string
          store_id: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          checked_at?: string | null
          checked_by_token?: string | null
          created_at?: string | null
          id?: string
          notes?: string | null
          overall_status?: string
          store_id: string
        }
        Update: {
          campaign_id?: string
          checked_at?: string | null
          checked_by_token?: string | null
          created_at?: string | null
          id?: string
          notes?: string | null
          overall_status?: string
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_compliance_checks_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_compliance_checks_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "client_stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_compliance_items: {
        Row: {
          check_id: string
          created_at: string | null
          creates_occurrence: boolean | null
          creates_replacement: boolean | null
          id: string
          loja_a_loja_peca_id: string | null
          notes: string | null
          photo_urls: string[] | null
          status: string
          subdivisao_id: string | null
          tipo_id: string | null
        }
        ComputedFields: never
        Insert: {
          check_id: string
          created_at?: string | null
          creates_occurrence?: boolean | null
          creates_replacement?: boolean | null
          id?: string
          loja_a_loja_peca_id?: string | null
          notes?: string | null
          photo_urls?: string[] | null
          status?: string
          subdivisao_id?: string | null
          tipo_id?: string | null
        }
        Update: {
          check_id?: string
          created_at?: string | null
          creates_occurrence?: boolean | null
          creates_replacement?: boolean | null
          id?: string
          loja_a_loja_peca_id?: string | null
          notes?: string | null
          photo_urls?: string[] | null
          status?: string
          subdivisao_id?: string | null
          tipo_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "store_compliance_items_check_id_fkey"
            columns: ["check_id"]
            isOneToOne: false
            referencedRelation: "store_compliance_checks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_compliance_items_loja_a_loja_peca_id_fkey"
            columns: ["loja_a_loja_peca_id"]
            isOneToOne: false
            referencedRelation: "loja_a_loja_pecas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_compliance_items_subdivisao_id_fkey"
            columns: ["subdivisao_id"]
            isOneToOne: false
            referencedRelation: "loja_a_loja_subdivisoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_compliance_items_tipo_id_fkey"
            columns: ["tipo_id"]
            isOneToOne: false
            referencedRelation: "loja_a_loja_tipos"
            referencedColumns: ["id"]
          },
        ]
      }
      store_contact_roles: {
        Row: {
          client_id: string
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          client_id?: string
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_contact_roles_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      store_contacts: {
        Row: {
          created_at: string
          email: string | null
          id: string
          name: string
          phone: string | null
          role_id: string | null
          store_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          name?: string
          phone?: string | null
          role_id?: string | null
          store_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          name?: string
          phone?: string | null
          role_id?: string | null
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_contacts_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "store_contact_roles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_contacts_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "client_stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_import_batches: {
        Row: {
          added_count: number
          client_id: string
          created_at: string
          created_by: string | null
          deactivated_count: number
          file_name: string | null
          id: string
          reverted_at: string | null
          reverted_by: string | null
          updated_count: number
        }
        ComputedFields: never
        Insert: {
          added_count?: number
          client_id: string
          created_at?: string
          created_by?: string | null
          deactivated_count?: number
          file_name?: string | null
          id?: string
          reverted_at?: string | null
          reverted_by?: string | null
          updated_count?: number
        }
        Update: {
          added_count?: number
          client_id?: string
          created_at?: string
          created_by?: string | null
          deactivated_count?: number
          file_name?: string | null
          id?: string
          reverted_at?: string | null
          reverted_by?: string | null
          updated_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "store_import_batches_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      store_import_snapshot_items: {
        Row: {
          action: string
          batch_id: string
          before_data: Json | null
          created_at: string
          id: string
          store_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          batch_id: string
          before_data?: Json | null
          created_at?: string
          id?: string
          store_id: string
        }
        Update: {
          action?: string
          batch_id?: string
          before_data?: Json | null
          created_at?: string
          id?: string
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_import_snapshot_items_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "store_import_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_import_snapshot_items_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "client_stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_maintenance_requests: {
        Row: {
          agency_notes: string | null
          campaign_id: string
          completed_at: string | null
          created_at: string | null
          description: string
          id: string
          loja_a_loja_peca_id: string | null
          opened_by: string
          opened_by_user_id: string | null
          photo_urls: string[] | null
          priority: string
          scheduled_date: string | null
          status: string
          store_id: string
          subdivisao_id: string | null
          tipo_id: string | null
        }
        ComputedFields: never
        Insert: {
          agency_notes?: string | null
          campaign_id: string
          completed_at?: string | null
          created_at?: string | null
          description: string
          id?: string
          loja_a_loja_peca_id?: string | null
          opened_by?: string
          opened_by_user_id?: string | null
          photo_urls?: string[] | null
          priority?: string
          scheduled_date?: string | null
          status?: string
          store_id: string
          subdivisao_id?: string | null
          tipo_id?: string | null
        }
        Update: {
          agency_notes?: string | null
          campaign_id?: string
          completed_at?: string | null
          created_at?: string | null
          description?: string
          id?: string
          loja_a_loja_peca_id?: string | null
          opened_by?: string
          opened_by_user_id?: string | null
          photo_urls?: string[] | null
          priority?: string
          scheduled_date?: string | null
          status?: string
          store_id?: string
          subdivisao_id?: string | null
          tipo_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "store_maintenance_requests_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_maintenance_requests_loja_a_loja_peca_id_fkey"
            columns: ["loja_a_loja_peca_id"]
            isOneToOne: false
            referencedRelation: "loja_a_loja_pecas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_maintenance_requests_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "client_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_maintenance_requests_subdivisao_id_fkey"
            columns: ["subdivisao_id"]
            isOneToOne: false
            referencedRelation: "loja_a_loja_subdivisoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_maintenance_requests_tipo_id_fkey"
            columns: ["tipo_id"]
            isOneToOne: false
            referencedRelation: "loja_a_loja_tipos"
            referencedColumns: ["id"]
          },
        ]
      }
      store_occurrence_reports: {
        Row: {
          agency_notes: string | null
          campaign_id: string
          campaign_item_code: number | null
          campaign_item_name: string | null
          campaign_kit_id: string | null
          campaign_piece_id: string | null
          created_at: string | null
          description: string | null
          expected_resolution_date: string | null
          id: string
          loja_a_loja_peca_id: string | null
          material_arrived_by_name: string | null
          material_arrived_date: string | null
          material_arrived_recorded_at: string | null
          material_eta_date: string | null
          material_sent_by_name: string | null
          material_sent_date: string | null
          material_sent_recorded_at: string | null
          material_tracking_code: string | null
          motive_id: string | null
          needs_material_shipment: boolean
          needs_reinstallation: boolean
          photo_urls: string[] | null
          priority: string
          reinstallation_by_name: string | null
          reinstallation_os: string | null
          reinstallation_recorded_at: string | null
          reinstallation_scheduled_at: string | null
          reporter_type: string
          resolution_photo_urls: string[] | null
          resolved_at: string | null
          resolved_by_user_id: string | null
          status: string
          store_id: string
          subdivisao_id: string | null
          tipo_id: string | null
          token_id: string
          tratativa_notes: string | null
          tratativa_status: string
        }
        ComputedFields: never
        Insert: {
          agency_notes?: string | null
          campaign_id: string
          campaign_item_code?: number | null
          campaign_item_name?: string | null
          campaign_kit_id?: string | null
          campaign_piece_id?: string | null
          created_at?: string | null
          description?: string | null
          expected_resolution_date?: string | null
          id?: string
          loja_a_loja_peca_id?: string | null
          material_arrived_by_name?: string | null
          material_arrived_date?: string | null
          material_arrived_recorded_at?: string | null
          material_eta_date?: string | null
          material_sent_by_name?: string | null
          material_sent_date?: string | null
          material_sent_recorded_at?: string | null
          material_tracking_code?: string | null
          motive_id?: string | null
          needs_material_shipment?: boolean
          needs_reinstallation?: boolean
          photo_urls?: string[] | null
          priority?: string
          reinstallation_by_name?: string | null
          reinstallation_os?: string | null
          reinstallation_recorded_at?: string | null
          reinstallation_scheduled_at?: string | null
          reporter_type?: string
          resolution_photo_urls?: string[] | null
          resolved_at?: string | null
          resolved_by_user_id?: string | null
          status?: string
          store_id: string
          subdivisao_id?: string | null
          tipo_id?: string | null
          token_id: string
          tratativa_notes?: string | null
          tratativa_status?: string
        }
        Update: {
          agency_notes?: string | null
          campaign_id?: string
          campaign_item_code?: number | null
          campaign_item_name?: string | null
          campaign_kit_id?: string | null
          campaign_piece_id?: string | null
          created_at?: string | null
          description?: string | null
          expected_resolution_date?: string | null
          id?: string
          loja_a_loja_peca_id?: string | null
          material_arrived_by_name?: string | null
          material_arrived_date?: string | null
          material_arrived_recorded_at?: string | null
          material_eta_date?: string | null
          material_sent_by_name?: string | null
          material_sent_date?: string | null
          material_sent_recorded_at?: string | null
          material_tracking_code?: string | null
          motive_id?: string | null
          needs_material_shipment?: boolean
          needs_reinstallation?: boolean
          photo_urls?: string[] | null
          priority?: string
          reinstallation_by_name?: string | null
          reinstallation_os?: string | null
          reinstallation_recorded_at?: string | null
          reinstallation_scheduled_at?: string | null
          reporter_type?: string
          resolution_photo_urls?: string[] | null
          resolved_at?: string | null
          resolved_by_user_id?: string | null
          status?: string
          store_id?: string
          subdivisao_id?: string | null
          tipo_id?: string | null
          token_id?: string
          tratativa_notes?: string | null
          tratativa_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_occurrence_reports_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_occurrence_reports_campaign_kit_id_fkey"
            columns: ["campaign_kit_id"]
            isOneToOne: false
            referencedRelation: "campaign_kits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_occurrence_reports_campaign_piece_id_fkey"
            columns: ["campaign_piece_id"]
            isOneToOne: false
            referencedRelation: "campaign_pieces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_occurrence_reports_loja_a_loja_peca_id_fkey"
            columns: ["loja_a_loja_peca_id"]
            isOneToOne: false
            referencedRelation: "loja_a_loja_pecas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_occurrence_reports_motive_id_fkey"
            columns: ["motive_id"]
            isOneToOne: false
            referencedRelation: "store_portal_motivos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_occurrence_reports_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "client_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_occurrence_reports_subdivisao_id_fkey"
            columns: ["subdivisao_id"]
            isOneToOne: false
            referencedRelation: "loja_a_loja_subdivisoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_occurrence_reports_tipo_id_fkey"
            columns: ["tipo_id"]
            isOneToOne: false
            referencedRelation: "loja_a_loja_tipos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_occurrence_reports_token_id_fkey"
            columns: ["token_id"]
            isOneToOne: false
            referencedRelation: "store_portal_tokens"
            referencedColumns: ["id"]
          },
        ]
      }
      store_pieces: {
        Row: {
          id: number
          piece_id: number
          quantity: number
          store_id: number
        }
        ComputedFields: never
        Insert: {
          id?: number
          piece_id: number
          quantity?: number
          store_id: number
        }
        Update: {
          id?: number
          piece_id?: number
          quantity?: number
          store_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "store_pieces_piece_id_fkey"
            columns: ["piece_id"]
            isOneToOne: false
            referencedRelation: "pieces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_pieces_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_portal_config: {
        Row: {
          blocked_piece_message: string | null
          campaign_id: string
          created_at: string | null
          deadline_conformidade: string | null
          deadline_manutencao: string | null
          deadline_ocorrencias: string | null
          deadline_reposicoes: string | null
          id: string
          module_conformidade: boolean
          module_manutencao: boolean
          module_ocorrencias: boolean
          module_reposicoes: boolean
          occurrences_portal_subtitle: string | null
          occurrences_portal_title: string | null
          portal_title: string | null
          portal_welcome_message: string | null
          reporter_agency_label: string | null
          reporter_client_label: string | null
          reporter_custom: string[] | null
          reporter_options: string[] | null
          show_priority: boolean
          updated_at: string | null
          whatsapp_contact: string | null
        }
        ComputedFields: never
        Insert: {
          blocked_piece_message?: string | null
          campaign_id: string
          created_at?: string | null
          deadline_conformidade?: string | null
          deadline_manutencao?: string | null
          deadline_ocorrencias?: string | null
          deadline_reposicoes?: string | null
          id?: string
          module_conformidade?: boolean
          module_manutencao?: boolean
          module_ocorrencias?: boolean
          module_reposicoes?: boolean
          occurrences_portal_subtitle?: string | null
          occurrences_portal_title?: string | null
          portal_title?: string | null
          portal_welcome_message?: string | null
          reporter_agency_label?: string | null
          reporter_client_label?: string | null
          reporter_custom?: string[] | null
          reporter_options?: string[] | null
          show_priority?: boolean
          updated_at?: string | null
          whatsapp_contact?: string | null
        }
        Update: {
          blocked_piece_message?: string | null
          campaign_id?: string
          created_at?: string | null
          deadline_conformidade?: string | null
          deadline_manutencao?: string | null
          deadline_ocorrencias?: string | null
          deadline_reposicoes?: string | null
          id?: string
          module_conformidade?: boolean
          module_manutencao?: boolean
          module_ocorrencias?: boolean
          module_reposicoes?: boolean
          occurrences_portal_subtitle?: string | null
          occurrences_portal_title?: string | null
          portal_title?: string | null
          portal_welcome_message?: string | null
          reporter_agency_label?: string | null
          reporter_client_label?: string | null
          reporter_custom?: string[] | null
          reporter_options?: string[] | null
          show_priority?: boolean
          updated_at?: string | null
          whatsapp_contact?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "store_portal_config_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: true
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      store_portal_motivos: {
        Row: {
          ativo: boolean
          client_id: string
          created_at: string | null
          descricao: string
          id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          client_id: string
          created_at?: string | null
          descricao: string
          id?: string
          sort_order?: number
        }
        Update: {
          ativo?: boolean
          client_id?: string
          created_at?: string | null
          descricao?: string
          id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "store_portal_motivos_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      store_portal_store_overrides: {
        Row: {
          campaign_id: string
          created_at: string | null
          id: string
          module_conformidade: boolean | null
          module_manutencao: boolean | null
          module_ocorrencias: boolean | null
          module_reposicoes: boolean | null
          store_id: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string | null
          id?: string
          module_conformidade?: boolean | null
          module_manutencao?: boolean | null
          module_ocorrencias?: boolean | null
          module_reposicoes?: boolean | null
          store_id: string
        }
        Update: {
          campaign_id?: string
          created_at?: string | null
          id?: string
          module_conformidade?: boolean | null
          module_manutencao?: boolean | null
          module_ocorrencias?: boolean | null
          module_reposicoes?: boolean | null
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_portal_store_overrides_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_portal_store_overrides_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "client_stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_portal_tokens: {
        Row: {
          campaign_id: string
          created_at: string | null
          id: string
          store_id: string
          token: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string | null
          id?: string
          store_id: string
          token?: string
        }
        Update: {
          campaign_id?: string
          created_at?: string | null
          id?: string
          store_id?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_portal_tokens_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_portal_tokens_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "client_stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_replacement_requests: {
        Row: {
          agency_notes: string | null
          campaign_id: string
          id: string
          loja_a_loja_peca_id: string | null
          photo_urls: string[] | null
          quantity_requested: number
          reason: string
          requested_at: string | null
          reviewed_at: string | null
          reviewed_by_user_id: string | null
          status: string
          store_id: string
          subdivisao_id: string | null
          supplier_notes: string | null
          tipo_id: string | null
          token_id: string | null
        }
        ComputedFields: never
        Insert: {
          agency_notes?: string | null
          campaign_id: string
          id?: string
          loja_a_loja_peca_id?: string | null
          photo_urls?: string[] | null
          quantity_requested?: number
          reason: string
          requested_at?: string | null
          reviewed_at?: string | null
          reviewed_by_user_id?: string | null
          status?: string
          store_id: string
          subdivisao_id?: string | null
          supplier_notes?: string | null
          tipo_id?: string | null
          token_id?: string | null
        }
        Update: {
          agency_notes?: string | null
          campaign_id?: string
          id?: string
          loja_a_loja_peca_id?: string | null
          photo_urls?: string[] | null
          quantity_requested?: number
          reason?: string
          requested_at?: string | null
          reviewed_at?: string | null
          reviewed_by_user_id?: string | null
          status?: string
          store_id?: string
          subdivisao_id?: string | null
          supplier_notes?: string | null
          tipo_id?: string | null
          token_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "store_replacement_requests_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_replacement_requests_loja_a_loja_peca_id_fkey"
            columns: ["loja_a_loja_peca_id"]
            isOneToOne: false
            referencedRelation: "loja_a_loja_pecas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_replacement_requests_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "client_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_replacement_requests_subdivisao_id_fkey"
            columns: ["subdivisao_id"]
            isOneToOne: false
            referencedRelation: "loja_a_loja_subdivisoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_replacement_requests_tipo_id_fkey"
            columns: ["tipo_id"]
            isOneToOne: false
            referencedRelation: "loja_a_loja_tipos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_replacement_requests_token_id_fkey"
            columns: ["token_id"]
            isOneToOne: false
            referencedRelation: "store_portal_tokens"
            referencedColumns: ["id"]
          },
        ]
      }
      stores: {
        Row: {
          created_at: string
          id: number
          model: string
          name: string
          number: number
          primary_mod: string
          requer_instalacao: boolean
          secondary_mod: string
          type: string
          uf: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: number
          model: string
          name: string
          number: number
          primary_mod: string
          requer_instalacao?: boolean
          secondary_mod: string
          type: string
          uf: string
        }
        Update: {
          created_at?: string
          id?: number
          model?: string
          name?: string
          number?: number
          primary_mod?: string
          requer_instalacao?: boolean
          secondary_mod?: string
          type?: string
          uf?: string
        }
        Relationships: []
      }
      supplier_comments: {
        Row: {
          agency_id: string
          content: string
          created_at: string
          id: string
          supplier_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          agency_id: string
          content: string
          created_at?: string
          id?: string
          supplier_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          agency_id?: string
          content?: string
          created_at?: string
          id?: string
          supplier_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_comments_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_comments_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "agency_suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_invitations: {
        Row: {
          agency_id: string
          created_at: string | null
          created_by: string | null
          expires_at: string
          id: string
          status: string
          supplier_id: string | null
          token: string
        }
        ComputedFields: never
        Insert: {
          agency_id: string
          created_at?: string | null
          created_by?: string | null
          expires_at: string
          id?: string
          status?: string
          supplier_id?: string | null
          token?: string
        }
        Update: {
          agency_id?: string
          created_at?: string | null
          created_by?: string | null
          expires_at?: string
          id?: string
          status?: string
          supplier_id?: string | null
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_invitations_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_invitations_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "agency_suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_spec_suggestions: {
        Row: {
          campaign_id: string
          created_at: string | null
          id: string
          orcado_por: string
          original_spec: string | null
          piece_id: string
          suggested_spec: string
          supplier_id: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string | null
          id?: string
          orcado_por?: string
          original_spec?: string | null
          piece_id: string
          suggested_spec: string
          supplier_id: string
        }
        Update: {
          campaign_id?: string
          created_at?: string | null
          id?: string
          orcado_por?: string
          original_spec?: string | null
          piece_id?: string
          suggested_spec?: string
          supplier_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_spec_suggestions_piece_id_fkey"
            columns: ["piece_id"]
            isOneToOne: false
            referencedRelation: "campaign_pieces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_spec_suggestions_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "budget_suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      system_backup_runs: {
        Row: {
          created_at: string
          error_message: string | null
          files_count: number | null
          finished_at: string | null
          id: string
          size_bytes: number | null
          started_at: string
          status: string
          storage_path: string | null
          tables_count: number | null
          trigger: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          files_count?: number | null
          finished_at?: string | null
          id?: string
          size_bytes?: number | null
          started_at?: string
          status?: string
          storage_path?: string | null
          tables_count?: number | null
          trigger?: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          files_count?: number | null
          finished_at?: string | null
          id?: string
          size_bytes?: number | null
          started_at?: string
          status?: string
          storage_path?: string | null
          tables_count?: number | null
          trigger?: string
        }
        Relationships: []
      }
      user_agency_access: {
        Row: {
          agency_id: string
          can_edit: boolean
          category_id: string | null
          created_at: string
          id: string
          suspended: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          agency_id: string
          can_edit?: boolean
          category_id?: string | null
          created_at?: string
          id?: string
          suspended?: boolean
          user_id: string
        }
        Update: {
          agency_id?: string
          can_edit?: boolean
          category_id?: string | null
          created_at?: string
          id?: string
          suspended?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_agency_access_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_agency_access_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "permission_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      user_agency_favorites: {
        Row: {
          agency_id: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          agency_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          agency_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_agency_favorites_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
        ]
      }
      user_campaign_access: {
        Row: {
          campaign_id: string
          category_id: string | null
          created_at: string
          id: string
          suspended: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          category_id?: string | null
          created_at?: string
          id?: string
          suspended?: boolean
          user_id: string
        }
        Update: {
          campaign_id?: string
          category_id?: string | null
          created_at?: string
          id?: string
          suspended?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_campaign_access_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_campaign_access_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "permission_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      user_campaign_favorites: {
        Row: {
          campaign_id: string
          created_at: string
          id: string
          position: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          id?: string
          position?: number | null
          user_id: string
        }
        Update: {
          campaign_id?: string
          created_at?: string
          id?: string
          position?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_campaign_favorites_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      user_client_access: {
        Row: {
          can_edit: boolean
          category_id: string | null
          client_id: string
          created_at: string
          id: string
          suspended: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          can_edit?: boolean
          category_id?: string | null
          client_id: string
          created_at?: string
          id?: string
          suspended?: boolean
          user_id: string
        }
        Update: {
          can_edit?: boolean
          category_id?: string | null
          client_id?: string
          created_at?: string
          id?: string
          suspended?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_client_access_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "permission_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_client_access_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      user_client_favorites: {
        Row: {
          client_id: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          client_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_client_favorites_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      system_messages: {
        Row: {
          agency_id: string | null
          category: string | null
          content: string | null
          created_at: string | null
          id: string | null
          key: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          agency_id?: never
          category?: string | null
          content?: string | null
          created_at?: string | null
          id?: string | null
          key?: string | null
          updated_at?: string | null
        }
        Update: {
          agency_id?: never
          category?: string | null
          content?: string | null
          created_at?: string | null
          id?: string | null
          key?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      advance_budget_phase: {
        Args: {
          p_campaign_id: string
          p_force?: boolean
          p_target_phase: string
        }
        Returns: Json
      }
      approve_budget_qty_requote: { Args: { p_id: string }; Returns: Json }
      bulk_update_occurrence_status: {
        Args: {
          _campaign_id: string
          _occurrence_ids: string[]
          _status: string
        }
        Returns: number
      }
      campaigns_set_active: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      can_edit_prices: { Args: { p_campaign_id: string }; Returns: boolean }
      can_edit_rateio: { Args: { p_campaign_id: string }; Returns: boolean }
      check_category_permission: {
        Args: {
          _action: string
          _category_id: string
          _legacy_column_name?: string
          _module_key: string
        }
        Returns: boolean
      }
      cleanup_kit_only_piece_allocations: {
        Args: {
          p_campaign_id: string
          p_excluding_kit_id?: string
          p_piece_id: string
        }
        Returns: number
      }
      clone_campaign_for_renegotiation: {
        Args: { _source_campaign_id: string }
        Returns: string
      }
      compute_budget_qty_requote_changes: {
        Args: { p_campaign_id: string; p_existing: Json }
        Returns: Json
      }
      confirm_material_arrival_by_store: {
        Args: {
          p_arrived_date: string
          p_occurrence_id: string
          p_token: string
        }
        Returns: Json
      }
      count_active_suppliers: {
        Args: { p_campaign_id: string }
        Returns: number
      }
      create_budget_qty_requote:
        | {
            Args: {
              p_campaign_id: string
              p_notes?: string
              p_qty_changes: Json
              p_supplier_id: string
            }
            Returns: Json
          }
        | {
            Args: {
              p_campaign_id: string
              p_expires_at: string
              p_selected_keys: string[]
              p_supplier_id: string
            }
            Returns: Json
          }
      create_followup_supplier_invitation: {
        Args: { p_original_token: string; p_supplier_id: string }
        Returns: Json
      }
      create_negotiation_rateio_copy: {
        Args: { p_campaign_id: string }
        Returns: Json
      }
      create_profile_on_invite: {
        Args: { p_agency_id: string; p_display_name: string; p_user_id: string }
        Returns: undefined
      }
      create_role_on_invite: {
        Args: {
          p_role: Database["public"]["Enums"]["app_role"]
          p_user_id: string
        }
        Returns: undefined
      }
      criar_notificacao: {
        Args: {
          _action_url?: string
          _agency_id: string
          _body?: string
          _campaign_id?: string
          _client_id?: string
          _store_id?: string
          _title?: string
          _type?: string
        }
        Returns: undefined
      }
      criar_notificacao_segura: {
        Args: {
          _action_url: string
          _agency_id: string
          _body: string
          _campaign_id: string
          _client_id: string
          _store_id: string
          _title: string
          _type: string
        }
        Returns: undefined
      }
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      delete_installation_photo_record: {
        Args: { p_photo_id: string }
        Returns: Json
      }
      delete_kit_piece_with_cleanup: {
        Args: { p_kit_piece_id: string }
        Returns: number
      }
      email_queue_dispatch: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      generate_requote_token: {
        Args: { p_deadline_days?: number; p_request_id: string }
        Returns: string
      }
      get_adjustment_requote: { Args: { p_token: string }; Returns: Json }
      get_batch_user_access_details: {
        Args: {
          p_resource_ids: string[]
          p_resource_type: string
          p_user_ids: string[]
        }
        Returns: {
          current_category_id: string
          current_category_name: string
          resource_id: string
          user_id: string
        }[]
      }
      get_budget_qty_requote: { Args: { p_token: string }; Returns: Json }
      get_campaign_automations_for_import: {
        Args: { p_campaign_id: string }
        Returns: Json
      }
      get_campaign_data_for_import: {
        Args: { p_campaign_id: string }
        Returns: Json
      }
      get_campaign_people: { Args: { _campaign_id: string }; Returns: Json }
      get_campaign_store_links: {
        Args: { _campaign_id: string }
        Returns: {
          store_id: string
          token: string
        }[]
      }
      get_client_campaigns_for_import: {
        Args: { p_client_id: string }
        Returns: {
          id: string
          name: string
        }[]
      }
      get_client_form_directory_by_token: {
        Args: { p_token: string }
        Returns: Json
      }
      get_client_piece_specs: {
        Args: { p_client_id: string; p_exclude_campaign_id?: string }
        Returns: Json
      }
      get_client_teams_for_import: {
        Args: { p_client_id: string }
        Returns: Json
      }
      get_invite_by_token: { Args: { p_token: string }; Returns: Json }
      get_latest_campaign_in_chain: {
        Args: { p_campaign_id: string }
        Returns: string
      }
      get_occurrences_summary_by_token: {
        Args: { p_token: string }
        Returns: Json
      }
      get_portal_directory_by_token: {
        Args: { p_token: string }
        Returns: Json
      }
      get_portal_token_for_campaign: {
        Args: { p_campaign_id: string }
        Returns: string
      }
      get_public_occurrence_context: {
        Args: { _campaign_id: string }
        Returns: Json
      }
      get_public_occurrence_detail_context: {
        Args: { _occurrence_id: string }
        Returns: Json
      }
      get_supplier_invitation_by_token: {
        Args: { p_token: string }
        Returns: Json
      }
      get_supplier_portal_budget: { Args: { _token: string }; Returns: Json }
      get_supplier_portal_change_markers: {
        Args: { _token: string }
        Returns: Json
      }
      get_supplier_portal_header: {
        Args: { _supplier_token: string }
        Returns: Json
      }
      get_supplier_support_materials: {
        Args: { p_token: string }
        Returns: {
          created_at: string
          display_order: number
          file_name: string
          file_type: string
          file_url: string
          id: string
          title: string
        }[]
      }
      get_user_email: { Args: { _user_id: string }; Returns: string }
      get_user_email_admin: { Args: { _user_id: string }; Returns: string }
      grant_campaign_access_latest: {
        Args: { _campaign_id: string; _category_id?: string; _user_id: string }
        Returns: string
      }
      has_campaign_access: {
        Args: { _campaign_id: string; _user_id: string }
        Returns: boolean
      }
      has_campaign_category_permission: {
        Args: { _campaign_id: string; _permission: string; _user_id: string }
        Returns: boolean
      }
      has_category_permission: {
        Args: { _client_id: string; _permission: string; _user_id: string }
        Returns: boolean
      }
      has_client_access: {
        Args: { _client_id: string; _user_id: string }
        Returns: boolean
      }
      has_client_edit_access: {
        Args: { _client_id: string; _user_id: string }
        Returns: boolean
      }
      has_module_permission: {
        Args: {
          _action: string
          _category_id: string
          _module_key: string
          _user_id: string
        }
        Returns: boolean
      }
      has_permission_category: {
        Args: { _category_name: string; _user_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      has_valid_supplier_invitation_for_agency:
        | { Args: { _agency_id: string }; Returns: boolean }
        | { Args: { _agency_id_text: string }; Returns: boolean }
      has_valid_supplier_invitation_for_supplier: {
        Args: { _supplier_id: string }
        Returns: boolean
      }
      import_campaign_execution: {
        Args: {
          p_photos?: boolean
          p_schedules?: boolean
          p_source_campaign_id: string
          p_target_campaign_id: string
        }
        Returns: Json
      }
      installation_media_is_referenced: {
        Args: { p_path: string }
        Returns: boolean
      }
      is_admin_or_master: { Args: { _user_id: string }; Returns: boolean }
      is_supplier_unlocked: {
        Args: { p_supplier_id: string }
        Returns: boolean
      }
      mark_invite_used: { Args: { p_token: string }; Returns: Json }
      mark_requote_filling: { Args: { p_token: string }; Returns: boolean }
      mark_stale_backup_runs: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      mark_stale_backup_runs_admin: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      process_batch_user_access:
        | {
            Args: {
              p_category_id?: string
              p_resource_ids: string[]
              p_resource_type: string
              p_user_ids: string[]
            }
            Returns: Json
          }
        | {
            Args: {
              p_category_id?: string
              p_replace_existing?: boolean
              p_resource_ids: string[]
              p_resource_type: string
              p_user_ids: string[]
            }
            Returns: Json
          }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
      record_client_emails: {
        Args: { _client_id: string; _emails: string[] }
        Returns: undefined
      }
      reject_budget_qty_requote: {
        Args: { p_id: string; p_notes?: string }
        Returns: Json
      }
      reorder_campaign_favorites: {
        Args: { _campaign_ids: string[] }
        Returns: undefined
      }
      revert_store_import: { Args: { _batch_id: string }; Returns: Json }
      set_campaign_favorite: {
        Args: { _campaign_id: string; _favorite: boolean }
        Returns: string
      }
      shift_display_orders: {
        Args: { p_after_order: number; p_campaign_id: string; p_slots: number }
        Returns: undefined
      }
      store_token_exists: { Args: { _token_id: string }; Returns: boolean }
      store_token_exists_for: {
        Args: { _campaign_id: string; _store_id: string }
        Returns: boolean
      }
      submit_adjustment_requote: {
        Args: {
          p_extras_jsonb: Json
          p_notes?: string
          p_prices_jsonb: Json
          p_token: string
        }
        Returns: Json
      }
      submit_budget_qty_requote: {
        Args: { p_notes?: string; p_prices: Json; p_token: string }
        Returns: Json
      }
      submit_client_store_form: {
        Args: { p_answers: Json; p_store_id: string; p_token: string }
        Returns: Json
      }
      supplier_portal_delete_suggestion: {
        Args: { _piece_id: string; _token: string }
        Returns: Json
      }
      supplier_portal_save_extra_costs: {
        Args: {
          _field: string
          _is_negotiation: boolean
          _token: string
          _value: number
        }
        Returns: Json
      }
      supplier_portal_save_price: {
        Args: {
          _is_negotiation: boolean
          _piece_id: string
          _token: string
          _value: number
        }
        Returns: Json
      }
      supplier_portal_save_suggestion: {
        Args: {
          _orcado_por?: string
          _piece_id: string
          _suggested_spec: string
          _token: string
        }
        Returns: Json
      }
      supplier_portal_set_status: {
        Args: { _decline_reason?: string; _status: string; _token: string }
        Returns: Json
      }
      supplier_portal_snapshot: {
        Args: { _reason: string; _token: string }
        Returns: Json
      }
      supplier_portal_submit: {
        Args: { _is_negotiation: boolean; _token: string }
        Returns: Json
      }
      sync_kit_category_from_pieces: {
        Args: { p_kit_id: string }
        Returns: undefined
      }
      to_title_case: { Args: { input: string }; Returns: string }
      unlock_budget_phase: {
        Args: { p_campaign_id: string; p_target_phase: string }
        Returns: Json
      }
      update_supplier_invitation_status: {
        Args: { p_status: string; p_supplier_id?: string; p_token: string }
        Returns: Json
      }
      upsert_agency_supplier_from_invitation: {
        Args: {
          p_complete?: boolean
          p_payload?: Json
          p_supplier_id?: string
          p_token: string
        }
        Returns: Json
      }
    }
    Enums: {
      app_role: "admin" | "viewer" | "master"
      approval_status: "pending" | "approved" | "rejected"
      briefing_media_kind: "image" | "video" | "file" | "embed"
      briefing_section_key:
        | "objective"
        | "audience"
        | "refs"
        | "video_brief"
        | "video_notes"
        | "attachments"
      briefing_status: "draft" | "in_review" | "approved"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "viewer", "master"],
      approval_status: ["pending", "approved", "rejected"],
      briefing_media_kind: ["image", "video", "file", "embed"],
      briefing_section_key: [
        "objective",
        "audience",
        "refs",
        "video_brief",
        "video_notes",
        "attachments",
      ],
      briefing_status: ["draft", "in_review", "approved"],
    },
  },
} as const
