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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      beta_feedback: {
        Row: { id: number; created_at: string; user_id: string | null; kind: string; rating: number | null; message: string | null; path: string | null; context: Json; user_agent: string | null }
        Insert: { id?: number; created_at?: string; user_id?: string | null; kind?: string; rating?: number | null; message?: string | null; path?: string | null; context?: Json; user_agent?: string | null }
        Update: { id?: number; created_at?: string; user_id?: string | null; kind?: string; rating?: number | null; message?: string | null; path?: string | null; context?: Json; user_agent?: string | null }
        Relationships: []
      }
      anchors: {
        Row: {
          address: string
          key: string
          label: string
          lat: number
          lon: number
        }
        Insert: {
          address: string
          key: string
          label: string
          lat: number
          lon: number
        }
        Update: {
          address?: string
          key?: string
          label?: string
          lat?: number
          lon?: number
        }
        Relationships: []
      }
      categories: {
        Row: {
          color: string
          key: string
          label: string
          sort_order: number
        }
        Insert: {
          color: string
          key: string
          label: string
          sort_order?: number
        }
        Update: {
          color?: string
          key?: string
          label?: string
          sort_order?: number
        }
        Relationships: []
      }
      day_trips: {
        Row: {
          addr: string | null
          consensus: string | null
          drive: string | null
          emoji: string | null
          id: number
          name: string
          note: string | null
          rating: string | null
          reviews: string | null
          verdict: string | null
        }
        Insert: {
          addr?: string | null
          consensus?: string | null
          drive?: string | null
          emoji?: string | null
          id: number
          name: string
          note?: string | null
          rating?: string | null
          reviews?: string | null
          verdict?: string | null
        }
        Update: {
          addr?: string | null
          consensus?: string | null
          drive?: string | null
          emoji?: string | null
          id?: number
          name?: string
          note?: string | null
          rating?: string | null
          reviews?: string | null
          verdict?: string | null
        }
        Relationships: []
      }
      event_ingest_runs: {
        Row: {
          created_at: string
          details: Json
          id: string
          items_added: number
          items_found: number
          items_skipped: number
          items_updated: number
          status: string
          trigger: string
        }
        Insert: {
          created_at?: string
          details?: Json
          id?: string
          items_added?: number
          items_found?: number
          items_skipped?: number
          items_updated?: number
          status?: string
          trigger?: string
        }
        Update: {
          created_at?: string
          details?: Json
          id?: string
          items_added?: number
          items_found?: number
          items_skipped?: number
          items_updated?: number
          status?: string
          trigger?: string
        }
        Relationships: []
      }
      event_rsvps: {
        Row: {
          created_at: string
          event_id: string
          interested: boolean
          note: string | null
          rsvped: boolean
          ticket: boolean
          updated_at: string
          went: boolean
        }
        Insert: {
          created_at?: string
          event_id: string
          interested?: boolean
          note?: string | null
          rsvped?: boolean
          ticket?: boolean
          updated_at?: string
          went?: boolean
        }
        Update: {
          created_at?: string
          event_id?: string
          interested?: boolean
          note?: string | null
          rsvped?: boolean
          ticket?: boolean
          updated_at?: string
          went?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "event_rsvps_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: true
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_sources: {
        Row: {
          created_at: string
          enabled: boolean
          handle: string
          id: string
          kind: string
          label: string
          last_run_at: string | null
        }
        Insert: {
          created_at?: string
          enabled?: boolean
          handle: string
          id?: string
          kind: string
          label: string
          last_run_at?: string | null
        }
        Update: {
          created_at?: string
          enabled?: boolean
          handle?: string
          id?: string
          kind?: string
          label?: string
          last_run_at?: string | null
        }
        Relationships: []
      }
      events: {
        Row: {
          address: string | null
          category: string
          confidence: string | null
          cost: string | null
          curated: boolean
          date_type: string
          dedupe_key: string | null
          end_date: string | null
          f1_friendly: string | null
          first_seen_at: string
          geocoded_at: string | null
          id: string
          last_seen_at: string
          lat: number | null
          lon: number | null
          name: string
          neighborhood: string | null
          notes: string | null
          price: string | null
          relevance: string | null
          source: string | null
          source_kind: string
          source_post_url: string | null
          source_ref: string | null
          start_date: string | null
          start_time: string | null
          status: string
          type: string
          url: string | null
          venue: string | null
        }
        Insert: {
          address?: string | null
          category: string
          confidence?: string | null
          cost?: string | null
          curated?: boolean
          date_type: string
          dedupe_key?: string | null
          end_date?: string | null
          f1_friendly?: string | null
          first_seen_at?: string
          geocoded_at?: string | null
          id: string
          last_seen_at?: string
          lat?: number | null
          lon?: number | null
          name: string
          neighborhood?: string | null
          notes?: string | null
          price?: string | null
          relevance?: string | null
          source?: string | null
          source_kind?: string
          source_post_url?: string | null
          source_ref?: string | null
          start_date?: string | null
          start_time?: string | null
          status?: string
          type: string
          url?: string | null
          venue?: string | null
        }
        Update: {
          address?: string | null
          category?: string
          confidence?: string | null
          cost?: string | null
          curated?: boolean
          date_type?: string
          dedupe_key?: string | null
          end_date?: string | null
          f1_friendly?: string | null
          first_seen_at?: string
          geocoded_at?: string | null
          id?: string
          last_seen_at?: string
          lat?: number | null
          lon?: number | null
          name?: string
          neighborhood?: string | null
          notes?: string | null
          price?: string | null
          relevance?: string | null
          source?: string | null
          source_kind?: string
          source_post_url?: string | null
          source_ref?: string | null
          start_date?: string | null
          start_time?: string | null
          status?: string
          type?: string
          url?: string | null
          venue?: string | null
        }
        Relationships: []
      }
      exclusions: {
        Row: {
          id: number
          reason: string
        }
        Insert: {
          id: number
          reason: string
        }
        Update: {
          id?: number
          reason?: string
        }
        Relationships: []
      }
      hidden_bars: {
        Row: {
          addr: string | null
          consensus: string | null
          id: number
          name: string
          note: string | null
          rating: string | null
          reviews: string | null
          verdict: string | null
        }
        Insert: {
          addr?: string | null
          consensus?: string | null
          id: number
          name: string
          note?: string | null
          rating?: string | null
          reviews?: string | null
          verdict?: string | null
        }
        Update: {
          addr?: string | null
          consensus?: string | null
          id?: number
          name?: string
          note?: string | null
          rating?: string | null
          reviews?: string | null
          verdict?: string | null
        }
        Relationships: []
      }
      itinerary_stops: {
        Row: {
          created_at: string
          id: string
          place_id: number
          plan_day: string
          position: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          place_id: number
          plan_day?: string
          position?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          place_id?: number
          plan_day?: string
          position?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "itinerary_stops_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
        ]
      }
      journal_backups: {
        Row: {
          created_at: string
          id: string
          media_count: number
          note_count: number
          reason: string
          snapshot: Json
          visit_count: number
        }
        Insert: {
          created_at?: string
          id?: string
          media_count?: number
          note_count?: number
          reason?: string
          snapshot?: Json
          visit_count?: number
        }
        Update: {
          created_at?: string
          id?: string
          media_count?: number
          note_count?: number
          reason?: string
          snapshot?: Json
          visit_count?: number
        }
        Relationships: []
      }
      place_media: {
        Row: {
          caption: string | null
          created_at: string
          id: string
          kind: string
          path: string | null
          place_id: number
          url: string
        }
        Insert: {
          caption?: string | null
          created_at?: string
          id?: string
          kind?: string
          path?: string | null
          place_id: number
          url: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          id?: string
          kind?: string
          path?: string | null
          place_id?: number
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "place_media_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
        ]
      }
      place_notes: {
        Row: {
          author: string | null
          body: string
          created_at: string
          id: string
          place_id: number
          updated_at: string
        }
        Insert: {
          author?: string | null
          body: string
          created_at?: string
          id?: string
          place_id: number
          updated_at?: string
        }
        Update: {
          author?: string | null
          body?: string
          created_at?: string
          id?: string
          place_id?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "place_notes_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
        ]
      }
      place_visits: {
        Row: {
          created_at: string
          place_id: number
          updated_at: string
          visited: boolean
          visited_on: string | null
        }
        Insert: {
          created_at?: string
          place_id: number
          updated_at?: string
          visited?: boolean
          visited_on?: string | null
        }
        Update: {
          created_at?: string
          place_id?: number
          updated_at?: string
          visited?: boolean
          visited_on?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "place_visits_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: true
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
        ]
      }
      places: {
        Row: {
          featured: boolean
          source_url: string | null
          source_creator: string | null
          official_url: string | null
          checked_on: string | null
          coordinate_source_url: string | null
          coordinate_precision: string | null

          addr: string
          cat: string
          consensus: string | null
          drive_dia: string | null
          drive_usf: string | null
          emoji: string
          id: number
          lat: number
          lon: number
          name: string
          note: string | null
          price: string | null
          rating: string | null
          reviews: string | null
          verdict: string
          verified_at: string | null
          when: string | null
        }
        Insert: {
          featured?: boolean
          source_url?: string | null
          source_creator?: string | null
          official_url?: string | null
          checked_on?: string | null
          coordinate_source_url?: string | null
          coordinate_precision?: string | null

          addr: string
          cat: string
          consensus?: string | null
          drive_dia?: string | null
          drive_usf?: string | null
          emoji: string
          id: number
          lat: number
          lon: number
          name: string
          note?: string | null
          price?: string | null
          rating?: string | null
          reviews?: string | null
          verdict: string
          verified_at?: string | null
          when?: string | null
        }
        Update: {
          featured?: boolean
          source_url?: string | null
          source_creator?: string | null
          official_url?: string | null
          checked_on?: string | null
          coordinate_source_url?: string | null
          coordinate_precision?: string | null

          addr?: string
          cat?: string
          consensus?: string | null
          drive_dia?: string | null
          drive_usf?: string | null
          emoji?: string
          id?: number
          lat?: number
          lon?: number
          name?: string
          note?: string | null
          price?: string | null
          rating?: string | null
          reviews?: string | null
          verdict?: string
          verified_at?: string | null
          when?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "places_cat_fkey"
            columns: ["cat"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["key"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string | null
          id: string
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_home_bases: {
        Row: {
          address: string
          created_at: string
          id: string
          is_active: boolean
          label: string
          lat: number
          lon: number
          updated_at: string
          user_id: string
        }
        Insert: {
          address: string
          created_at?: string
          id?: string
          is_active?: boolean
          label: string
          lat: number
          lon: number
          updated_at?: string
          user_id: string
        }
        Update: {
          address?: string
          created_at?: string
          id?: string
          is_active?: boolean
          label?: string
          lat?: number
          lon?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_maps: {
        Row: {
          created_at: string
          id: string
          share_id: string
          title: string
          updated_at: string
          user_id: string
          visibility: string
        }
        Insert: {
          created_at?: string
          id?: string
          share_id?: string
          title?: string
          updated_at?: string
          user_id: string
          visibility?: string
        }
        Update: {
          created_at?: string
          id?: string
          share_id?: string
          title?: string
          updated_at?: string
          user_id?: string
          visibility?: string
        }
        Relationships: []
      }
      user_place_media: {
        Row: {
          caption: string | null
          created_at: string
          id: string
          kind: string
          path: string
          place_id: string
          user_id: string
        }
        Insert: {
          caption?: string | null
          created_at?: string
          id?: string
          kind?: string
          path: string
          place_id: string
          user_id: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          id?: string
          kind?: string
          path?: string
          place_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_place_media_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "user_places"
            referencedColumns: ["id"]
          },
        ]
      }
      user_place_reels: {
        Row: {
          created_at: string
          id: string
          place_id: string
          provider: string
          title: string | null
          url: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          place_id: string
          provider?: string
          title?: string | null
          url: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          place_id?: string
          provider?: string
          title?: string | null
          url?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_place_reels_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "user_places"
            referencedColumns: ["id"]
          },
        ]
      }
      user_places: {
        Row: {
          address: string
          category: string
          created_at: string
          emoji: string
          id: string
          lat: number | null
          lon: number | null
          map_id: string
          name: string
          note: string | null
          position: number
          rating: number | null
          review: string | null
          source_place_id: number | null
          updated_at: string
          user_id: string
          verdict: string
          visited: boolean
          visited_on: string | null
        }
        Insert: {
          address?: string
          category?: string
          created_at?: string
          emoji?: string
          id?: string
          lat?: number | null
          lon?: number | null
          map_id: string
          name: string
          note?: string | null
          position?: number
          rating?: number | null
          review?: string | null
          source_place_id?: number | null
          updated_at?: string
          user_id: string
          verdict?: string
          visited?: boolean
          visited_on?: string | null
        }
        Update: {
          address?: string
          category?: string
          created_at?: string
          emoji?: string
          id?: string
          lat?: number | null
          lon?: number | null
          map_id?: string
          name?: string
          note?: string | null
          position?: number
          rating?: number | null
          review?: string | null
          source_place_id?: number | null
          updated_at?: string
          user_id?: string
          verdict?: string
          visited?: boolean
          visited_on?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_places_map_id_fkey"
            columns: ["map_id"]
            isOneToOne: false
            referencedRelation: "user_maps"
            referencedColumns: ["id"]
          },
        ]
      }
      verification_runs: {
        Row: {
          created_at: string
          details: Json
          id: string
          issues_fixed: number
          issues_found: number
          kind: string
          status: string
        }
        Insert: {
          created_at?: string
          details?: Json
          id?: string
          issues_fixed?: number
          issues_found?: number
          kind: string
          status?: string
        }
        Update: {
          created_at?: string
          details?: Json
          id?: string
          issues_fixed?: number
          issues_found?: number
          kind?: string
          status?: string
        }
        Relationships: []
      }
      vintage_markets: {
        Row: {
          addr: string | null
          consensus: string | null
          id: number
          name: string
          note: string | null
          rating: string | null
          reviews: string | null
          verdict: string | null
          when: string | null
        }
        Insert: {
          addr?: string | null
          consensus?: string | null
          id: number
          name: string
          note?: string | null
          rating?: string | null
          reviews?: string | null
          verdict?: string | null
          when?: string | null
        }
        Update: {
          addr?: string | null
          consensus?: string | null
          id?: number
          name?: string
          note?: string | null
          rating?: string | null
          reviews?: string | null
          verdict?: string | null
          when?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_legacy_content: { Args: never; Returns: Json }
      import_starter_pack: { Args: never; Returns: number }
      log_event: { Args: { p_name: string; p_props?: Json }; Returns: undefined }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
