import type {
  DiagnosticResult,
  RankId,
  Scenario,
  SessionRecord,
  SurveyResponse,
  UserProfile,
} from '../types';

const KEYS = {
  USER: 'br_slu_user_v1',
  SESSIONS: 'br_slu_sessions_v1',
  DIAGNOSTICS: 'br_slu_diagnostics_v1',
  SURVEYS: 'br_slu_surveys_v1',
  CUSTOM_SCENARIOS: 'br_slu_custom_scenarios_v1',
  DAILY_QUOTA: 'br_slu_daily_quota_v1',
  QUALITY_LOGS: 'br_slu_quality_logs_v1',
} as const;

export const MAX_DAILY_AI_CALLS = 30;

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadUserProfile(): UserProfile | null {
  return safeParse<UserProfile | null>(localStorage.getItem(KEYS.USER), null);
}

export function saveUserProfile(user: UserProfile): void {
  localStorage.setItem(KEYS.USER, JSON.stringify(user));
}

export function clearUserProfile(): void {
  localStorage.removeItem(KEYS.USER);
}

export function loadSessions(): SessionRecord[] {
  return safeParse<SessionRecord[]>(localStorage.getItem(KEYS.SESSIONS), []);
}

export function appendSession(session: SessionRecord): SessionRecord[] {
  const existing = loadSessions();
  const next = [session, ...existing].slice(0, 100);
  localStorage.setItem(KEYS.SESSIONS, JSON.stringify(next));
  return next;
}

export function loadDiagnostics(): Record<RankId, { pre?: DiagnosticResult; post?: DiagnosticResult }> {
  return safeParse<Record<RankId, { pre?: DiagnosticResult; post?: DiagnosticResult }>>(
    localStorage.getItem(KEYS.DIAGNOSTICS),
    { partner: {}, newbie: {}, junior: {}, senior: {} }
  );
}

export function saveDiagnostic(rankId: RankId, result: DiagnosticResult): void {
  const all = loadDiagnostics();
  const rankEntry = all[rankId] ?? {};
  if (result.type === 'pre') {
    rankEntry.pre = result;
  } else {
    rankEntry.post = result;
  }
  all[rankId] = rankEntry;
  localStorage.setItem(KEYS.DIAGNOSTICS, JSON.stringify(all));
}

export function loadSurveys(): SurveyResponse[] {
  return safeParse<SurveyResponse[]>(localStorage.getItem(KEYS.SURVEYS), []);
}

export function appendSurvey(survey: SurveyResponse): SurveyResponse[] {
  const existing = loadSurveys();
  const next = [survey, ...existing].slice(0, 100);
  localStorage.setItem(KEYS.SURVEYS, JSON.stringify(next));
  return next;
}

export function loadCustomScenarios(): Scenario[] {
  return safeParse<Scenario[]>(localStorage.getItem(KEYS.CUSTOM_SCENARIOS), []);
}

export function saveCustomScenario(scenario: Scenario): Scenario[] {
  const existing = loadCustomScenarios();
  const next = [scenario, ...existing.filter((s) => s.id !== scenario.id)];
  localStorage.setItem(KEYS.CUSTOM_SCENARIOS, JSON.stringify(next));
  return next;
}

export function deleteCustomScenario(id: string): Scenario[] {
  const existing = loadCustomScenarios();
  const next = existing.filter((s) => s.id !== id);
  localStorage.setItem(KEYS.CUSTOM_SCENARIOS, JSON.stringify(next));
  return next;
}

function getTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

export function getRemainingDailyAiCalls(): number {
  const today = getTodayKey();
  const data = safeParse<{ date: string; count: number }>(
    localStorage.getItem(KEYS.DAILY_QUOTA),
    { date: today, count: 0 }
  );
  if (data.date !== today) return MAX_DAILY_AI_CALLS;
  return Math.max(0, MAX_DAILY_AI_CALLS - data.count);
}

export function incrementDailyAiCalls(): number {
  const today = getTodayKey();
  const data = safeParse<{ date: string; count: number }>(
    localStorage.getItem(KEYS.DAILY_QUOTA),
    { date: today, count: 0 }
  );
  const nextCount = data.date === today ? data.count + 1 : 1;
  localStorage.setItem(KEYS.DAILY_QUOTA, JSON.stringify({ date: today, count: nextCount }));
  return Math.max(0, MAX_DAILY_AI_CALLS - nextCount);
}

export function saveQualityTestLog(logJson: string): void {
  localStorage.setItem(KEYS.QUALITY_LOGS, logJson);
}

export function loadQualityTestLog(): string | null {
  return localStorage.getItem(KEYS.QUALITY_LOGS);
}

export function resetAllLearningData(): void {
  localStorage.removeItem(KEYS.SESSIONS);
  localStorage.removeItem(KEYS.DIAGNOSTICS);
  localStorage.removeItem(KEYS.SURVEYS);
  localStorage.removeItem(KEYS.CUSTOM_SCENARIOS);
  localStorage.removeItem(KEYS.DAILY_QUOTA);
}

