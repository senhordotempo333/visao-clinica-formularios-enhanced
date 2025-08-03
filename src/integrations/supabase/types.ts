export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instanciate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "12.2.3 (519615d)"
  }
  public: {
    Tables: {
      appointments: {
        Row: {
          appointment_date: string
          assessment_id: string | null
          created_at: string
          duration_minutes: number | null
          google_event_id: string | null
          id: string
          meet_link: string | null
          notes: string | null
          patient_id: string | null
          service_id: string | null
          status: string | null
          updated_at: string
        }
        Insert: {
          appointment_date: string
          assessment_id?: string | null
          created_at?: string
          duration_minutes?: number | null
          google_event_id?: string | null
          id?: string
          meet_link?: string | null
          notes?: string | null
          patient_id?: string | null
          service_id?: string | null
          status?: string | null
          updated_at?: string
        }
        Update: {
          appointment_date?: string
          assessment_id?: string | null
          created_at?: string
          duration_minutes?: number | null
          google_event_id?: string | null
          id?: string
          meet_link?: string | null
          notes?: string | null
          patient_id?: string | null
          service_id?: string | null
          status?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointments_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "medical_assessments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "medical_services"
            referencedColumns: ["id"]
          },
        ]
      }
      completed_forms: {
        Row: {
          completed_at: string | null
          exported_at: string | null
          form_data: Json
          id: string
          user_id: string | null
        }
        Insert: {
          completed_at?: string | null
          exported_at?: string | null
          form_data: Json
          id?: string
          user_id?: string | null
        }
        Update: {
          completed_at?: string | null
          exported_at?: string | null
          form_data?: Json
          id?: string
          user_id?: string | null
        }
        Relationships: []
      }
      form_fields: {
        Row: {
          created_at: string | null
          field_order: number
          field_type: Database["public"]["Enums"]["field_type"]
          id: string
          label: string
          options: Json | null
          page_id: string | null
          placeholder: string | null
          required: boolean | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          field_order: number
          field_type: Database["public"]["Enums"]["field_type"]
          id?: string
          label: string
          options?: Json | null
          page_id?: string | null
          placeholder?: string | null
          required?: boolean | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          field_order?: number
          field_type?: Database["public"]["Enums"]["field_type"]
          id?: string
          label?: string
          options?: Json | null
          page_id?: string | null
          placeholder?: string | null
          required?: boolean | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "form_fields_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: false
            referencedRelation: "form_pages"
            referencedColumns: ["id"]
          },
        ]
      }
      form_pages: {
        Row: {
          ai_model: string | null
          ai_temperature: number | null
          created_at: string | null
          description: string | null
          id: string
          page_number: number
          title: string
          updated_at: string | null
        }
        Insert: {
          ai_model?: string | null
          ai_temperature?: number | null
          created_at?: string | null
          description?: string | null
          id?: string
          page_number: number
          title: string
          updated_at?: string | null
        }
        Update: {
          ai_model?: string | null
          ai_temperature?: number | null
          created_at?: string | null
          description?: string | null
          id?: string
          page_number?: number
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      form_responses: {
        Row: {
          created_at: string | null
          field_id: string | null
          id: string
          page_id: string | null
          response_value: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          field_id?: string | null
          id?: string
          page_id?: string | null
          response_value?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          field_id?: string | null
          id?: string
          page_id?: string | null
          response_value?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "form_responses_field_id_fkey"
            columns: ["field_id"]
            isOneToOne: false
            referencedRelation: "form_fields"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "form_responses_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: false
            referencedRelation: "form_pages"
            referencedColumns: ["id"]
          },
        ]
      }
      medical_assessments: {
        Row: {
          assessment_data: Json
          assessment_type: string
          completed_at: string
          created_by: string | null
          id: string
          patient_id: string | null
          recommendations: string | null
          risk_level: string | null
          score: number | null
        }
        Insert: {
          assessment_data: Json
          assessment_type: string
          completed_at?: string
          created_by?: string | null
          id?: string
          patient_id?: string | null
          recommendations?: string | null
          risk_level?: string | null
          score?: number | null
        }
        Update: {
          assessment_data?: Json
          assessment_type?: string
          completed_at?: string
          created_by?: string | null
          id?: string
          patient_id?: string | null
          recommendations?: string | null
          risk_level?: string | null
          score?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "medical_assessments_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      medical_services: {
        Row: {
          created_at: string
          description: string | null
          duration_minutes: number | null
          id: string
          is_active: boolean | null
          price: number | null
          service_name: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          duration_minutes?: number | null
          id?: string
          is_active?: boolean | null
          price?: number | null
          service_name: string
        }
        Update: {
          created_at?: string
          description?: string | null
          duration_minutes?: number | null
          id?: string
          is_active?: boolean | null
          price?: number | null
          service_name?: string
        }
        Relationships: []
      }
      page_completion: {
        Row: {
          completed_at: string | null
          id: string
          page_id: string | null
          user_id: string | null
        }
        Insert: {
          completed_at?: string | null
          id?: string
          page_id?: string | null
          user_id?: string | null
        }
        Update: {
          completed_at?: string | null
          id?: string
          page_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "page_completion_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: false
            referencedRelation: "form_pages"
            referencedColumns: ["id"]
          },
        ]
      }
      patients: {
        Row: {
          address: string | null
          allergies: string | null
          birth_date: string | null
          created_at: string
          current_medications: string | null
          email: string
          emergency_contact_name: string | null
          emergency_contact_phone: string | null
          full_name: string
          gender: string | null
          id: string
          medical_history: string | null
          patient_code: string | null
          phone: string | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          address?: string | null
          allergies?: string | null
          birth_date?: string | null
          created_at?: string
          current_medications?: string | null
          email: string
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          full_name: string
          gender?: string | null
          id?: string
          medical_history?: string | null
          patient_code?: string | null
          phone?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          address?: string | null
          allergies?: string | null
          birth_date?: string | null
          created_at?: string
          current_medications?: string | null
          email?: string
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          full_name?: string
          gender?: string | null
          id?: string
          medical_history?: string | null
          patient_code?: string | null
          phone?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string | null
          created_by: string | null
          id: string
          name: string | null
          patient_id: string | null
          type: Database["public"]["Enums"]["user_type"]
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          id?: string
          name?: string | null
          patient_id?: string | null
          type?: Database["public"]["Enums"]["user_type"]
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          id?: string
          name?: string | null
          patient_id?: string | null
          type?: Database["public"]["Enums"]["user_type"]
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      associate_orphaned_responses: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      consolidate_duplicate_patients: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      generate_patient_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      generate_patient_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
    }
    Enums: {
      field_type:
        | "section_header"
        | "text"
        | "number"
        | "textarea"
        | "date"
        | "select"
        | "radio"
        | "checkbox"
      user_type: "admin" | "patient"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      field_type: [
        "section_header",
        "text",
        "number",
        "textarea",
        "date",
        "select",
        "radio",
        "checkbox",
      ],
      user_type: ["admin", "patient"],
    },
  },
} as const
