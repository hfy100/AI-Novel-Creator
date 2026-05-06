export interface HealthResponse {
  status: 'healthy' | 'unhealthy' | 'error';
  api_configured: boolean;
  message?: string;
}
