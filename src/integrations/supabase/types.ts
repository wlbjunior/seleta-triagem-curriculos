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
      candidaturas: {
        Row: {
          alertas: string[] | null
          arquivo_nome: string | null
          canal: string
          cep: string | null
          cidade: string | null
          codigo: string
          confianca: number | null
          consentimento_lgpd: boolean
          created_at: string
          criterios: Json | null
          decidido_em: string | null
          decidido_por: string | null
          decisao_humana: string | null
          duplicada_de: string | null
          email: string | null
          id: string
          justificativa: string | null
          lacunas: string[] | null
          linkedin: string | null
          motivos: string[] | null
          n8n_execution_id: string | null
          nome: string
          perfil: Json | null
          perguntas_entrevista: string[] | null
          pontos_fortes: string[] | null
          prioridade: string | null
          resumo_ia: string | null
          rota_sugerida: string | null
          score: number | null
          sla_notificado_em: string | null
          status: string
          telefone: string | null
          texto_curriculo: string | null
          uf: string | null
          updated_at: string
          vaga_codigo: string | null
          vaga_id: string | null
        }
        Insert: {
          alertas?: string[] | null
          arquivo_nome?: string | null
          canal?: string
          cep?: string | null
          cidade?: string | null
          codigo?: string
          confianca?: number | null
          consentimento_lgpd?: boolean
          created_at?: string
          criterios?: Json | null
          decidido_em?: string | null
          decidido_por?: string | null
          decisao_humana?: string | null
          duplicada_de?: string | null
          email?: string | null
          id?: string
          justificativa?: string | null
          lacunas?: string[] | null
          linkedin?: string | null
          motivos?: string[] | null
          n8n_execution_id?: string | null
          nome: string
          perfil?: Json | null
          perguntas_entrevista?: string[] | null
          pontos_fortes?: string[] | null
          prioridade?: string | null
          resumo_ia?: string | null
          rota_sugerida?: string | null
          score?: number | null
          sla_notificado_em?: string | null
          status?: string
          telefone?: string | null
          texto_curriculo?: string | null
          uf?: string | null
          updated_at?: string
          vaga_codigo?: string | null
          vaga_id?: string | null
        }
        Update: {
          alertas?: string[] | null
          arquivo_nome?: string | null
          canal?: string
          cep?: string | null
          cidade?: string | null
          codigo?: string
          confianca?: number | null
          consentimento_lgpd?: boolean
          created_at?: string
          criterios?: Json | null
          decidido_em?: string | null
          decidido_por?: string | null
          decisao_humana?: string | null
          duplicada_de?: string | null
          email?: string | null
          id?: string
          justificativa?: string | null
          lacunas?: string[] | null
          linkedin?: string | null
          motivos?: string[] | null
          n8n_execution_id?: string | null
          nome?: string
          perfil?: Json | null
          perguntas_entrevista?: string[] | null
          pontos_fortes?: string[] | null
          prioridade?: string | null
          resumo_ia?: string | null
          rota_sugerida?: string | null
          score?: number | null
          sla_notificado_em?: string | null
          status?: string
          telefone?: string | null
          texto_curriculo?: string | null
          uf?: string | null
          updated_at?: string
          vaga_codigo?: string | null
          vaga_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "candidaturas_duplicada_de_fkey"
            columns: ["duplicada_de"]
            isOneToOne: false
            referencedRelation: "candidaturas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candidaturas_vaga_id_fkey"
            columns: ["vaga_id"]
            isOneToOne: false
            referencedRelation: "vagas"
            referencedColumns: ["id"]
          },
        ]
      }
      erros_execucao: {
        Row: {
          candidatura_id: string | null
          created_at: string
          id: string
          mensagem: string | null
          n8n_execution_id: string | null
          no: string | null
          resolvido: boolean
          workflow: string | null
        }
        Insert: {
          candidatura_id?: string | null
          created_at?: string
          id?: string
          mensagem?: string | null
          n8n_execution_id?: string | null
          no?: string | null
          resolvido?: boolean
          workflow?: string | null
        }
        Update: {
          candidatura_id?: string | null
          created_at?: string
          id?: string
          mensagem?: string | null
          n8n_execution_id?: string | null
          no?: string | null
          resolvido?: boolean
          workflow?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "erros_execucao_candidatura_id_fkey"
            columns: ["candidatura_id"]
            isOneToOne: false
            referencedRelation: "candidaturas"
            referencedColumns: ["id"]
          },
        ]
      }
      eventos: {
        Row: {
          candidatura_id: string | null
          created_at: string
          dados: Json | null
          etapa: string
          execution_id: string | null
          id: string
          mensagem: string | null
          origem: string
          tipo: string
        }
        Insert: {
          candidatura_id?: string | null
          created_at?: string
          dados?: Json | null
          etapa: string
          execution_id?: string | null
          id?: string
          mensagem?: string | null
          origem?: string
          tipo?: string
        }
        Update: {
          candidatura_id?: string | null
          created_at?: string
          dados?: Json | null
          etapa?: string
          execution_id?: string | null
          id?: string
          mensagem?: string | null
          origem?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "eventos_candidatura_id_fkey"
            columns: ["candidatura_id"]
            isOneToOne: false
            referencedRelation: "candidaturas"
            referencedColumns: ["id"]
          },
        ]
      }
      ia_execucoes: {
        Row: {
          candidatura_id: string | null
          created_at: string
          entrada_resumo: string | null
          erro: string | null
          id: string
          latencia_ms: number | null
          modelo: string | null
          saida: Json | null
          sucesso: boolean
        }
        Insert: {
          candidatura_id?: string | null
          created_at?: string
          entrada_resumo?: string | null
          erro?: string | null
          id?: string
          latencia_ms?: number | null
          modelo?: string | null
          saida?: Json | null
          sucesso?: boolean
        }
        Update: {
          candidatura_id?: string | null
          created_at?: string
          entrada_resumo?: string | null
          erro?: string | null
          id?: string
          latencia_ms?: number | null
          modelo?: string | null
          saida?: Json | null
          sucesso?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "ia_execucoes_candidatura_id_fkey"
            columns: ["candidatura_id"]
            isOneToOne: false
            referencedRelation: "candidaturas"
            referencedColumns: ["id"]
          },
        ]
      }
      integracao_segredos: {
        Row: {
          nome: string
          valor: string
        }
        Insert: {
          nome: string
          valor: string
        }
        Update: {
          nome?: string
          valor?: string
        }
        Relationships: []
      }
      notificacoes: {
        Row: {
          candidatura_id: string | null
          created_at: string
          destinatario: string | null
          id: string
          lida: boolean
          mensagem: string | null
          prioridade: string | null
          titulo: string
        }
        Insert: {
          candidatura_id?: string | null
          created_at?: string
          destinatario?: string | null
          id?: string
          lida?: boolean
          mensagem?: string | null
          prioridade?: string | null
          titulo: string
        }
        Update: {
          candidatura_id?: string | null
          created_at?: string
          destinatario?: string | null
          id?: string
          lida?: boolean
          mensagem?: string | null
          prioridade?: string | null
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "notificacoes_candidatura_id_fkey"
            columns: ["candidatura_id"]
            isOneToOne: false
            referencedRelation: "candidaturas"
            referencedColumns: ["id"]
          },
        ]
      }
      vagas: {
        Row: {
          area: string | null
          codigo: string
          corte_banco: number
          corte_entrevista: number
          created_at: string
          descricao: string | null
          id: string
          local: string | null
          modalidade: string
          recrutador_email: string | null
          recrutador_nome: string | null
          requisitos: Json
          senioridade: string | null
          status: string
          titulo: string
          uf: string | null
        }
        Insert: {
          area?: string | null
          codigo: string
          corte_banco?: number
          corte_entrevista?: number
          created_at?: string
          descricao?: string | null
          id?: string
          local?: string | null
          modalidade?: string
          recrutador_email?: string | null
          recrutador_nome?: string | null
          requisitos?: Json
          senioridade?: string | null
          status?: string
          titulo: string
          uf?: string | null
        }
        Update: {
          area?: string | null
          codigo?: string
          corte_banco?: number
          corte_entrevista?: number
          created_at?: string
          descricao?: string | null
          id?: string
          local?: string | null
          modalidade?: string
          recrutador_email?: string | null
          recrutador_nome?: string | null
          requisitos?: Json
          senioridade?: string | null
          status?: string
          titulo?: string
          uf?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
