export type BackendStatus = 'checking' | 'online' | 'offline';

export type TabName =
  | 'Overview'
  | 'QA Scoring'
  | 'Scoring explorer'
  | 'Audience rules'
  | 'Attribute dictionary'
  | 'Methodology';

export interface AttributeDefinition {
  attribute_name: string;
  attribute_family: string;
  definition: string;
  audience_use: string;
  score_interpretation: string;
}

export interface MappingRow {
  question_id: string;
  answer_id: string;
  question: string;
  answer: string;
  attribute_family: string;
  attribute_name: string;
  score: number;
  direction: 'Positive' | 'Negative' | 'Neutral' | string;
  confidence_score: number;
  specificity_score: number;
  journey_stage: string;
  next_best_action: string;
  rationale: string;
  model_version?: string;
}

export interface QaScoringRow {
  question_id: string;
  answer_id: string;
  question: string;
  answer: string;
  journey_stage: string;
  next_best_action: string;
  confidence_score: number;
  specificity_score: number;
  [key: string]: string | number | null | undefined;
}

export interface AudienceRule {
  audience_name: string;
  business_purpose: string;
  rule_1_attribute: string;
  operator_1: string;
  threshold_1: number;
  rule_2_attribute: string;
  operator_2: string;
  threshold_2: number;
  rule_3_attribute: string;
  operator_3: string;
  threshold_3: number;
  recommended_activation: string;
  priority: number;
  [key: string]: string | number;
}

export interface MethodologyItem {
  label: string;
  detail: string;
}

export interface GeneratedData {
  qa_scoring: QaScoringRow[];
  mapping: MappingRow[];
  attributes: AttributeDefinition[];
}

export interface SelectedQaCell {
  answer_id: string;
  question_id: string;
  question: string;
  answer: string;
  attribute: string;
  family: string;
  value: number;
  stage: string;
}
