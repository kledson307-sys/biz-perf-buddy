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
      access_log: {
        Row: {
          dia: string
          email: string
          id: string
          primeiro_at: string
          ultimo_at: string
          user_id: string
          vezes: number
        }
        ComputedFields: never
        Insert: {
          dia?: string
          email: string
          id?: string
          primeiro_at?: string
          ultimo_at?: string
          user_id: string
          vezes?: number
        }
        Update: {
          dia?: string
          email?: string
          id?: string
          primeiro_at?: string
          ultimo_at?: string
          user_id?: string
          vezes?: number
        }
        Relationships: []
      }
      agenda_metas: {
        Row: {
          categoria: string
          id: string
          mes: string
          qtd_diaria: number
          segmento: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          categoria: string
          id?: string
          mes: string
          qtd_diaria?: number
          segmento: string
          user_id?: string
        }
        Update: {
          categoria?: string
          id?: string
          mes?: string
          qtd_diaria?: number
          segmento?: string
          user_id?: string
        }
        Relationships: []
      }
      agendamento_followups: {
        Row: {
          aceito_em: string | null
          aceito_por: string
          agendamento_id: string
          confirmacao: string | null
          confirmado_em: string | null
          confirmado_por: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          aceito_em?: string | null
          aceito_por?: string
          agendamento_id: string
          confirmacao?: string | null
          confirmado_em?: string | null
          confirmado_por?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Update: {
          aceito_em?: string | null
          aceito_por?: string
          agendamento_id?: string
          confirmacao?: string | null
          confirmado_em?: string | null
          confirmado_por?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agendamento_followups_agendamento_id_fkey"
            columns: ["agendamento_id"]
            isOneToOne: true
            referencedRelation: "agendamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      agendamentos: {
        Row: {
          arquivo: string
          categoria: string
          celular: string
          cliente: string
          consultor: string
          created_at: string
          data: string
          hora: string
          id: string
          importado_por: string
          obs: string
          os: string
          placa: string
          produto: string
          segmento: string
          status: string
          tipo: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          arquivo?: string
          categoria?: string
          celular?: string
          cliente?: string
          consultor?: string
          created_at?: string
          data: string
          hora?: string
          id?: string
          importado_por?: string
          obs?: string
          os?: string
          placa?: string
          produto?: string
          segmento?: string
          status?: string
          tipo: string
          user_id?: string
        }
        Update: {
          arquivo?: string
          categoria?: string
          celular?: string
          cliente?: string
          consultor?: string
          created_at?: string
          data?: string
          hora?: string
          id?: string
          importado_por?: string
          obs?: string
          os?: string
          placa?: string
          produto?: string
          segmento?: string
          status?: string
          tipo?: string
          user_id?: string
        }
        Relationships: []
      }
      agg_codes: {
        Row: {
          codigos: string
          id: string
          item: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          codigos?: string
          id?: string
          item: string
          user_id?: string
        }
        Update: {
          codigos?: string
          id?: string
          item?: string
          user_id?: string
        }
        Relationships: []
      }
      agg_goals: {
        Row: {
          consultant_id: string
          id: string
          item: string
          mes: string
          meta_qtd: number
          meta_valor: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          consultant_id: string
          id?: string
          item: string
          mes: string
          meta_qtd?: number
          meta_valor?: number
          user_id?: string
        }
        Update: {
          consultant_id?: string
          id?: string
          item?: string
          mes?: string
          meta_qtd?: number
          meta_valor?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agg_goals_consultant_id_fkey"
            columns: ["consultant_id"]
            isOneToOne: false
            referencedRelation: "consultants"
            referencedColumns: ["id"]
          },
        ]
      }
      agg_sales: {
        Row: {
          codigo: string
          consultant_id: string
          dia: string
          id: string
          item: string
          qtd: number
          user_id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          codigo?: string
          consultant_id: string
          dia: string
          id?: string
          item: string
          qtd?: number
          user_id?: string
          valor?: number
        }
        Update: {
          codigo?: string
          consultant_id?: string
          dia?: string
          id?: string
          item?: string
          qtd?: number
          user_id?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "agg_sales_consultant_id_fkey"
            columns: ["consultant_id"]
            isOneToOne: false
            referencedRelation: "consultants"
            referencedColumns: ["id"]
          },
        ]
      }
      agg_visits: {
        Row: {
          consultant_id: string
          dia: string
          id: string
          passagens: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          consultant_id: string
          dia: string
          id?: string
          passagens?: number
          user_id?: string
        }
        Update: {
          consultant_id?: string
          dia?: string
          id?: string
          passagens?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agg_visits_consultant_id_fkey"
            columns: ["consultant_id"]
            isOneToOne: false
            referencedRelation: "consultants"
            referencedColumns: ["id"]
          },
        ]
      }
      cons_mix: {
        Row: {
          composicao: NonNullable<Json>
          id: string
          mes: string
          nome: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          composicao?: NonNullable<Json>
          id?: string
          mes: string
          nome: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          composicao?: NonNullable<Json>
          id?: string
          mes?: string
          nome?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      consultants: {
        Row: {
          created_at: string
          department_id: string | null
          id: string
          nome: string
          telefone: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          department_id?: string | null
          id?: string
          nome: string
          telefone?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          department_id?: string | null
          id?: string
          nome?: string
          telefone?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "consultants_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_sales: {
        Row: {
          consultant_id: string
          dia: string
          id: string
          margem_pecas: number
          pecas: number
          servicos: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          consultant_id: string
          dia: string
          id?: string
          margem_pecas?: number
          pecas?: number
          servicos?: number
          user_id?: string
        }
        Update: {
          consultant_id?: string
          dia?: string
          id?: string
          margem_pecas?: number
          pecas?: number
          servicos?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_sales_consultant_id_fkey"
            columns: ["consultant_id"]
            isOneToOne: false
            referencedRelation: "consultants"
            referencedColumns: ["id"]
          },
        ]
      }
      departments: {
        Row: {
          created_at: string
          id: string
          nome: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          nome: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          nome?: string
          user_id?: string
        }
        Relationships: []
      }
      goals: {
        Row: {
          consultant_id: string
          id: string
          mes: string
          pecas: number
          servicos: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          consultant_id: string
          id?: string
          mes: string
          pecas?: number
          servicos?: number
          user_id?: string
        }
        Update: {
          consultant_id?: string
          id?: string
          mes?: string
          pecas?: number
          servicos?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "goals_consultant_id_fkey"
            columns: ["consultant_id"]
            isOneToOne: false
            referencedRelation: "consultants"
            referencedColumns: ["id"]
          },
        ]
      }
      mech_month: {
        Row: {
          composicao: NonNullable<Json>
          grupo: string
          id: string
          mes: string
          meta_pecas: number
          meta_servicos: number
          nome: string
          passagens: number
          pecas: number
          servicos: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          composicao?: NonNullable<Json>
          grupo?: string
          id?: string
          mes: string
          meta_pecas?: number
          meta_servicos?: number
          nome: string
          passagens?: number
          pecas?: number
          servicos?: number
          updated_at?: string
          user_id?: string
        }
        Update: {
          composicao?: NonNullable<Json>
          grupo?: string
          id?: string
          mes?: string
          meta_pecas?: number
          meta_servicos?: number
          nome?: string
          passagens?: number
          pecas?: number
          servicos?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      month_locks: {
        Row: {
          id: string
          locked_at: string
          locked_by: string | null
          mes: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          locked_at?: string
          locked_by?: string | null
          mes: string
          user_id?: string
        }
        Update: {
          id?: string
          locked_at?: string
          locked_by?: string | null
          mes?: string
          user_id?: string
        }
        Relationships: []
      }
      month_params: {
        Row: {
          base: string
          dc_decorridos: number
          dc_totais: number
          du_decorridos: number
          du_decorridos_dec: number | null
          du_totais: number
          du_totais_dec: number | null
          id: string
          mes: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          base?: string
          dc_decorridos?: number
          dc_totais?: number
          du_decorridos?: number
          du_decorridos_dec?: number | null
          du_totais?: number
          du_totais_dec?: number | null
          id?: string
          mes: string
          user_id?: string
        }
        Update: {
          base?: string
          dc_decorridos?: number
          dc_totais?: number
          du_decorridos?: number
          du_decorridos_dec?: number | null
          du_totais?: number
          du_totais_dec?: number | null
          id?: string
          mes?: string
          user_id?: string
        }
        Relationships: []
      }
      nps_imports: {
        Row: {
          arquivo: string
          at: string
          id: string
          itens: NonNullable<Json>
          nome: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          arquivo?: string
          at?: string
          id?: string
          itens?: NonNullable<Json>
          nome?: string
          user_id?: string
        }
        Update: {
          arquivo?: string
          at?: string
          id?: string
          itens?: NonNullable<Json>
          nome?: string
          user_id?: string
        }
        Relationships: []
      }
      oficina_mes: {
        Row: {
          diario: NonNullable<Json>
          id: string
          mes: string
          retornos: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          diario?: NonNullable<Json>
          id?: string
          mes: string
          retornos?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Update: {
          diario?: NonNullable<Json>
          id?: string
          mes?: string
          retornos?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      open_order_snapshots: {
        Row: {
          id: string
          mes: string
          updated_at: string
          user_id: string
          valores: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          id?: string
          mes: string
          updated_at?: string
          user_id?: string
          valores?: NonNullable<Json>
        }
        Update: {
          id?: string
          mes?: string
          updated_at?: string
          user_id?: string
          valores?: NonNullable<Json>
        }
        Relationships: []
      }
      os_acompanhamento: {
        Row: {
          acoes: NonNullable<Json>
          id: string
          os_n: string
          prev_manual: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          acoes?: NonNullable<Json>
          id?: string
          os_n: string
          prev_manual?: string | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          acoes?: NonNullable<Json>
          id?: string
          os_n?: string
          prev_manual?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      os_imports: {
        Row: {
          arquivo: string
          at: string
          id: string
          itens: NonNullable<Json>
          nome: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          arquivo?: string
          at?: string
          id?: string
          itens?: NonNullable<Json>
          nome?: string
          user_id?: string
        }
        Update: {
          arquivo?: string
          at?: string
          id?: string
          itens?: NonNullable<Json>
          nome?: string
          user_id?: string
        }
        Relationships: []
      }
      os_retornos: {
        Row: {
          consultor: string
          data_ref: string
          feito_at: string
          feito_por: string
          id: string
          nota: string
          os_n: string
          user_id: string
          visto: boolean
        }
        ComputedFields: never
        Insert: {
          consultor?: string
          data_ref: string
          feito_at?: string
          feito_por?: string
          id?: string
          nota?: string
          os_n: string
          user_id?: string
          visto?: boolean
        }
        Update: {
          consultor?: string
          data_ref?: string
          feito_at?: string
          feito_por?: string
          id?: string
          nota?: string
          os_n?: string
          user_id?: string
          visto?: boolean
        }
        Relationships: []
      }
      parts_items: {
        Row: {
          at: string
          id: string
          itens: NonNullable<Json>
          mes: string
          nome: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          id?: string
          itens?: NonNullable<Json>
          mes: string
          nome?: string
          user_id?: string
        }
        Update: {
          at?: string
          id?: string
          itens?: NonNullable<Json>
          mes?: string
          nome?: string
          user_id?: string
        }
        Relationships: []
      }
      parts_returns: {
        Row: {
          consultant_id: string
          created_at: string
          id: string
          mes: string
          motivo: string | null
          nf: string | null
          user_id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          consultant_id: string
          created_at?: string
          id?: string
          mes: string
          motivo?: string | null
          nf?: string | null
          user_id?: string
          valor?: number
        }
        Update: {
          consultant_id?: string
          created_at?: string
          id?: string
          mes?: string
          motivo?: string | null
          nf?: string | null
          user_id?: string
          valor?: number
        }
        Relationships: []
      }
      rvd_volumes_mes: {
        Row: {
          atualizado_por: string
          id: string
          mes: string
          target: number
          updated_at: string
          user_id: string
          veiculos: number
          vendedor: string
        }
        ComputedFields: never
        Insert: {
          atualizado_por?: string
          id?: string
          mes: string
          target?: number
          updated_at?: string
          user_id?: string
          veiculos?: number
          vendedor: string
        }
        Update: {
          atualizado_por?: string
          id?: string
          mes?: string
          target?: number
          updated_at?: string
          user_id?: string
          veiculos?: number
          vendedor?: string
        }
        Relationships: []
      }
      simulado_imports: {
        Row: {
          arquivo: string
          dados: NonNullable<Json>
          id: string
          mes: string
          tipo: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          arquivo?: string
          dados?: NonNullable<Json>
          id?: string
          mes: string
          tipo: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          arquivo?: string
          dados?: NonNullable<Json>
          id?: string
          mes?: string
          tipo?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      supervisor_day: {
        Row: {
          consultant_id: string
          dia: string
          id: string
          obj_pecas: number
          obj_servicos: number
          obs: string
          real_pecas: number
          real_servicos: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          consultant_id: string
          dia: string
          id?: string
          obj_pecas?: number
          obj_servicos?: number
          obs?: string
          real_pecas?: number
          real_servicos?: number
          updated_at?: string
          user_id?: string
        }
        Update: {
          consultant_id?: string
          dia?: string
          id?: string
          obj_pecas?: number
          obj_servicos?: number
          obs?: string
          real_pecas?: number
          real_servicos?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "supervisor_day_consultant_id_fkey"
            columns: ["consultant_id"]
            isOneToOne: false
            referencedRelation: "consultants"
            referencedColumns: ["id"]
          },
        ]
      }
      team_members: {
        Row: {
          consultant_id: string | null
          created_at: string
          email: string
          id: string
          owner_id: string
          papel: string
          tecnico_nome: string | null
        }
        ComputedFields: never
        Insert: {
          consultant_id?: string | null
          created_at?: string
          email: string
          id?: string
          owner_id?: string
          papel?: string
          tecnico_nome?: string | null
        }
        Update: {
          consultant_id?: string | null
          created_at?: string
          email?: string
          id?: string
          owner_id?: string
          papel?: string
          tecnico_nome?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "team_members_consultant_id_fkey"
            columns: ["consultant_id"]
            isOneToOne: false
            referencedRelation: "consultants"
            referencedColumns: ["id"]
          },
        ]
      }
      update_log: {
        Row: {
          at: string
          id: string
          mes: string | null
          nome: string
          origem: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          id?: string
          mes?: string | null
          nome: string
          origem: string
          user_id?: string
        }
        Update: {
          at?: string
          id?: string
          mes?: string | null
          nome?: string
          origem?: string
          user_id?: string
        }
        Relationships: []
      }
      vendas_complementares: {
        Row: {
          canal: string
          cliente: string
          created_at: string
          criado_por: string
          departamento: string
          devolucao: number
          dia: string
          id: string
          mes: string
          obsoleto: boolean
          os_n: string
          placa: string
          premiacao: number
          produto: string
          segmento: string
          status: string
          user_id: string
          valor: number
          vendedor: string
        }
        ComputedFields: never
        Insert: {
          canal?: string
          cliente?: string
          created_at?: string
          criado_por?: string
          departamento: string
          devolucao?: number
          dia?: string
          id?: string
          mes: string
          obsoleto?: boolean
          os_n?: string
          placa?: string
          premiacao?: number
          produto?: string
          segmento?: string
          status?: string
          user_id?: string
          valor?: number
          vendedor?: string
        }
        Update: {
          canal?: string
          cliente?: string
          created_at?: string
          criado_por?: string
          departamento?: string
          devolucao?: number
          dia?: string
          id?: string
          mes?: string
          obsoleto?: boolean
          os_n?: string
          placa?: string
          premiacao?: number
          produto?: string
          segmento?: string
          status?: string
          user_id?: string
          valor?: number
          vendedor?: string
        }
        Relationships: []
      }
      vendedores_showroom: {
        Row: {
          ativo: boolean
          canal: string
          created_at: string
          id: string
          nome: string
          segmento: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          canal?: string
          created_at?: string
          id?: string
          nome: string
          segmento?: string
          user_id?: string
        }
        Update: {
          ativo?: boolean
          canal?: string
          created_at?: string
          id?: string
          nome?: string
          segmento?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      _membro: {
        Args: { p_papeis: string[] }
        Returns: {
          consultant_id: string | null
          created_at: string
          email: string
          id: string
          owner_id: string
          papel: string
          tecnico_nome: string | null
        }
        SetofOptions: {
          from: "*"
          to: "team_members"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      can_edit: { Args: Record<PropertyKey, never>; Returns: boolean }
      copiar_metas_tecnicos: { Args: { p_mes: string }; Returns: number }
      data_owner: { Args: Record<PropertyKey, never>; Returns: string }
      dep_owner: { Args: Record<PropertyKey, never>; Returns: string }
      dep_painel: { Args: { p_mes: string }; Returns: Json }
      import_sales_period: {
        Args: { p_fim: string; p_ini: string; p_rows: Json }
        Returns: number
      }
      inicializar_tecnicos_mes: { Args: { p_mes: string }; Returns: number }
      meu_dep: { Args: Record<PropertyKey, never>; Returns: string }
      meu_desempenho_tecnico: { Args: { p_mes: string }; Returns: Json }
      meu_nps: { Args: Record<PropertyKey, never>; Returns: Json }
      meus_agendamentos: {
        Args: { p_mes: string }
        Returns: {
          arquivo: string
          categoria: string
          celular: string
          cliente: string
          consultor: string
          created_at: string
          data: string
          hora: string
          id: string
          importado_por: string
          obs: string
          os: string
          placa: string
          produto: string
          segmento: string
          status: string
          tipo: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "agendamentos"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      minha_performance: { Args: { p_mes: string }; Returns: Json }
      minhas_os: { Args: Record<PropertyKey, never>; Returns: Json }
      oficina_agenda_alertas: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      oficina_owner: { Args: Record<PropertyKey, never>; Returns: string }
      oficina_retornos: { Args: { p_mes: string }; Returns: Json }
      painel_oficina: { Args: { p_mes: string }; Returns: Json }
      pecas_owner: { Args: Record<PropertyKey, never>; Returns: string }
      registrar_acesso: { Args: Record<PropertyKey, never>; Returns: undefined }
      registrar_retorno: {
        Args: { p_data: string; p_nota: string; p_os: string }
        Returns: undefined
      }
      sou_editor_de: { Args: { p_owner: string }; Returns: boolean }
      tecnicos_carro: { Args: { p_mes: string }; Returns: Json }
      tunap_painel: { Args: { p_mes: string }; Returns: Json }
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
