import { PRODUCTS, RUBRICS, SERVICE_STANDARDS } from '../data/catalog';
import type {
  ChatMessage,
  CustomerPersona,
  FeedbackReport,
  RankId,
  Scenario,
} from '../types';
import {
  convertLocalVocToScenario,
  evaluateLocalSession,
  generateLocalCustomerReply,
  maskPotentialPii,
  type LocalRoleplayReply,
} from './localAiEngine';
import { getRemainingDailyAiCalls, incrementDailyAiCalls } from './storage';

export interface RoleplayResponse extends LocalRoleplayReply {
  aiMode: 'openai' | 'local-demo';
  remainingCalls: number;
}

/**
 * Calls serverless /api/roleplay (no employee PII sent). Falls back cleanly to local-demo engine.
 */
export async function fetchCustomerRoleplayReply(params: {
  scenario: Scenario;
  persona: CustomerPersona;
  messages: ChatMessage[];
  turnCount: number;
}): Promise<RoleplayResponse> {
  const remaining = getRemainingDailyAiCalls();
  if (remaining <= 0) {
    const local = generateLocalCustomerReply(
      params.scenario,
      params.persona,
      params.messages,
      params.turnCount
    );
    return { ...local, aiMode: 'local-demo', remainingCalls: 0 };
  }

  try {
    const res = await fetch('/api/roleplay', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        scenarioTitle: params.scenario.title,
        scenarioGoal: params.scenario.roleplay?.scenarioGoal ?? params.scenario.summary,
        persona: {
          mood: params.persona.mood,
          situation: params.persona.situation,
        },
        maxTurns: params.scenario.roleplay?.maxTurns ?? 5,
        turnCount: params.turnCount,
        products: PRODUCTS.filter((p) =>
          params.scenario.roleplay?.focusProductIds?.includes(p.id)
        ),
        messages: params.messages.map((m) => ({ role: m.role, text: m.text })),
      }),
    });

    if (res.ok) {
      const data = (await res.json()) as {
        fallback?: boolean;
        reply?: string;
        shouldEnd?: boolean;
        customerState?: 'satisfied' | 'hesitating' | 'upset' | 'walkout';
      };
      if (!data.fallback && data.reply) {
        const nextRemaining = incrementDailyAiCalls();
        return {
          reply: data.reply,
          shouldEnd: Boolean(data.shouldEnd),
          customerState: data.customerState ?? 'hesitating',
          aiMode: 'openai',
          remainingCalls: nextRemaining,
        };
      }
    }
  } catch {
    // Graceful fallback when running static build without serverless backend
  }

  const nextRemaining = incrementDailyAiCalls();
  const local = generateLocalCustomerReply(
    params.scenario,
    params.persona,
    params.messages,
    params.turnCount
  );
  return { ...local, aiMode: 'local-demo', remainingCalls: nextRemaining };
}

/**
 * Calls serverless /api/evaluate for rubric-based feedback. Falls back to local rubric evaluator.
 */
export async function fetchSessionEvaluation(params: {
  scenario: Scenario;
  messages: ChatMessage[];
  coachingInput?: string;
  persona?: CustomerPersona;
  forceLocal?: boolean;
}): Promise<FeedbackReport> {
  const remaining = getRemainingDailyAiCalls();
  if (params.forceLocal || remaining <= 0) {
    return evaluateLocalSession(params);
  }

  try {
    const rubric = RUBRICS[params.scenario.rankId];
    const res = await fetch('/api/evaluate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        scenarioId: params.scenario.id,
        scenarioTitle: params.scenario.title,
        rankId: params.scenario.rankId,
        mode: params.scenario.mode,
        safetyCheckAllergen: Boolean(params.scenario.roleplay?.safetyCheckAllergen),
        rubric,
        products: PRODUCTS,
        serviceStandards: SERVICE_STANDARDS,
        coachingCase: params.scenario.coachingCase,
        coachingInput: params.coachingInput,
        messages: params.messages.map((m) => ({ role: m.role, text: m.text })),
      }),
    });

    if (res.ok) {
      const data = (await res.json()) as {
        fallback?: boolean;
        report?: Omit<FeedbackReport, 'id' | 'aiMode' | 'createdAt'>;
      };
      if (!data.fallback && data.report) {
        incrementDailyAiCalls();
        return {
          ...data.report,
          id: `fb-${Date.now()}`,
          aiMode: 'openai',
          createdAt: new Date().toISOString(),
        };
      }
    }
  } catch {
    // Graceful fallback
  }

  incrementDailyAiCalls();
  return evaluateLocalSession(params);
}

/**
 * Converts a virtual VOC case into a structured practice scenario.
 */
export async function convertVocToScenario(params: {
  vocText: string;
  targetRank?: RankId;
}): Promise<{ scenario: Scenario; maskedCount: number; aiMode: 'openai' | 'local-demo' }> {
  const { maskedText, maskedCount } = maskPotentialPii(params.vocText.trim());

  try {
    const res = await fetch('/api/voc-convert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        vocText: maskedText,
        targetRank: params.targetRank,
      }),
    });

    if (res.ok) {
      const data = (await res.json()) as {
        fallback?: boolean;
        scenario?: Scenario;
      };
      if (!data.fallback && data.scenario) {
        incrementDailyAiCalls();
        return { scenario: data.scenario, maskedCount, aiMode: 'openai' };
      }
    }
  } catch {
    // Graceful fallback
  }

  const localResult = convertLocalVocToScenario({
    vocText: maskedText,
    targetRank: params.targetRank,
  });
  return {
    scenario: localResult.scenario,
    maskedCount: Math.max(maskedCount, localResult.maskedCount),
    aiMode: 'local-demo',
  };
}

