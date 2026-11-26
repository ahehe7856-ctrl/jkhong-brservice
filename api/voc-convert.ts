import type { IncomingMessage, ServerResponse } from 'node:http';
import { callOpenAIJson } from './_openai.ts';

interface VocConvertBody {
  vocText: string;
  targetRank?: 'partner' | 'newbie' | 'junior' | 'senior';
}

export async function handleVocConvertRequest(body: VocConvertBody) {
  const systemPrompt = [
    '당신은 배스킨라빈스 서비스 교육 설계자입니다.',
    '교육 담당자가 입력한 가상 VOC 사례를 직원 연습용 롤플레이 시나리오 JSON으로 변환하세요.',
    '개인정보(이름, 연락처, 매장 상세 주소 등)는 절대 포함하지 마세요.',
    '반드시 다음 JSON 형식으로만 답하세요:',
    '{"id": string, "rankId": "newbie"|"junior", "title": string, "summary": string, "estimatedMinutes": number, "mode": "quiz-roleplay"|"branch-roleplay", "isCustomVoc": true, "vocSourceSummary": string, "roleplay": {"scenarioGoal": string, "maxTurns": 5, "initialCustomerMessageHint": string, "hintLine": string, "focusProductIds": string[], "safetyCheckAllergen": boolean, "evaluationFocus": string[]}}',
  ].join('\n');

  const scenario = await callOpenAIJson<Record<string, unknown>>({
    messages: [
      { role: 'system', content: systemPrompt },
      {
        role: 'user',
        content: `가상 VOC 사례: ${body.vocText}\n추천 직급(지정 시 우선): ${body.targetRank ?? '자동 판단'}`,
      },
    ],
    temperature: 0.2,
  });

  if (!scenario) return { fallback: true };
  return { scenario: { ...scenario, id: `voc-${Date.now()}`, isCustomVoc: true } };
}

export default async function handler(req: IncomingMessage & { body?: VocConvertBody }, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  const out = await handleVocConvertRequest(req.body as VocConvertBody);
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(out));
}
