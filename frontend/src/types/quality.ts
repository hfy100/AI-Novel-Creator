export interface QualityMetrics {
  quality_score: number;
  rating: string;
  ttr: number;
  avg_sentence_length: number;
  dialogue_ratio: number;
  paragraph_count: number;
  issues: QualityIssue[];
}

export interface QualityIssue {
  type: string;
  severity: 'warning' | 'error' | 'info';
  message?: string;
}
