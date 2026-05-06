export interface ApiResponse {
  status: string;
  message?: string;
  [key: string]: unknown;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
}

export interface ApiErrorBody {
  detail: string;
}
