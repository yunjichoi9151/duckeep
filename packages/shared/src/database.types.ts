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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      ai_poster_reads: {
        Row: {
          created_at: string
          id: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          user_id: string
        }
        Update: {
          created_at?: string
          id?: never
          user_id?: string
        }
        Relationships: []
      }
      ai_status: {
        Row: {
          credit_at: string | null
          credit_usd: number | null
          failed_at: string | null
          id: boolean
          paused_until: string | null
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          credit_at?: string | null
          credit_usd?: number | null
          failed_at?: string | null
          id?: boolean
          paused_until?: string | null
          reason?: string | null
        }
        Update: {
          credit_at?: string | null
          credit_usd?: number | null
          failed_at?: string | null
          id?: boolean
          paused_until?: string | null
          reason?: string | null
        }
        Relationships: []
      }
      ai_usage: {
        Row: {
          cost_usd: number
          created_at: string
          id: number
          input_tokens: number
          kind: string
          output_tokens: number
        }
        ComputedFields: never
        Insert: {
          cost_usd?: number
          created_at?: string
          id?: never
          input_tokens?: number
          kind: string
          output_tokens?: number
        }
        Update: {
          cost_usd?: number
          created_at?: string
          id?: never
          input_tokens?: number
          kind?: string
          output_tokens?: number
        }
        Relationships: []
      }
      app_login_codes: {
        Row: {
          challenge: string
          code_hash: string
          created_at: string
          expires_at: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          challenge: string
          code_hash: string
          created_at?: string
          expires_at?: string
          token_hash: string
        }
        Update: {
          challenge?: string
          code_hash?: string
          created_at?: string
          expires_at?: string
          token_hash?: string
        }
        Relationships: []
      }
      brag_tags: {
        Row: {
          brag_id: number
          tag_id: number
        }
        ComputedFields: never
        Insert: {
          brag_id: number
          tag_id: number
        }
        Update: {
          brag_id?: number
          tag_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "brag_tags_brag_id_fkey"
            columns: ["brag_id"]
            isOneToOne: false
            referencedRelation: "brags"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "brag_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
        ]
      }
      brags: {
        Row: {
          author_id: string
          body: string
          category: string | null
          created_at: string
          id: number
          items: Json
          kind: string
          link_url: string | null
          moderated_at: string | null
          name_ja: string | null
          name_ko: string | null
          photo_paths: string[]
          price: number | null
          status: Database["public"]["Enums"]["post_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string
          body?: string
          category?: string | null
          created_at?: string
          id?: never
          items?: Json
          kind?: string
          link_url?: string | null
          moderated_at?: string | null
          name_ja?: string | null
          name_ko?: string | null
          photo_paths: string[]
          price?: number | null
          status?: Database["public"]["Enums"]["post_status"]
          updated_at?: string
        }
        Update: {
          author_id?: string
          body?: string
          category?: string | null
          created_at?: string
          id?: never
          items?: Json
          kind?: string
          link_url?: string | null
          moderated_at?: string | null
          name_ja?: string | null
          name_ko?: string | null
          photo_paths?: string[]
          price?: number | null
          status?: Database["public"]["Enums"]["post_status"]
          updated_at?: string
        }
        Relationships: []
      }
      client_errors: {
        Row: {
          count: number
          day: string
          device: string | null
          fingerprint: string
          first_at: string
          id: number
          last_at: string
          message: string
          page: string | null
          stack: string | null
        }
        Insert: {
          count?: number
          day?: string
          device?: string | null
          fingerprint: string
          first_at?: string
          id?: never
          last_at?: string
          message: string
          page?: string | null
          stack?: string | null
        }
        Update: {
          count?: number
          day?: string
          device?: string | null
          fingerprint?: string
          first_at?: string
          id?: never
          last_at?: string
          message?: string
          page?: string | null
          stack?: string | null
        }
        Relationships: []
      }
      events: {
        Row: {
          brag_id: number | null
          created_at: string
          id: number
          item_id: number | null
          kind: Database["public"]["Enums"]["event_kind"]
          market: string | null
          page: string | null
          place_id: number | null
          post_id: number | null
          query: string | null
          result_count: number | null
          schedule_id: number | null
          source: Database["public"]["Enums"]["event_source"]
          tag_id: number | null
        }
        ComputedFields: never
        Insert: {
          brag_id?: number | null
          created_at?: string
          id?: never
          item_id?: number | null
          kind: Database["public"]["Enums"]["event_kind"]
          market?: string | null
          page?: string | null
          place_id?: number | null
          post_id?: number | null
          query?: string | null
          result_count?: number | null
          schedule_id?: number | null
          source?: Database["public"]["Enums"]["event_source"]
          tag_id?: number | null
        }
        Update: {
          brag_id?: number | null
          created_at?: string
          id?: never
          item_id?: number | null
          kind?: Database["public"]["Enums"]["event_kind"]
          market?: string | null
          page?: string | null
          place_id?: number | null
          post_id?: number | null
          query?: string | null
          result_count?: number | null
          schedule_id?: number | null
          source?: Database["public"]["Enums"]["event_source"]
          tag_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "events_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: false
            referencedRelation: "schedules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      inquiries: {
        Row: {
          created_at: string
          device: string | null
          image_paths: string[]
          id: number
          kind: string
          message: string
          page_path: string | null
          reply_to: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device?: string | null
          image_paths?: string[]
          id?: never
          kind?: string
          message: string
          page_path?: string | null
          reply_to?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          device?: string | null
          image_paths?: string[]
          id?: never
          kind?: string
          message?: string
          page_path?: string | null
          reply_to?: string | null
          status?: string
        }
        Relationships: []
      }
      items: {
        Row: {
          body: string
          copy_texts: string[]
          created_at: string
          currency: string
          disclosure: Database["public"]["Enums"]["disclosure"]
          id: number
          image_path: string | null
          kind: Database["public"]["Enums"]["item_kind"]
          link_checked_at: string | null
          link_status: string | null
          note: string
          place_id: number | null
          post_id: number
          price: number | null
          price_checked_on: string | null
          seller: string | null
          sort_order: number
          status: Database["public"]["Enums"]["item_status"]
          title: string
          updated_at: string
          url: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string
          copy_texts?: string[]
          created_at?: string
          currency?: string
          disclosure?: Database["public"]["Enums"]["disclosure"]
          id?: never
          image_path?: string | null
          kind: Database["public"]["Enums"]["item_kind"]
          link_checked_at?: string | null
          link_status?: string | null
          note?: string
          place_id?: number | null
          post_id: number
          price?: number | null
          price_checked_on?: string | null
          seller?: string | null
          sort_order?: number
          status?: Database["public"]["Enums"]["item_status"]
          title: string
          updated_at?: string
          url?: string | null
        }
        Update: {
          body?: string
          copy_texts?: string[]
          created_at?: string
          currency?: string
          disclosure?: Database["public"]["Enums"]["disclosure"]
          id?: never
          image_path?: string | null
          kind?: Database["public"]["Enums"]["item_kind"]
          link_checked_at?: string | null
          link_status?: string | null
          note?: string
          place_id?: number | null
          post_id?: number
          price?: number | null
          price_checked_on?: string | null
          seller?: string | null
          sort_order?: number
          status?: Database["public"]["Enums"]["item_status"]
          title?: string
          updated_at?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "items_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "items_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      likes: {
        Row: {
          created_at: string
          target_id: number
          target_kind: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          target_id: number
          target_kind: string
          user_id?: string
        }
        Update: {
          created_at?: string
          target_id?: number
          target_kind?: string
          user_id?: string
        }
        Relationships: []
      }
      map_lists: {
        Row: {
          created_at: string
          google_url: string | null
          id: number
          name: string
          naver_url: string | null
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          google_url?: string | null
          id?: never
          name: string
          naver_url?: string | null
          sort_order?: number
        }
        Update: {
          created_at?: string
          google_url?: string | null
          id?: never
          name?: string
          naver_url?: string | null
          sort_order?: number
        }
        Relationships: []
      }
      member_saves: {
        Row: {
          created_at: string
          kind: string
          payload: NonNullable<Json>
          ref: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          kind: string
          payload?: NonNullable<Json>
          ref: string
          user_id?: string
        }
        Update: {
          created_at?: string
          kind?: string
          payload?: NonNullable<Json>
          ref?: string
          user_id?: string
        }
        Relationships: []
      }
      notification_settings: {
        Row: {
          briefing: boolean
          fresh: boolean
          soon: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          briefing?: boolean
          fresh?: boolean
          soon?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          briefing?: boolean
          fresh?: boolean
          soon?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          id: number
          kind: string
          lines: Json
          read_at: string | null
          title: string
          url: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: never
          kind?: string
          lines?: Json
          read_at?: string | null
          title: string
          url?: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: never
          kind?: string
          lines?: Json
          read_at?: string | null
          title?: string
          url?: string
          user_id?: string
        }
        Relationships: []
      }
      places: {
        Row: {
          address: string
          country: string
          created_at: string
          created_by: string | null
          ends_on: string | null
          google_url: string | null
          id: number
          is_permanent: boolean
          kind: Database["public"]["Enums"]["place_kind"]
          lat: number | null
          lng: number | null
          map_list_id: number | null
          name: string
          naver_url: string | null
          saved_to_list: boolean
          starts_on: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          country?: string
          created_at?: string
          created_by?: string | null
          ends_on?: string | null
          google_url?: string | null
          id?: never
          is_permanent?: boolean
          kind?: Database["public"]["Enums"]["place_kind"]
          lat?: number | null
          lng?: number | null
          map_list_id?: number | null
          name: string
          naver_url?: string | null
          saved_to_list?: boolean
          starts_on?: string | null
          updated_at?: string
        }
        Update: {
          address?: string
          country?: string
          created_at?: string
          created_by?: string | null
          ends_on?: string | null
          google_url?: string | null
          id?: never
          is_permanent?: boolean
          kind?: Database["public"]["Enums"]["place_kind"]
          lat?: number | null
          lng?: number | null
          map_list_id?: number | null
          name?: string
          naver_url?: string | null
          saved_to_list?: boolean
          starts_on?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "places_map_list_id_fkey"
            columns: ["map_list_id"]
            isOneToOne: false
            referencedRelation: "map_lists"
            referencedColumns: ["id"]
          },
        ]
      }
      post_tags: {
        Row: {
          post_id: number
          tag_id: number
        }
        ComputedFields: never
        Insert: {
          post_id: number
          tag_id: number
        }
        Update: {
          post_id?: number
          tag_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "post_tags_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          card_paths: string[]
          cover_path: string | null
          cover_thumb_path: string | null
          created_at: string
          id: number
          number: number | null
          published_at: string | null
          series_id: number
          slug: string | null
          source_url: string | null
          status: Database["public"]["Enums"]["post_status"]
          summary: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          card_paths?: string[]
          cover_path?: string | null
          cover_thumb_path?: string | null
          created_at?: string
          id?: never
          number?: number | null
          published_at?: string | null
          series_id: number
          slug?: string | null
          source_url?: string | null
          status?: Database["public"]["Enums"]["post_status"]
          summary?: string
          title: string
          updated_at?: string
        }
        Update: {
          card_paths?: string[]
          cover_path?: string | null
          cover_thumb_path?: string | null
          created_at?: string
          id?: never
          number?: number | null
          published_at?: string | null
          series_id?: number
          slug?: string | null
          source_url?: string | null
          status?: Database["public"]["Enums"]["post_status"]
          summary?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "posts_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "series"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          is_operator: boolean
          avatar_path: string | null
          age_confirmed_at: string
          banned_at: string | null
          created_at: string
          id: string
          nickname: string
          terms_agreed_at: string
          threads_handle: string | null
          threads_verified_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          is_operator?: boolean
          avatar_path?: string | null
          age_confirmed_at?: string
          banned_at?: string | null
          created_at?: string
          id: string
          nickname: string
          terms_agreed_at?: string
          threads_handle?: string | null
          threads_verified_at?: string | null
          updated_at?: string
        }
        Update: {
          is_operator?: boolean
          avatar_path?: string | null
          age_confirmed_at?: string
          banned_at?: string | null
          created_at?: string
          id?: string
          nickname?: string
          terms_agreed_at?: string
          threads_handle?: string | null
          threads_verified_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      push_log: {
        Row: {
          key: string
          sent_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          key: string
          sent_at?: string
          user_id: string
        }
        Update: {
          key?: string
          sent_at?: string
          user_id?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          device: string
          endpoint: string
          id: number
          last_sent_at: string | null
          p256dh: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          device?: string
          endpoint: string
          id?: number
          last_sent_at?: string | null
          p256dh: string
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          device?: string
          endpoint?: string
          id?: number
          last_sent_at?: string | null
          p256dh?: string
          user_id?: string
        }
        Relationships: []
      }
      reports: {
        Row: {
          created_at: string
          detail: string
          id: number
          reason: string
          reporter_id: string
          resolved_at: string | null
          target_id: number
          target_kind: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detail?: string
          id?: never
          reason: string
          reporter_id?: string
          resolved_at?: string | null
          target_id: number
          target_kind: string
        }
        Update: {
          created_at?: string
          detail?: string
          id?: never
          reason?: string
          reporter_id?: string
          resolved_at?: string | null
          target_id?: number
          target_kind?: string
        }
        Relationships: []
      }
      schedule_notes: {
        Row: {
          author_id: string
          body: string
          created_at: string
          id: number
          kind: string
          moderated_at: string | null
          photo_paths: string[]
          schedule_id: number
          state: string | null
        }
        ComputedFields: never
        Insert: {
          author_id?: string
          body?: string
          created_at?: string
          id?: never
          kind: string
          moderated_at?: string | null
          photo_paths?: string[]
          schedule_id: number
          state?: string | null
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          id?: never
          kind?: string
          moderated_at?: string | null
          photo_paths?: string[]
          schedule_id?: number
          state?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "schedule_notes_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: false
            referencedRelation: "schedules"
            referencedColumns: ["id"]
          },
        ]
      }
      schedule_tags: {
        Row: {
          schedule_id: number
          tag_id: number
        }
        ComputedFields: never
        Insert: {
          schedule_id: number
          tag_id: number
        }
        Update: {
          schedule_id?: number
          tag_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "schedule_tags_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: false
            referencedRelation: "schedules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
        ]
      }
      reporter_credits: {
        Row: { created_at: string; handle: string }
        Insert: { created_at?: string; handle: string }
        Update: { created_at?: string; handle?: string }
        Relationships: []
      }
      schedule_date_set: {
        Row: { schedule_id: number; set_at: string }
        Insert: { schedule_id: number; set_at?: string }
        Update: { schedule_id?: number; set_at?: string }
        Relationships: []
      }
      schedule_revisions: {
        Row: {
          before: Json
          created_at: string
          editor_id: string | null
          id: number
          reviewed_at: string | null
          schedule_id: number
        }
        Insert: {
          before: Json
          created_at?: string
          editor_id?: string | null
          id?: never
          reviewed_at?: string | null
          schedule_id: number
        }
        Update: {
          before?: Json
          created_at?: string
          editor_id?: string | null
          id?: never
          reviewed_at?: string | null
          schedule_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "schedule_revisions_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: false
            referencedRelation: "schedules"
            referencedColumns: ["id"]
          },
        ]
      }
      schedule_reporters: {
        Row: { created_at: string; handle: string; schedule_id: number }
        Insert: { created_at?: string; handle: string; schedule_id: number }
        Update: { created_at?: string; handle?: string; schedule_id?: number }
        Relationships: []
      }
      schedules: {
        Row: {
          author_id: string | null
          buy_url: string | null
          created_at: string
          ends_on: string | null
          image_paths: string[]
          id: number
          image_credit: string | null
          kind: Database["public"]["Enums"]["schedule_kind"]
          moderated_at: string | null
          month_only: boolean
          note: string
          perk_note: string
          perks: Json
          place_id: number | null
          place_text: string | null
          place_url: string | null
          post_id: number | null
          published_at: string | null
          source_url: string | null
          starts_at: string | null
          starts_on: string
          status: Database["public"]["Enums"]["post_status"]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          buy_url?: string | null
          created_at?: string
          ends_on?: string | null
          image_paths?: string[]
          id?: never
          image_credit?: string | null
          kind: Database["public"]["Enums"]["schedule_kind"]
          moderated_at?: string | null
          month_only?: boolean
          note?: string
          perk_note?: string
          perks?: Json
          place_id?: number | null
          place_text?: string | null
          place_url?: string | null
          post_id?: number | null
          published_at?: string | null
          source_url?: string | null
          starts_at?: string | null
          starts_on: string
          status?: Database["public"]["Enums"]["post_status"]
          title: string
          updated_at?: string
        }
        Update: {
          author_id?: string | null
          buy_url?: string | null
          created_at?: string
          ends_on?: string | null
          image_paths?: string[]
          id?: never
          image_credit?: string | null
          kind?: Database["public"]["Enums"]["schedule_kind"]
          moderated_at?: string | null
          month_only?: boolean
          note?: string
          perk_note?: string
          perks?: Json
          place_id?: number | null
          place_text?: string | null
          place_url?: string | null
          post_id?: number | null
          published_at?: string | null
          source_url?: string | null
          starts_at?: string | null
          starts_on?: string
          status?: Database["public"]["Enums"]["post_status"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "schedules_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedules_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      series: {
        Row: {
          created_at: string
          id: number
          is_active: boolean
          name: string
          number_format: string | null
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          is_active?: boolean
          name: string
          number_format?: string | null
          slug: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: never
          is_active?: boolean
          name?: string
          number_format?: string | null
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      site_profile: {
        Row: {
          affiliate_notice: string
          avatar_path: string | null
          bio: string
          id: number
          links: NonNullable<Json>
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          affiliate_notice?: string
          avatar_path?: string | null
          bio?: string
          id?: number
          links?: NonNullable<Json>
          name?: string
          updated_at?: string
        }
        Update: {
          affiliate_notice?: string
          avatar_path?: string | null
          bio?: string
          id?: number
          links?: NonNullable<Json>
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      tags: {
        Row: {
          aliases: string[]
          created_at: string
          created_by: string | null
          id: number
          kind: Database["public"]["Enums"]["tag_kind"]
          name: string
          work_id: number | null
        }
        ComputedFields: never
        Insert: {
          aliases?: string[]
          created_at?: string
          created_by?: string | null
          id?: never
          kind?: Database["public"]["Enums"]["tag_kind"]
          name: string
          work_id?: number | null
        }
        Update: {
          aliases?: string[]
          created_at?: string
          created_by?: string | null
          id?: never
          kind?: Database["public"]["Enums"]["tag_kind"]
          name?: string
          work_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "tags_work_id_fkey"
            columns: ["work_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
        ]
      }
      threads_claims: {
        Row: {
          code: string
          created_at: string
          handle: string
          rejected_at: string | null
          requested_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          handle: string
          rejected_at?: string | null
          requested_at?: string | null
          user_id?: string
        }
        Update: {
          code?: string
          created_at?: string
          handle?: string
          rejected_at?: string | null
          requested_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      work_requests: {
        Row: {
          created_at: string
          id: number
          name: string
          resolved_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          name: string
          resolved_at?: string | null
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: never
          name?: string
          resolved_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_event_stats: { Args: { since: string }; Returns: Json }
      ai_spent_since: { Args: { since: string }; Returns: number }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      log_client_error: {
        Args: { p_device: string; p_fingerprint: string; p_message: string; p_page: string; p_stack: string }
        Returns: undefined
      }
      is_live_post: {
        Args: { p_published_at: string; p_status: Database["public"]["Enums"]["post_status"] }
        Returns: boolean
      }
      like_counts: {
        Args: { p_ids: number[]; p_kind: string }
        Returns: {
          likes: number
          target_id: number
        }[]
      }
      member_feathers: { Args: { p_user: string }; Returns: number }
      schedule_reporter_member: { Args: { p_schedule: number }; Returns: string }
      schedule_reporter_public: { Args: { p_schedule: number }; Returns: string }
      member_feather_counts: { Args: { p_users: string[] }; Returns: { feathers: number; operator: boolean; user_id: string }[] }
      next_publish_at: { Args: Record<PropertyKey, never>; Returns: string }
      search_posts: {
        Args: { q: string }
        Returns: {
          card_paths: string[]
          cover_path: string | null
          cover_thumb_path: string | null
          created_at: string
          id: number
          number: number | null
          published_at: string | null
          series_id: number
          slug: string | null
          source_url: string | null
          status: Database["public"]["Enums"]["post_status"]
          summary: string
          title: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "posts"
          isOneToOne: false
          isSetofReturn: true
        }
      }
    }
    Enums: {
      disclosure: "none" | "affiliate" | "sponsored"
      event_kind: "view" | "click" | "search" | "visit" | "route" | "save" | "favorite" | "calendar" | "market"
      event_source: "threads" | "instagram" | "direct" | "other" | "app"
      item_kind: "product" | "place" | "link" | "info"
      item_status: "active" | "sold_out" | "ended"
      place_kind: "popup" | "cafe" | "shop" | "exhibition" | "other"
      post_status: "draft" | "published" | "hidden"
      schedule_kind: "birthday_cafe" | "event" | "popup" | "collab_cafe" | "exhibition" | "release" | "preorder" | "concert" | "other" | "anime_movie" | "anime_tv"
      tag_kind: "character" | "work" | "brand" | "other"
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
      disclosure: ["none", "affiliate", "sponsored"],
      event_kind: ["view", "click", "search", "visit", "route", "save", "favorite", "calendar", "market"],
      event_source: ["threads", "instagram", "direct", "other", "app"],
      item_kind: ["product", "place", "link", "info"],
      item_status: ["active", "sold_out", "ended"],
      place_kind: ["popup", "cafe", "shop", "exhibition", "other"],
      post_status: ["draft", "published", "hidden"],
      schedule_kind: ["birthday_cafe", "event", "popup", "collab_cafe", "exhibition", "release", "preorder", "concert", "other", "anime_movie", "anime_tv"],
      tag_kind: ["character", "work", "brand", "other"],
    },
  },
} as const
