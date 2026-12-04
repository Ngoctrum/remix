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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      achievements: {
        Row: {
          coin_threshold: number
          created_at: string
          description: string | null
          icon: string
          id: string
          name: string
          streak_threshold: number
          task_threshold: number
        }
        ComputedFields: never
        Insert: {
          coin_threshold?: number
          created_at?: string
          description?: string | null
          icon?: string
          id?: string
          name: string
          streak_threshold?: number
          task_threshold?: number
        }
        Update: {
          coin_threshold?: number
          created_at?: string
          description?: string | null
          icon?: string
          id?: string
          name?: string
          streak_threshold?: number
          task_threshold?: number
        }
        Relationships: []
      }
      activation_ai_access_state: {
        Row: {
          blocked_at: string
          feature: string
          http_status: number
          reason: string
        }
        ComputedFields: never
        Insert: {
          blocked_at?: string
          feature: string
          http_status: number
          reason: string
        }
        Update: {
          blocked_at?: string
          feature?: string
          http_status?: number
          reason?: string
        }
        Relationships: []
      }
      admin_action_log: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: NonNullable<Json>
          id: string
          target: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          target?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          target?: string | null
        }
        Relationships: []
      }
      admin_settings: {
        Row: {
          created_at: string
          id: string
          key: string
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          key: string
          updated_at?: string
          value?: string
        }
        Update: {
          created_at?: string
          id?: string
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          created_at: string
          details: Json | null
          id: string
          ip_address: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          details?: Json | null
          id?: string
          ip_address?: string | null
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string
          details?: Json | null
          id?: string
          ip_address?: string | null
          user_id?: string
        }
        Relationships: []
      }
      automation_rules: {
        Row: {
          action_config: NonNullable<Json>
          action_type: string
          condition_type: string
          condition_value: number
          created_at: string
          id: string
          is_active: boolean
          name: string
        }
        ComputedFields: never
        Insert: {
          action_config?: NonNullable<Json>
          action_type?: string
          condition_type?: string
          condition_value?: number
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
        }
        Update: {
          action_config?: NonNullable<Json>
          action_type?: string
          condition_type?: string
          condition_value?: number
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
        }
        Relationships: []
      }
      bypass_links: {
        Row: {
          code: string
          created_at: string
          id: string
          task_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          task_id: string
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          task_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bypass_links_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      coin_history: {
        Row: {
          amount: number
          created_at: string
          id: string
          reward_id: string | null
          task_id: string | null
          type: Database["public"]["Enums"]["coin_type"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          reward_id?: string | null
          task_id?: string | null
          type: Database["public"]["Enums"]["coin_type"]
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          reward_id?: string | null
          task_id?: string | null
          type?: Database["public"]["Enums"]["coin_type"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coin_history_reward_id_fkey"
            columns: ["reward_id"]
            isOneToOne: false
            referencedRelation: "rewards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coin_history_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_checkins: {
        Row: {
          checked_in_at: string
          coin_earned: number
          created_at: string
          id: string
          streak: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          checked_in_at?: string
          coin_earned?: number
          created_at?: string
          id?: string
          streak?: number
          user_id: string
        }
        Update: {
          checked_in_at?: string
          coin_earned?: number
          created_at?: string
          id?: string
          streak?: number
          user_id?: string
        }
        Relationships: []
      }
      link_completions: {
        Row: {
          completed_at: string
          id: string
          ip_address: string | null
          link_task_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string
          id?: string
          ip_address?: string | null
          link_task_id: string
          user_id: string
        }
        Update: {
          completed_at?: string
          id?: string
          ip_address?: string | null
          link_task_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "link_completions_link_task_id_fkey"
            columns: ["link_task_id"]
            isOneToOne: false
            referencedRelation: "link_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      link_tasks: {
        Row: {
          coin_reward: number
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          original_url: string
          provider: string
          required_visits: number
          shortened_url: string | null
        }
        ComputedFields: never
        Insert: {
          coin_reward?: number
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          original_url: string
          provider?: string
          required_visits?: number
          shortened_url?: string | null
        }
        Update: {
          coin_reward?: number
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          original_url?: string
          provider?: string
          required_visits?: number
          shortened_url?: string | null
        }
        Relationships: []
      }
      login_history: {
        Row: {
          id: string
          ip_address: string | null
          login_at: string
          success: boolean
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          ip_address?: string | null
          login_at?: string
          success?: boolean
          user_agent?: string | null
          user_id: string
        }
        Update: {
          id?: string
          ip_address?: string | null
          login_at?: string
          success?: boolean
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          link: string | null
          message: string
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          link?: string | null
          message: string
          title: string
          type?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          link?: string | null
          message?: string
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      payment_reviews: {
        Row: {
          created_at: string
          details: NonNullable<Json>
          id: string
          reason: string
          resolution: string | null
          resolved_at: string | null
          resolved_by: string | null
          status: string
          topup_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          reason: string
          resolution?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          topup_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          reason?: string
          resolution?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          topup_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_reviews_topup_id_fkey"
            columns: ["topup_id"]
            isOneToOne: false
            referencedRelation: "topups"
            referencedColumns: ["id"]
          },
        ]
      }
      payos_transactions: {
        Row: {
          amount: number
          created_at: string
          id: string
          order_code: number
          payload: NonNullable<Json>
          reference: string | null
          topup_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          order_code: number
          payload?: NonNullable<Json>
          reference?: string | null
          topup_id?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          order_code?: number
          payload?: NonNullable<Json>
          reference?: string | null
          topup_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payos_transactions_topup_id_fkey"
            columns: ["topup_id"]
            isOneToOne: false
            referencedRelation: "topups"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          coins: number
          created_at: string
          email: string
          id: string
          status: string
          updated_at: string
          user_id: string
          username: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          coins?: number
          created_at?: string
          email: string
          id?: string
          status?: string
          updated_at?: string
          user_id: string
          username: string
        }
        Update: {
          avatar_url?: string | null
          coins?: number
          created_at?: string
          email?: string
          id?: string
          status?: string
          updated_at?: string
          user_id?: string
          username?: string
        }
        Relationships: []
      }
      rewards: {
        Row: {
          coin_cost: number
          created_at: string
          description: string | null
          id: string
          name: string
          provider: string
        }
        ComputedFields: never
        Insert: {
          coin_cost?: number
          created_at?: string
          description?: string | null
          id?: string
          name: string
          provider: string
        }
        Update: {
          coin_cost?: number
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          provider?: string
        }
        Relationships: []
      }
      sepay_transactions: {
        Row: {
          amount: number
          content: string | null
          created_at: string
          id: number
          payload: NonNullable<Json>
          topup_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          content?: string | null
          created_at?: string
          id: number
          payload: NonNullable<Json>
          topup_id?: string | null
        }
        Update: {
          amount?: number
          content?: string | null
          created_at?: string
          id?: number
          payload?: NonNullable<Json>
          topup_id?: string | null
        }
        Relationships: []
      }
      shop_api_settings: {
        Row: {
          key: string
          updated_at: string
          updated_by: string | null
          value: string
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          updated_by?: string | null
          value: string
        }
        Update: {
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: string
        }
        Relationships: []
      }
      shop_categories: {
        Row: {
          created_at: string
          description: string | null
          icon: string
          id: string
          is_active: boolean
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          icon?: string
          id?: string
          is_active?: boolean
          name: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          description?: string | null
          icon?: string
          id?: string
          is_active?: boolean
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      shop_coupons: {
        Row: {
          code: string
          created_at: string
          discount_coins: number
          discount_percent: number
          expires_at: string | null
          id: string
          is_active: boolean
          max_uses: number
          min_order_coins: number
          used_count: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          discount_coins?: number
          discount_percent?: number
          expires_at?: string | null
          id?: string
          is_active?: boolean
          max_uses?: number
          min_order_coins?: number
          used_count?: number
        }
        Update: {
          code?: string
          created_at?: string
          discount_coins?: number
          discount_percent?: number
          expires_at?: string | null
          id?: string
          is_active?: boolean
          max_uses?: number
          min_order_coins?: number
          used_count?: number
        }
        Relationships: []
      }
      shop_orders: {
        Row: {
          coins_paid: number
          coupon_id: string | null
          created_at: string
          discount_amount: number
          id: string
          money_paid: number
          payment_type: Database["public"]["Enums"]["shop_payment_type"]
          product_id: string
          refund_reason: string | null
          refunded_at: string | null
          status: Database["public"]["Enums"]["shop_order_status"]
          stock_item_id: string | null
          user_id: string
          warranty_expires_at: string | null
        }
        ComputedFields: never
        Insert: {
          coins_paid?: number
          coupon_id?: string | null
          created_at?: string
          discount_amount?: number
          id?: string
          money_paid?: number
          payment_type?: Database["public"]["Enums"]["shop_payment_type"]
          product_id: string
          refund_reason?: string | null
          refunded_at?: string | null
          status?: Database["public"]["Enums"]["shop_order_status"]
          stock_item_id?: string | null
          user_id: string
          warranty_expires_at?: string | null
        }
        Update: {
          coins_paid?: number
          coupon_id?: string | null
          created_at?: string
          discount_amount?: number
          id?: string
          money_paid?: number
          payment_type?: Database["public"]["Enums"]["shop_payment_type"]
          product_id?: string
          refund_reason?: string | null
          refunded_at?: string | null
          status?: Database["public"]["Enums"]["shop_order_status"]
          stock_item_id?: string | null
          user_id?: string
          warranty_expires_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "shop_orders_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "shop_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shop_orders_stock_item_id_fkey"
            columns: ["stock_item_id"]
            isOneToOne: false
            referencedRelation: "shop_stock_items"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_products: {
        Row: {
          avg_rating: number
          category_id: string | null
          created_at: string
          description: string | null
          discount_percent: number
          external_id: string | null
          external_stock: number | null
          flash_sale_price_coins: number | null
          flash_sale_price_money: number | null
          flash_sale_until: string | null
          id: string
          image_url: string | null
          is_active: boolean
          is_featured: boolean
          name: string
          price_coins: number
          price_money: number
          total_sold: number
          type: Database["public"]["Enums"]["shop_product_type"]
          updated_at: string
          warranty_days: number
        }
        ComputedFields: never
        Insert: {
          avg_rating?: number
          category_id?: string | null
          created_at?: string
          description?: string | null
          discount_percent?: number
          external_id?: string | null
          external_stock?: number | null
          flash_sale_price_coins?: number | null
          flash_sale_price_money?: number | null
          flash_sale_until?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_featured?: boolean
          name: string
          price_coins?: number
          price_money?: number
          total_sold?: number
          type?: Database["public"]["Enums"]["shop_product_type"]
          updated_at?: string
          warranty_days?: number
        }
        Update: {
          avg_rating?: number
          category_id?: string | null
          created_at?: string
          description?: string | null
          discount_percent?: number
          external_id?: string | null
          external_stock?: number | null
          flash_sale_price_coins?: number | null
          flash_sale_price_money?: number | null
          flash_sale_until?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_featured?: boolean
          name?: string
          price_coins?: number
          price_money?: number
          total_sold?: number
          type?: Database["public"]["Enums"]["shop_product_type"]
          updated_at?: string
          warranty_days?: number
        }
        Relationships: [
          {
            foreignKeyName: "shop_products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "shop_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_reviews: {
        Row: {
          comment: string | null
          created_at: string
          id: string
          order_id: string
          product_id: string
          rating: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string
          id?: string
          order_id: string
          product_id: string
          rating: number
          user_id: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          id?: string
          order_id?: string
          product_id?: string
          rating?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_reviews_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "shop_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shop_reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "shop_products"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_stock_items: {
        Row: {
          batch_id: string | null
          created_at: string
          credentials: string
          expires_at: string | null
          id: string
          lock_prev_status:
            | Database["public"]["Enums"]["shop_stock_status"]
            | null
          lock_reason: string | null
          lock_ticket_id: string | null
          locked_at: string | null
          note: string | null
          product_id: string
          sold_at: string | null
          sold_to: string | null
          status: Database["public"]["Enums"]["shop_stock_status"]
        }
        ComputedFields: never
        Insert: {
          batch_id?: string | null
          created_at?: string
          credentials: string
          expires_at?: string | null
          id?: string
          lock_prev_status?:
            | Database["public"]["Enums"]["shop_stock_status"]
            | null
          lock_reason?: string | null
          lock_ticket_id?: string | null
          locked_at?: string | null
          note?: string | null
          product_id: string
          sold_at?: string | null
          sold_to?: string | null
          status?: Database["public"]["Enums"]["shop_stock_status"]
        }
        Update: {
          batch_id?: string | null
          created_at?: string
          credentials?: string
          expires_at?: string | null
          id?: string
          lock_prev_status?:
            | Database["public"]["Enums"]["shop_stock_status"]
            | null
          lock_reason?: string | null
          lock_ticket_id?: string | null
          locked_at?: string | null
          note?: string | null
          product_id?: string
          sold_at?: string | null
          sold_to?: string | null
          status?: Database["public"]["Enums"]["shop_stock_status"]
        }
        Relationships: [
          {
            foreignKeyName: "shop_stock_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "shop_products"
            referencedColumns: ["id"]
          },
        ]
      }
      support_tickets: {
        Row: {
          attachments: string[]
          auto_check: NonNullable<Json>
          body: string
          category: string
          code: string
          created_at: string
          first_response_at: string | null
          id: string
          locked_ref: Json | null
          related_ref: string | null
          resolved_at: string | null
          status: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attachments?: string[]
          auto_check?: NonNullable<Json>
          body: string
          category: string
          code: string
          created_at?: string
          first_response_at?: string | null
          id?: string
          locked_ref?: Json | null
          related_ref?: string | null
          resolved_at?: string | null
          status?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          attachments?: string[]
          auto_check?: NonNullable<Json>
          body?: string
          category?: string
          code?: string
          created_at?: string
          first_response_at?: string | null
          id?: string
          locked_ref?: Json | null
          related_ref?: string | null
          resolved_at?: string | null
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      tasks: {
        Row: {
          coin_reward: number
          created_at: string
          description: string | null
          id: string
          name: string
          type: Database["public"]["Enums"]["task_type"]
        }
        ComputedFields: never
        Insert: {
          coin_reward?: number
          created_at?: string
          description?: string | null
          id?: string
          name: string
          type?: Database["public"]["Enums"]["task_type"]
        }
        Update: {
          coin_reward?: number
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          type?: Database["public"]["Enums"]["task_type"]
        }
        Relationships: []
      }
      ticket_messages: {
        Row: {
          attachments: string[]
          body: string
          created_at: string
          id: string
          sender_id: string | null
          sender_role: string
          ticket_id: string
        }
        ComputedFields: never
        Insert: {
          attachments?: string[]
          body: string
          created_at?: string
          id?: string
          sender_id?: string | null
          sender_role: string
          ticket_id: string
        }
        Update: {
          attachments?: string[]
          body?: string
          created_at?: string
          id?: string
          sender_id?: string | null
          sender_role?: string
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticket_messages_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      topups: {
        Row: {
          amount_vnd: number
          check_count: number
          checkout_url: string | null
          code: string
          coins: number
          created_at: string
          expires_at: string | null
          id: string
          last_checked_at: string | null
          paid_at: string | null
          paid_vnd: number | null
          payos_order_code: number | null
          payos_payment_link_id: string | null
          sepay_tx_id: number | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_vnd: number
          check_count?: number
          checkout_url?: string | null
          code: string
          coins: number
          created_at?: string
          expires_at?: string | null
          id?: string
          last_checked_at?: string | null
          paid_at?: string | null
          paid_vnd?: number | null
          payos_order_code?: number | null
          payos_payment_link_id?: string | null
          sepay_tx_id?: number | null
          status?: string
          user_id: string
        }
        Update: {
          amount_vnd?: number
          check_count?: number
          checkout_url?: string | null
          code?: string
          coins?: number
          created_at?: string
          expires_at?: string | null
          id?: string
          last_checked_at?: string | null
          paid_at?: string | null
          paid_vnd?: number | null
          payos_order_code?: number | null
          payos_payment_link_id?: string | null
          sepay_tx_id?: number | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      ugphone_activations: {
        Row: {
          created_at: string
          device_status: string | null
          id: string
          last_error: string | null
          order_id: string | null
          public_code: string
          queue_position: number | null
          server: string | null
          status: string
          stock_item_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_status?: string | null
          id?: string
          last_error?: string | null
          order_id?: string | null
          public_code: string
          queue_position?: number | null
          server?: string | null
          status?: string
          stock_item_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          device_status?: string | null
          id?: string
          last_error?: string | null
          order_id?: string | null
          public_code?: string
          queue_position?: number | null
          server?: string | null
          status?: string
          stock_item_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ugphone_activations_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "shop_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ugphone_activations_stock_item_id_fkey"
            columns: ["stock_item_id"]
            isOneToOne: true
            referencedRelation: "shop_stock_items"
            referencedColumns: ["id"]
          },
        ]
      }
      ugphone_code_mappings: {
        Row: {
          created_at: string
          id: string
          public_code: string
          request_id: string | null
          stock_item_id: string
          supplier_code: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          public_code: string
          request_id?: string | null
          stock_item_id: string
          supplier_code: string
        }
        Update: {
          created_at?: string
          id?: string
          public_code?: string
          request_id?: string | null
          stock_item_id?: string
          supplier_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "ugphone_code_mappings_stock_item_id_fkey"
            columns: ["stock_item_id"]
            isOneToOne: true
            referencedRelation: "shop_stock_items"
            referencedColumns: ["id"]
          },
        ]
      }
      user_achievements: {
        Row: {
          achievement_id: string
          earned_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          achievement_id: string
          earned_at?: string
          id?: string
          user_id: string
        }
        Update: {
          achievement_id?: string
          earned_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_achievements_achievement_id_fkey"
            columns: ["achievement_id"]
            isOneToOne: false
            referencedRelation: "achievements"
            referencedColumns: ["id"]
          },
        ]
      }
      user_preferences: {
        Row: {
          key: string
          updated_at: string
          user_id: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          user_id: string
          value?: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          user_id?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      user_rewards: {
        Row: {
          approval_timestamp: string | null
          approved_by: string | null
          created_at: string
          id: string
          redemption_code: string
          reward_id: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          approval_timestamp?: string | null
          approved_by?: string | null
          created_at?: string
          id?: string
          redemption_code: string
          reward_id: string
          status?: string
          user_id: string
        }
        Update: {
          approval_timestamp?: string | null
          approved_by?: string | null
          created_at?: string
          id?: string
          redemption_code?: string
          reward_id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_rewards_reward_id_fkey"
            columns: ["reward_id"]
            isOneToOne: false
            referencedRelation: "rewards"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_tasks: {
        Row: {
          completed_at: string
          id: string
          status: string
          task_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string
          id?: string
          status?: string
          task_id: string
          user_id: string
        }
        Update: {
          completed_at?: string
          id?: string
          status?: string
          task_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_tasks_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      xcloud_config: {
        Row: {
          coins_per_hour: number
          id: boolean
          is_active: boolean
          max_hours: number
          package_code: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          coins_per_hour?: number
          id?: boolean
          is_active?: boolean
          max_hours?: number
          package_code?: string
          updated_at?: string
        }
        Update: {
          coins_per_hour?: number
          id?: boolean
          is_active?: boolean
          max_hours?: number
          package_code?: string
          updated_at?: string
        }
        Relationships: []
      }
      xcloud_plans: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          package_code: string
          price_coins: number
          rental_hours: number
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          package_code: string
          price_coins: number
          rental_hours: number
          sort_order?: number
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          package_code?: string
          price_coins?: number
          rental_hours?: number
          sort_order?: number
        }
        Relationships: []
      }
      xcloud_rentals: {
        Row: {
          coins_paid: number
          created_at: string
          device_id: string | null
          device_model: string | null
          end_time: string | null
          extended_hours: number
          id: string
          last_error: string | null
          lock_reason: string | null
          lock_ticket_id: string | null
          locked_at: string | null
          package_code: string
          plan_id: string | null
          plan_name: string
          rental_hours: number
          session_id: string | null
          share_url: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          coins_paid: number
          created_at?: string
          device_id?: string | null
          device_model?: string | null
          end_time?: string | null
          extended_hours?: number
          id?: string
          last_error?: string | null
          lock_reason?: string | null
          lock_ticket_id?: string | null
          locked_at?: string | null
          package_code: string
          plan_id?: string | null
          plan_name: string
          rental_hours: number
          session_id?: string | null
          share_url?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          coins_paid?: number
          created_at?: string
          device_id?: string | null
          device_model?: string | null
          end_time?: string | null
          extended_hours?: number
          id?: string
          last_error?: string | null
          lock_reason?: string | null
          lock_ticket_id?: string | null
          locked_at?: string | null
          package_code?: string
          plan_id?: string | null
          plan_name?: string
          rental_hours?: number
          session_id?: string | null
          share_url?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "xcloud_rentals_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "xcloud_plans"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_topup_adjust: {
        Args: {
          _amount: number
          _coins: number
          _op: string
          _topup_id: string
        }
        Returns: string
      }
      approve_reward_redemption: {
        Args: { _reward_id: string }
        Returns: boolean
      }
      approve_task_completion: {
        Args: { _task_completion_id: string }
        Returns: boolean
      }
      check_achievements: { Args: { _user_id: string }; Returns: Json }
      check_coupon: { Args: { _code: string; _price: number }; Returns: Json }
      complete_bypass_link: {
        Args: { _code: string; _user_id: string }
        Returns: boolean
      }
      complete_task: {
        Args: { _task_id: string; _user_id: string }
        Returns: boolean
      }
      daily_checkin: { Args: { _user_id: string }; Returns: Json }
      get_admin_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      get_leaderboard: {
        Args: Record<PropertyKey, never>
        Returns: {
          current_coins: number
          total_earned: number
          user_id: string
          username: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
      payos_credit: {
        Args: {
          _amount: number
          _order_code: number
          _payload: Json
          _reference: string
        }
        Returns: string
      }
      redeem_reward: {
        Args: { _reward_id: string; _user_id: string }
        Returns: string
      }
      reject_reward_redemption: {
        Args: { _reward_id: string }
        Returns: boolean
      }
      reject_task_completion: {
        Args: { _task_completion_id: string }
        Returns: boolean
      }
      sepay_credit: {
        Args: {
          _amount: number
          _content: string
          _payload: Json
          _tx_id: number
        }
        Returns: string
      }
      shop_purchase: {
        Args: { _coupon_code?: string; _product_id: string; _user_id: string }
        Returns: Json
      }
      shop_refund: { Args: { _order_id: string }; Returns: boolean }
      verify_link_completion: {
        Args: { _ip: string; _link_task_id: string; _user_id: string }
        Returns: Json
      }
      xcloud_charge_extend: {
        Args: { _hours: number; _rental_id: string }
        Returns: Json
      }
      xcloud_refund: {
        Args: { _reason: string; _rental_id: string }
        Returns: boolean
      }
      xcloud_refund_extend: {
        Args: { _amount: number; _user_id: string }
        Returns: undefined
      }
      xcloud_reserve: { Args: { _plan_id: string }; Returns: Json }
      xcloud_reserve_hours: { Args: { _hours: number }; Returns: Json }
    }
    Enums: {
      app_role: "admin" | "user" | "staff"
      coin_type: "earn" | "spend" | "bonus"
      shop_order_status: "pending" | "completed" | "refunded" | "cancelled"
      shop_payment_type: "coin" | "money" | "mixed"
      shop_product_type: "account" | "code" | "service"
      shop_stock_status: "available" | "sold" | "reserved"
      task_type: "video" | "survey" | "post"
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
      app_role: ["admin", "user", "staff"],
      coin_type: ["earn", "spend", "bonus"],
      shop_order_status: ["pending", "completed", "refunded", "cancelled"],
      shop_payment_type: ["coin", "money", "mixed"],
      shop_product_type: ["account", "code", "service"],
      shop_stock_status: ["available", "sold", "reserved"],
      task_type: ["video", "survey", "post"],
    },
  },
} as const
