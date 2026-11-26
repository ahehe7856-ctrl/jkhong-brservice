export type RankId = 'partner' | 'newbie' | 'junior' | 'senior';

export interface RankMeta {
  id: RankId;
  name: string;
  subtitle: string;
  competencyLevel: string;
  learningTopic: string;
  description: string;
  color: string;
  badgeBg: string;
}

export interface ProductItem {
  id: string;
  name: string;
  englishName: string;
  category: 'signature' | 'seasonal' | 'sorbet';
  flavorSummary: string;
  brandStory: string;
  allergens: string[];
  hasNuts: boolean;
  nutDetail?: string;
  recommendedFor: string[];
}

export interface PackageInfo {
  name: string;
  scoops: string;
  priceRange: string;
  dryIceTip: string;
}

export interface RubricDimension {
  id: string;
  name: string;
  description: string;
  anchors: {
    score4: string;
    score3: string;
    score2: string;
    score1: string;
  };
}

export interface RankRubric {
  rankId: RankId;
  scoringType: 'step-check' | 'scale-1-4';
  safetyRule?: string;
  dimensions: RubricDimension[];
}

export interface SequenceStep {
  id: string;
  label: string;
  detail: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  isAllergenCritical?: boolean;
}

export interface BranchChoice {
  id: string;
  text: string;
  nextNodeId: string;
  qualityTag: 'good' | 'average' | 'poor';
  customerReaction: string;
  coachNote: string;
}

export interface BranchNode {
  id: string;
  customerLine: string;
  situationNote: string;
  isTerminal?: boolean;
  outcomeType?: 'positive' | 'neutral' | 'negative';
  choices?: BranchChoice[];
}

export interface CoachingCase {
  context: string;
  promotionNote?: string;
  dialogue: { speaker: string; text: string }[];
  issueSummary: string;
  coachingTips: string[];
}

export interface RoleplayConfig {
  scenarioGoal: string;
  maxTurns: number;
  initialCustomerMessageHint: string;
  hintLine: string;
  focusProductIds: string[];
  safetyCheckAllergen?: boolean;
  evaluationFocus: string[];
}

export interface Scenario {
  id: string;
  rankId: RankId;
  title: string;
  summary: string;
  estimatedMinutes: number;
  mode: 'sequence' | 'quiz-roleplay' | 'branch-roleplay' | 'coaching';
  isCustomVoc?: boolean;
  vocSourceSummary?: string;
  // Partner
  sequenceSteps?: SequenceStep[];
  // Newbie
  quizQuestions?: QuizQuestion[];
  // Junior
  branchStartId?: string;
  branchNodes?: Record<string, BranchNode>;
  // Senior
  coachingCase?: CoachingCase;
  // Roleplay (Newbie & Junior, or custom VOC)
  roleplay?: RoleplayConfig;
}

export type PersonaMood = '급함' | '망설임' | '불만';
export type PersonaSituation = '가족 방문' | '선물 구매' | '혼자 방문' | '직장 동료 간식';

export interface CustomerPersona {
  mood: PersonaMood;
  situation: PersonaSituation;
  customerName: string;
  profileSummary: string;
}

export interface ChatMessage {
  id: string;
  role: 'customer' | 'employee' | 'system';
  text: string;
  timestamp: string;
}

export interface DimensionScore {
  dimensionId: string;
  dimensionName: string;
  score: number; // 1~4
  comment: string;
}

export interface FeedbackReport {
  id: string;
  scenarioId: string;
  scenarioTitle: string;
  rankId: RankId;
  totalScore: number; // 0~100
  relearningRequired: boolean;
  relearningReason?: string;
  dimensionScores: DimensionScore[];
  strengths: string[];
  missedPoints: string[];
  missedCriteriaTags: string[];
  betterExamples: string[];
  quotedEvidence: { speaker: string; quote: string; note: string }[];
  aiMode: 'openai' | 'local-demo';
  createdAt: string;
}

export interface DiagnosticQuestion {
  id: string;
  rankFocus: RankId;
  dimension: string;
  situation: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface DiagnosticResult {
  type: 'pre' | 'post';
  score: number; // 0~100
  correctCount: number;
  totalCount: number;
  completedAt: string;
  answers: number[];
}

export interface SurveyResponse {
  id: string;
  scenarioId: string;
  satisfaction: number; // 1~5
  applyIntent: number; // 1~5
  reuseIntent: number; // 1~5
  comment: string;
  createdAt: string;
}

export interface SessionRecord {
  id: string;
  scenarioId: string;
  scenarioTitle: string;
  rankId: RankId;
  score: number;
  relearningRequired: boolean;
  missedCriteriaTags: string[];
  completedAt: string;
  feedback: FeedbackReport;
}

export interface UserProfile {
  nameOrId: string;
  rankId: RankId;
  createdAt: string;
}

export type AppScreen =
  | 'login'
  | 'home'
  | 'diagnostic'
  | 'partner-sequence'
  | 'newbie-quiz'
  | 'junior-branch'
  | 'senior-coaching'
  | 'roleplay'
  | 'feedback'
  | 'survey-history'
  | 'educator-tools';
