import type { IncomingMessage, ServerResponse } from 'node:http';
import { callOpenAIJson } from './_openai.ts';

interface EvaluateBody {
  scenarioId: string;
  scenarioTitle: string;
  rankId: string;
  mode: string;
  safetyCheckAllergen?: boolean;
  rubric: unknown;
  products: unknown;
  serviceStandards?: unknown;
  coachingCase?: unknown;
  coachingInput?: string;
  messages: { role: string; text: string }[];
}

export async function handleEvaluateRequest(body: EvaluateBody) {
  const systemPrompt = [
    '당신은 배스킨라빈스 매장 서비스 교육 코치입니다.',
    '직원 개인정보는 전달되지 않았으며, 오직 제공된 루브릭과 대화/코칭 텍스트만 근거로 공정하고 일관되게 평가하세요.',
    '규칙:',
    '1. 각 차원은 1~4점(정수)으로 채점하고, totalScore(0~100)를 산출하세요.',
    '2. 직원(또는 시니어)이 실제로 입력한 문장을 quotedEvidence에 그대로 인용해 근거를 제시하세요.',
    '3. 알레르기 성분(특히 아몬드 봉봉, 월넛, 피스타치오 아몬드 등 견과류)을 틀리게 안내하거나 안전하다고 잘못 말한 경우, 다른 점수와 무관하게 relearningRequired=true 및 relearningReason을 명시하세요.',
    '4. 제품 정보는 제공된 검수 데이터만 기준으로 판정하고 지어내지 마세요.',
    '5. strengths, missedPoints, missedCriteriaTags, betterExamples(현장에서 바로 쓸 대안 문장)를 구체적으로 작성하세요.',
    '6. 사내 서비스 기준(시그니처 서비스 4단계: Greet→Flavorology→Make Connections→Invite Back, 맛보기 시 제품 설명 필수, 해피포인트 상시 100%·1,000원 이상·100P 단위, 해피스테이션 MOT 6단계·중량스티커/구두안내·SOM·배려응대, MOT 3요소)을 반영해 평가하세요.',
    `평가 대상 루브릭: ${JSON.stringify(body.rubric)}`,
    `검수된 제품 데이터: ${JSON.stringify(body.products)}`,
    body.serviceStandards ? `사내 서비스 기준: ${JSON.stringify(body.serviceStandards)}` : '',
    '반드시 다음 JSON 형식으로만 답하세요:',
    '{"scenarioId": string, "scenarioTitle": string, "rankId": string, "totalScore": number, "relearningRequired": boolean, "relearningReason"?: string, "dimensionScores": [{"dimensionId": string, "dimensionName": string, "score": number, "comment": string}], "strengths": string[], "missedPoints": string[], "missedCriteriaTags": string[], "betterExamples": string[], "quotedEvidence": [{"speaker": string, "quote": string, "note": string}]}',
  ].join('\n');

  const userContent =
    body.mode === 'coaching'
      ? `시나리오: ${body.scenarioTitle} (${body.scenarioId})\n사례: ${JSON.stringify(
          body.coachingCase
        )}\n작성한 코칭 멘트: ${body.coachingInput ?? ''}`
      : `시나리오: ${body.scenarioTitle} (${body.scenarioId})\n대화 기록:\n${body.messages
          .map((m) => `[${m.role === 'customer' ? '고객' : '직원'}] ${m.text}`)
          .join('\n')}`;

  const report = await callOpenAIJson<Record<string, unknown>>({
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userContent },
    ],
    temperature: 0.1,
  });

  if (!report) return { fallback: true };
  return { report };
}

export default async function handler(req: IncomingMessage & { body?: EvaluateBody }, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  const out = await handleEvaluateRequest(req.body as EvaluateBody);
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(out));
}
