export interface Column {
  name: string;
  type: 'STRING' | 'NUMBER' | 'BOOLEAN' | 'DATE' | 'UUID';
  primaryKey?: boolean;
  unique?: boolean;
  required?: boolean;
  foreignKey?: {
    references: string; // e.g. "users.id"
  };
}

export interface Table {
  name: string;
  columns: Column[];
}

export interface DatabaseSchema {
  tables: Table[];
}

export interface ApiEndpoint {
  path: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  authRequired: boolean;
  rolesAllowed: string[];
  requestBody?: Record<string, { type: string; required?: boolean }>;
  response: {
    type: 'OBJECT' | 'ARRAY';
    items?: { ref: string };
    ref?: string;
    fields?: Record<string, { type: string }>;
  };
}

export interface ApiSchema {
  endpoints: ApiEndpoint[];
}

export interface UiSection {
  title: string;
  type: 'HERO' | 'STATS_GRID' | 'DATA_TABLE' | 'CHART' | 'FORM';
  props: {
    title?: string;
    subtitle?: string;
    metrics?: Array<{ label: string; value: string; icon: string }>;
    entity?: string;
    apiEndpoint?: string;
    allowCreate?: boolean;
    allowDelete?: boolean;
    fields?: string[];
    chartType?: 'BAR' | 'LINE' | 'DONUT';
    dataKey?: string;
  };
}

export interface UiPage {
  name: string;
  route: string;
  access: string[];
  sections: UiSection[];
}

export interface UiSchema {
  layout: {
    sidebar: string[];
    header: boolean;
  };
  pages: UiPage[];
}

export interface AuthSchema {
  roles: string[];
  permissions: Record<string, string[]>;
  defaultRole: string;
}

export interface AppConfig {
  appName: string;
  description: string;
  version: string;
  auth: AuthSchema;
  database: DatabaseSchema;
  api: ApiSchema;
  ui: UiSchema;
}

export type PipelineStage = 'INTENT' | 'DESIGN' | 'SCHEMA' | 'REFINEMENT' | 'VALIDATION';

export interface StageLog {
  stage: PipelineStage;
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'REPAIRED';
  message: string;
  timestamp: string;
  data?: any;
}

export interface ValidationError {
  type: 'SYNTAX' | 'SCHEMA' | 'CONSISTENCY' | 'LOGICAL';
  path: string;
  message: string;
  severity: 'WARNING' | 'ERROR';
}

export interface CompileResult {
  config: AppConfig | null;
  logs: StageLog[];
  errors: ValidationError[];
  success: boolean;
  latencyMs: number;
  retries: number;
  cost: number; // in USD
}
