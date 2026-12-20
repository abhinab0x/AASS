export interface PestPrediction {
  class_id: number;
  pest_name: string;
  confidence: number;
}

export interface PestDetectionResponse {
  prediction: PestPrediction;
  top5: PestPrediction[];
  low_confidence: boolean;
  model: string;
}