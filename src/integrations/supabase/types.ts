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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      battles: {
        Row: {
          brawler_a: string
          brawler_b: string | null
          created_at: string
          event: string
          fighter_points_awarded: number
          gadget_a: number
          gadget_b: number
          id: string
          last_seen: string
          perk_a: number
          perk_b: number
          player_a: string
          player_b: string | null
          power_a: number
          power_b: number | null
          reward: number
          star_drops_awarded: number
          started_at: string | null
          status: string
          trophies_lost: number
          trophies_won: number
          winner: string | null
        }
        ComputedFields: never
        Insert: {
          brawler_a: string
          brawler_b?: string | null
          created_at?: string
          event?: string
          fighter_points_awarded?: number
          gadget_a?: number
          gadget_b?: number
          id?: string
          last_seen?: string
          perk_a?: number
          perk_b?: number
          player_a: string
          player_b?: string | null
          power_a: number
          power_b?: number | null
          reward?: number
          star_drops_awarded?: number
          started_at?: string | null
          status?: string
          trophies_lost?: number
          trophies_won?: number
          winner?: string | null
        }
        Update: {
          brawler_a?: string
          brawler_b?: string | null
          created_at?: string
          event?: string
          fighter_points_awarded?: number
          gadget_a?: number
          gadget_b?: number
          id?: string
          last_seen?: string
          perk_a?: number
          perk_b?: number
          player_a?: string
          player_b?: string | null
          power_a?: number
          power_b?: number | null
          reward?: number
          star_drops_awarded?: number
          started_at?: string | null
          status?: string
          trophies_lost?: number
          trophies_won?: number
          winner?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "battles_player_a_fkey"
            columns: ["player_a"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["player_code"]
          },
          {
            foreignKeyName: "battles_player_b_fkey"
            columns: ["player_b"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["player_code"]
          },
        ]
      }
      chat_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          room_code: string
          sender_id: string | null
          sender_name: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          room_code: string
          sender_id?: string | null
          sender_name: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          room_code?: string
          sender_id?: string | null
          sender_name?: string
        }
        Relationships: []
      }
      fighter_prices: {
        Row: {
          brawler_id: string
          price: number
        }
        ComputedFields: never
        Insert: {
          brawler_id: string
          price: number
        }
        Update: {
          brawler_id?: string
          price?: number
        }
        Relationships: []
      }
      library_games: {
        Row: {
          category: string
          created_at: string
          description: string
          id: string
          portrait: boolean
          rank: number
          title: string
          title_key: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          description?: string
          id: string
          portrait?: boolean
          rank: number
          title: string
          title_key: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          id?: string
          portrait?: boolean
          rank?: number
          title?: string
          title_key?: string
        }
        Relationships: []
      }
      personal_playlists: {
        Row: {
          code: string
          created_at: string
          invite_code: string | null
          name: string
          owner_id: string | null
        }
        ComputedFields: never
        Insert: {
          code?: string
          created_at?: string
          invite_code?: string | null
          name: string
          owner_id?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          invite_code?: string | null
          name?: string
          owner_id?: string | null
        }
        Relationships: []
      }
      player_abilities: {
        Row: {
          brawler_id: string
          kind: string
          player_code: string
          slot: number
        }
        ComputedFields: never
        Insert: {
          brawler_id: string
          kind: string
          player_code: string
          slot: number
        }
        Update: {
          brawler_id?: string
          kind?: string
          player_code?: string
          slot?: number
        }
        Relationships: [
          {
            foreignKeyName: "player_abilities_player_code_brawler_id_fkey"
            columns: ["player_code", "brawler_id"]
            isOneToOne: false
            referencedRelation: "player_brawlers"
            referencedColumns: ["player_code", "brawler_id"]
          },
        ]
      }
      player_brawlers: {
        Row: {
          brawler_id: string
          created_at: string
          player_code: string
          power: number
          trophies: number
        }
        ComputedFields: never
        Insert: {
          brawler_id: string
          created_at?: string
          player_code: string
          power?: number
          trophies?: number
        }
        Update: {
          brawler_id?: string
          created_at?: string
          player_code?: string
          power?: number
          trophies?: number
        }
        Relationships: [
          {
            foreignKeyName: "player_brawlers_player_code_fkey"
            columns: ["player_code"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["player_code"]
          },
        ]
      }
      players: {
        Row: {
          avatar: string | null
          avatar_photo: string | null
          coins: number
          created_at: string
          earn_day: string | null
          earned_today: number
          fighter_points: number
          free_star_drops: number
          last_battle_at: string | null
          last_daily: string | null
          last_earn_at: string | null
          last_points_daily: string | null
          nickname: string
          player_code: string
          total_earned: number
          trophies: number
          wins: number
        }
        ComputedFields: never
        Insert: {
          avatar?: string | null
          avatar_photo?: string | null
          coins?: number
          created_at?: string
          earn_day?: string | null
          earned_today?: number
          fighter_points?: number
          free_star_drops?: number
          last_battle_at?: string | null
          last_daily?: string | null
          last_earn_at?: string | null
          last_points_daily?: string | null
          nickname: string
          player_code: string
          total_earned?: number
          trophies?: number
          wins?: number
        }
        Update: {
          avatar?: string | null
          avatar_photo?: string | null
          coins?: number
          created_at?: string
          earn_day?: string | null
          earned_today?: number
          fighter_points?: number
          free_star_drops?: number
          last_battle_at?: string | null
          last_daily?: string | null
          last_earn_at?: string | null
          last_points_daily?: string | null
          nickname?: string
          player_code?: string
          total_earned?: number
          trophies?: number
          wins?: number
        }
        Relationships: []
      }
      playlist_editors: {
        Row: {
          created_at: string
          playlist_code: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          playlist_code: string
          user_id: string
        }
        Update: {
          created_at?: string
          playlist_code?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "playlist_editors_playlist_code_fkey"
            columns: ["playlist_code"]
            isOneToOne: false
            referencedRelation: "personal_playlists"
            referencedColumns: ["code"]
          },
        ]
      }
      playlist_videos: {
        Row: {
          created_at: string
          creator: string
          playlist_code: string
          title: string
          video_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          creator: string
          playlist_code: string
          title: string
          video_id: string
        }
        Update: {
          created_at?: string
          creator?: string
          playlist_code?: string
          title?: string
          video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "playlist_videos_playlist_code_fkey"
            columns: ["playlist_code"]
            isOneToOne: false
            referencedRelation: "personal_playlists"
            referencedColumns: ["code"]
          },
        ]
      }
      practice_matches: {
        Row: {
          id: string
          outcome: string | null
          player_code: string
          started_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          outcome?: string | null
          player_code: string
          started_at?: string
        }
        Update: {
          id?: string
          outcome?: string | null
          player_code?: string
          started_at?: string
        }
        Relationships: []
      }
      shorts_watch_history: {
        Row: {
          created_at: string
          creator: string
          feedback: string
          title: string
          video_id: string
          viewer_code: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          creator: string
          feedback: string
          title: string
          video_id: string
          viewer_code: string
        }
        Update: {
          created_at?: string
          creator?: string
          feedback?: string
          title?: string
          video_id?: string
          viewer_code?: string
        }
        Relationships: []
      }
      starter_preferences: {
        Row: {
          choices: NonNullable<Json>
          favorite_fighters: string[]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          choices?: NonNullable<Json>
          favorite_fighters?: string[]
          user_id: string
        }
        Update: {
          choices?: NonNullable<Json>
          favorite_fighters?: string[]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      battle_join: { Args: { p: string; p_brawler: string }; Returns: string }
      battle_join_event: {
        Args: { p: string; p_brawler: string; p_event: string }
        Returns: string
      }
      battle_join_loadout: {
        Args: {
          p: string
          p_brawler: string
          p_event: string
          p_gadget: number
          p_perk: number
        }
        Returns: string
      }
      battle_lose: {
        Args: { b: string; p: string; p_cap: number; p_reward: number }
        Returns: boolean
      }
      battle_settle: {
        Args: {
          b: string
          p: string
          p_cap: number
          p_gain: number
          p_loss: number
          p_reward: number
        }
        Returns: boolean
      }
      player_battle: {
        Args: {
          p: string
          p_cap: number
          p_cooldown: number
          p_reward: number
          p_won: boolean
        }
        Returns: number
      }
      player_buy_ability: {
        Args: { p: string; p_brawler: string; p_kind: string; p_slot: number }
        Returns: boolean
      }
      player_buy_fighter: {
        Args: { p: string; p_brawler: string }
        Returns: boolean
      }
      player_claim_points_daily: { Args: { p: string }; Returns: boolean }
      player_earn: {
        Args: {
          p: string
          p_amount: number
          p_cap: number
          p_min_seconds: number
        }
        Returns: number
      }
      player_enter: {
        Args: { p: string; p_daily: number; p_name: string; p_starter: string }
        Returns: boolean
      }
      player_free_star_drop: {
        Args: { p: string; p_bonus: number; p_brawler: string }
        Returns: Json
      }
      player_rival: {
        Args: { p: string }
        Returns: {
          brawler_id: string
          nickname: string
          power: number
        }[]
      }
      player_star_drop: {
        Args: {
          p: string
          p_bonus: number
          p_brawler: string
          p_cost: number
          p_max_power: number
          p_refund: number
        }
        Returns: Json
      }
      practice_begin: { Args: { p: string }; Returns: string }
      practice_finish: {
        Args: { match_id: string; p: string; result: string }
        Returns: boolean
      }
      remember_short: {
        Args: {
          p_creator: string
          p_feedback: string
          p_title: string
          p_video: string
          p_viewer: string
        }
        Returns: undefined
      }
      starter_record_choice: { Args: { p_choice: Json }; Returns: undefined }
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
