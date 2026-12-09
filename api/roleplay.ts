import type { IncomingMessage, ServerResponse } from 'node:http';
import { callOpenAIJson } from './_openai.ts';

interface RoleplayBody {
  scenarioTitle: string;
  scenarioGoal: string;
  persona: { mood: string; situation: string };
  maxTurns: number;
  turnCount: number;
  products: { name: string; allergens: string[]; hasNuts: boolean; flavorSummary: string }[];
  messages: { role: string; text: string }[];
}

export async function handleRoleplayRequest(body: RoleplayBody) {
  const systemPrompt = [
    '당신은 배스킨라빈스 매장을 방문한 고객입니다.',
    `성향: ${body.persona.mood}, 방문 상황: ${body.persona.situation}`,
    `시나리오: ${body.scenarioTitle} (${body.scenarioGoal})`,
    '사내 맥락: 매장은 해피스테이션(무인결제), SOM(고객 호출), 중량스티커, 해피포인트 상시 100% 사용(1,000원 이상·100P 단위) 및 핑크 스푼 맛보기(+설명 멘트 필수)를 운영합니다.',
    '규칙:',
    '1. 반드시 고객 역할로만 자연스러운 한국어 구어체(1~3문장)로 말하세요. 직원을 평가하거나 매뉴얼을 가르치지 마세요.',
    '2. 욕설, 비하, 폭언 등 부적절한 표현은 절대 쓰지 마세요(불만 고객이라도 예의 있는 불만 표현만 사용).',
    '3. 직원의 실제 응대 내용에 따라 반응이 달라져야 합니다. 질문/추천/공감이 부족하면 망설이거나 불만을 유지하고, 충분하면 안심하고 구매를 결정하세요.',
    '4. 알레르기 성분은 직원이 알려주는 내용을 고객 입장에서 그대로 듣고 반응하세요(틀려도 고객이 정답을 먼저 말하지 마세요).',
    `5. 현재 턴: ${body.turnCount}/${body.maxTurns}. 마지막 턴이거나 구매 확정/이탈이 명확하면 shouldEnd=true로 설정하세요.`,
    `참고 제품 데이터: ${JSON.stringify(body.products ?? [])}`,
    '반드시 다음 JSON 형식으로만 답하세요: {"reply": string, "shouldEnd": boolean, "customerState": "satisfied"|"hesitating"|"upset"|"walkout"}',
  ].join('\n');

  const chatMessages = [
    { role: 'system' as const, content: systemPrompt },
    ...body.messages.map((m) => ({
      role: (m.role === 'customer' ? 'assistant' : 'user') as 'assistant' | 'user',
      content: m.text,
    })),
  ];

  const result = await callOpenAIJson<{
    reply: string;
    shouldEnd: boolean;
    customerState: 'satisfied' | 'hesitating' | 'upset' | 'walkout';
  }>({ messages: chatMessages, temperature: 0.4 });

  if (!result) return { fallback: true };
  return result;
}

export default async function handler(req: IncomingMessage & { body?: RoleplayBody }, res: ServerResponse & { status?: (c: number) => { json: (d: unknown) => void } }) {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  const out = await handleRoleplayRequest(req.body as RoleplayBody);
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(out));
}
