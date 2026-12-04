export interface DatabaseInfo {
  name: string;
  version: string;
  serverTime: string;
  startedAt: string;
}

export interface HealthResponse {
  status: string;
  database: DatabaseInfo;
}
