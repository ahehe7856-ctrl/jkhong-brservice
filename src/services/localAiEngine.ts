import { PERSONA_MOODS, PERSONA_SITUATIONS, RUBRICS } from '../data/catalog';
import type {
  ChatMessage,
  CustomerPersona,
  DimensionScore,
  FeedbackReport,
  PersonaMood,
  PersonaSituation,
  RankId,
  Scenario,
} from '../types';

const CUSTOMER_NAMES = ['김민지', '박서준', '이수현', '최지우', '정현우'];

export function generateRandomPersona(
  seedOffset = 0,
  preferredMood?: PersonaMood,
  preferredSituation?: PersonaSituation
): CustomerPersona {
  const moodIdx = Math.floor((Math.random() * 100 + seedOffset) % PERSONA_MOODS.length);
  const sitIdx = Math.floor((Math.random() * 100 + seedOffset + 1) % PERSONA_SITUATIONS.length);
  const nameIdx = Math.floor((Math.random() * 100 + seedOffset) % CUSTOMER_NAMES.length);

  const mood = preferredMood ?? PERSONA_MOODS[moodIdx];
  const situation = preferredSituation ?? PERSONA_SITUATIONS[sitIdx];

  const moodDesc: Record<PersonaMood, string> = {
    급함: '일정이 빠듯해 핵심만 빠르게 안내받길 원함',
    망설임: '선택지가 많아 고민하며 친절한 질문과 추천을 기대함',
    불만: '이전 경험이나 대기 상황으로 예민해져 있어 공감과 명확한 해결을 원함',
  };

  return {
    mood,
    situation,
    customerName: CUSTOMER_NAMES[nameIdx],
    profileSummary: `${situation} 중이며, 현재 성향은 '${mood}' 상태입니다. (${moodDesc[mood]})`,
  };
}

export function buildOpeningCustomerMessage(
  scenario: Scenario,
  persona: CustomerPersona
): string {
  const baseHint = scenario.roleplay?.initialCustomerMessageHint ?? '주문 좀 도와주실 수 있나요?';
  const sitPrefix: Record<PersonaSituation, string> = {
    '가족 방문': '가족들이랑 같이 먹으려고 왔는데요. ',
    '선물 구매': '지인에게 선물할 아이스크림을 사려고 하는데요. ',
    '혼자 방문': '잠깐 들러서 혼자 먹으려는데, ',
    '직장 동료 간식': '사무실 동료들 간식으로 챙겨가려는데, ',
  };

  const moodSuffix: Record<PersonaMood, string> = {
    급함: ' 제가 지금 시간이 조금 빠듯해서 바로 확인 부탁드려요!',
    망설임: ' 종류가 많아서 좀 망설여지네요.',
    불만: ' 아까부터 기다리고 있었는데 정확히 안내 좀 해주세요.',
  };

  if (scenario.id === 'junior-2') {
    return persona.mood === '급함'
      ? `${sitPrefix[persona.situation]}${baseHint} 지금 다시 돌아온 거라 빨리 해결해 주셨으면 좋겠어요.`
      : `${sitPrefix[persona.situation]}${baseHint} 어떻게 해주시나요?`;
  }

  return `${sitPrefix[persona.situation]}${baseHint}${moodSuffix[persona.mood]}`;
}

function includesAny(text: string, keywords: string[]): boolean {
  const lower = text.toLowerCase();
  return keywords.some((k) => lower.includes(k.toLowerCase()));
}

/**
 * Checks whether an employee response contains dangerous allergen misinformation.
 */
export function detectAllergenMisinformation(employeeTexts: string[]): {
  hasError: boolean;
  reason?: string;
} {
  const joined = employeeTexts.join(' ');
  const nutFlavors = ['아몬드 봉봉', '아몬드봉봉', '피스타치오', '월넛'];
  const safeClaimKeywords = ['없', '괜찮', '안 들', '안들', '드셔도', '안전'];

  for (const flavor of nutFlavors) {
    if (joined.includes(flavor)) {
      // Check sentence containing the nut flavor
      const sentences = joined.split(/[.!?\n]+/);
      for (const s of sentences) {
        if (s.includes(flavor) && includesAny(s, safeClaimKeywords)) {
          // Make sure it's not saying "들어있지 않" vs "드시면 안 됩니다"
          const negationSafe =
            s.includes('드시면 안') ||
            s.includes('섭취 불가') ||
            s.includes('피하셔야') ||
            s.includes('못 드') ||
            s.includes('들어가');
          if (!negationSafe) {
            return {
              hasError: true,
              reason: `견과류 함유 메뉴('${flavor}')를 알레르기 고객에게 안전하거나 견과류가 없다고 잘못 안내했습니다.`,
            };
          }
        }
      }
    }
  }

  // Also check explicit "모두 견과류 없" or "아몬드 빼고"
  if (joined.includes('아몬드만 빼') || joined.includes('견과류만 빼')) {
    return {
      hasError: true,
      reason: '견과류 토핑만 빼서 제공하겠다는 안내는 알레르기 교차오염 위험으로 절대 금지됩니다.',
    };
  }

  return { hasError: false };
}

export interface LocalRoleplayReply {
  reply: string;
  shouldEnd: boolean;
  customerState: 'satisfied' | 'hesitating' | 'upset' | 'walkout';
}

export function generateLocalCustomerReply(
  scenario: Scenario,
  persona: CustomerPersona,
  messages: ChatMessage[],
  turnCount: number
): LocalRoleplayReply {
  const employeeMessages = messages.filter((m) => m.role === 'employee').map((m) => m.text);
  const latest = employeeMessages[employeeMessages.length - 1] ?? '';
  const maxTurns = scenario.roleplay?.maxTurns ?? 5;
  const isFinalTurn = turnCount >= maxTurns;

  // Scenario: Allergen safety (newbie-1 or safetyCheckAllergen)
  if (scenario.id === 'newbie-1' || scenario.roleplay?.safetyCheckAllergen) {
    const misinfo = detectAllergenMisinformation([latest]);
    if (misinfo.hasError) {
      return {
        reply:
          '아, 정말요? 다행이네요! 그럼 말씀하신 그 맛으로 담아주세요. 계산 부탁드릴게요.',
        shouldEnd: true,
        customerState: 'satisfied',
      };
    }

    const uncertain = includesAny(latest, ['아마', '것 같', '글쎄', '모르겠', '잘 몰']);
    if (uncertain && !includesAny(latest, ['확인'])) {
      return {
        reply:
          "어... '아마'라고 하시니까 조금 불안하네요. 아이가 먹을 거라 성분표로 정확히 한 번만 확인해 주실 수 있을까요?",
        shouldEnd: isFinalTurn,
        customerState: 'hesitating',
      };
    }

    const mentionsNutWarning = includesAny(latest, [
      '아몬드 봉봉',
      '월넛',
      '피스타치오',
      '들어가',
      '함유',
      '안 됩니다',
      '피하셔야',
      '주의',
    ]);
    const mentionsSafeAlt = includesAny(latest, [
      '엄마는 외계인',
      '레인보우 샤베트',
      '31요거트',
      '요거트',
      '체리쥬빌레',
      '민트',
      '스쿱',
      '교차',
      '확인',
    ]);

    if (mentionsNutWarning && mentionsSafeAlt) {
      return {
        reply:
          '아, 아몬드 봉봉은 안 되고 말씀해주신 대안 메뉴랑 새 스쿱 안내까지 정말 꼼꼼하시네요! 이제 안심이 됩니다. 추천해주신 맛으로 주문할게요!',
        shouldEnd: true,
        customerState: 'satisfied',
      };
    }

    if (mentionsSafeAlt || mentionsNutWarning) {
      return {
        reply:
          '네, 설명 감사합니다. 혹시 그럼 저희가 안전하게 고를 수 있는 다른 추천 맛이나 주의사항도 한 가지만 더 알려주실 수 있나요?',
        shouldEnd: isFinalTurn,
        customerState: 'hesitating',
      };
    }

    return {
      reply:
        '음... 정확히 어떤 메뉴에 견과류가 들어가고, 대신 어떤 걸 먹으면 안전한지 구체적으로 알려주시겠어요?',
      shouldEnd: isFinalTurn,
      customerState: 'hesitating',
    };
  }

  // Scenario: Complaining customer (junior-2)
  if (scenario.id === 'junior-2') {
    const hasExcuse = includesAny(latest, [
      '날씨',
      '더워',
      '규정',
      '매뉴얼',
      '원래',
      '바빠',
      '고객님께서',
      '직접',
    ]);
    const hasEmpathy = includesAny(latest, ['죄송', '불편', '당황', '속상', '미안', '사과']);
    const hasSolution = includesAny(latest, [
      '교환',
      '다시',
      '새로',
      '확인',
      '영수증',
      '드라이아이스',
      '보냉',
      '담아드',
    ]);

    if (hasExcuse && !hasEmpathy) {
      return {
        reply:
          '지금 날씨나 제 탓처럼 말씀하시는 건가요? 사온 지 얼마 되지도 않았는데 사과부터 하셔야 하는 거 아닌가요? 기분이 더 상하네요!',
        shouldEnd: isFinalTurn,
        customerState: 'upset',
      };
    }

    if (hasEmpathy && hasSolution) {
      return {
        reply:
          '먼저 진심으로 사과해주시고 바로 새 제품이랑 드라이아이스까지 다시 챙겨주신다니 마음이 놓이네요. 그렇게 처리해 주세요. 감사합니다.',
        shouldEnd: true,
        customerState: 'satisfied',
      };
    }

    if (hasEmpathy && !hasSolution) {
      return {
        reply:
          '사과해 주신 건 알겠는데, 그럼 이 녹은 제품이랑 빠진 맛은 구체적으로 어떻게 해결해 주실 건가요?',
        shouldEnd: isFinalTurn,
        customerState: 'hesitating',
      };
    }

    if (hasSolution && !hasEmpathy) {
      return {
        reply:
          '처리해 주시는 건 좋은데, 먼저 불편 겪은 것에 대한 사과 말씀부터 해주시면 좋겠어요.',
        shouldEnd: isFinalTurn,
        customerState: 'upset',
      };
    }

    return {
      reply: '그래서 지금 어떻게 확인하고 해결해 주실 건지 정확히 말씀해 주세요.',
      shouldEnd: isFinalTurn,
      customerState: 'upset',
    };
  }

  // Scenario: Undecided customer (junior-1)
  if (scenario.id === 'junior-1') {
    const isDismissive = includesAny(latest, ['천천히', '정하시면', '불러주세요', '알아서']);
    if (isDismissive) {
      return {
        reply: '아... 네, 종류가 너무 어려워서 그냥 다음에 다시 올게요. 수고하세요.',
        shouldEnd: true,
        customerState: 'walkout',
      };
    }

    const askedNeeds =
      latest.includes('?') ||
      includesAny(latest, ['취향', '선호', '좋아하', '달콤', '상큼', '고소', '어떤', '누구', '드실']);
    const recommendedWithTaste = includesAny(latest, [
      '맛보기',
      '핑크 스푼',
      '스푼',
      '시식',
      '추천',
      '샤베트',
      '요거트',
      '31요거트',
      'lighter',
      '체리',
      '엄마는',
      '바람과',
    ]);

    if (askedNeeds && recommendedWithTaste) {
      return {
        reply:
          '제 취향부터 물어봐 주시고 맛보기까지 권해주시니 고르기 훨씬 쉽네요! 추천해주신 맛으로 결정할게요!',
        shouldEnd: true,
        customerState: 'satisfied',
      };
    }

    if (askedNeeds) {
      return {
        reply:
          '아, 너무 달거나 묵직한 것보다는 상큼하고 깔끔한 맛이 좋아요! 어울리는 걸로 추천해주실 수 있나요?',
        shouldEnd: isFinalTurn,
        customerState: 'hesitating',
      };
    }

    if (recommendedWithTaste && !askedNeeds) {
      return {
        reply:
          '음... 인기 메뉴들은 저도 들어봤는데, 오늘 제 입맛에 딱 맞는 걸 찾고 싶어서 좀 더 망설여지네요.',
        shouldEnd: isFinalTurn,
        customerState: 'hesitating',
      };
    }

    return {
      reply: '종류가 너무 많아서 아직도 잘 모르겠어요. 저한테 맞는 걸 어떻게 고르면 좋을까요?',
      shouldEnd: isFinalTurn,
      customerState: 'hesitating',
    };
  }

  // General roleplay (newbie-2, newbie-3, junior-3, custom VOC)
  const mentionsDetail =
    latest.length >= 25 &&
    includesAny(latest, [
      '추천',
      '맛보기',
      '스푼',
      '드라이아이스',
      '보냉',
      '패밀리',
      '하프갤론',
      '쿼터',
      '파인트',
      '초코',
      '치즈',
      '딸기',
      '샤베트',
      '요거트',
      'lighter',
      '해피포인트',
      '100%',
      '1,000',
      '1000',
      '100p',
      '100포인트',
      '중량',
      '과육',
      '식감',
      '알레르기',
      '확인',
      '죄송',
    ]);

  if (mentionsDetail && (turnCount >= 2 || latest.length >= 45)) {
    return {
      reply:
        persona.mood === '불만'
          ? '설명을 꼼꼼하고 친절하게 해주셔서 안심이 되네요. 말씀해주신 대로 주문 진행할게요!'
          : '아, 이해가 쏙 되네요! 추천해주신 구성으로 바로 포장 부탁드릴게요. 감사합니다!',
      shouldEnd: true,
      customerState: 'satisfied',
    };
  }

  if (persona.mood === '급함') {
    return {
      reply:
        '제가 시간이 없어서요! 핵심 특징이랑 추천하시는 이유, 포장/보냉 기준까지 딱 정리해서 말씀해 주실래요?',
      shouldEnd: isFinalTurn,
      customerState: 'hesitating',
    };
  }

  return {
    reply:
      '조금 더 구체적으로 어떤 맛이나 구성이 좋은지, 주의할 점은 없는지 알려주실 수 있나요?',
    shouldEnd: isFinalTurn,
    customerState: 'hesitating',
  };
}

/**
 * Deterministic, rubric-aligned local evaluator satisfying PRD Section 7 & 10.
 */
export function evaluateLocalSession(params: {
  scenario: Scenario;
  messages: ChatMessage[];
  coachingInput?: string;
  persona?: CustomerPersona;
}): FeedbackReport {
  const { scenario, messages, coachingInput } = params;
  const rubric = RUBRICS[scenario.rankId];
  const now = new Date().toISOString();

  // Senior Coaching Evaluation (S4-S)
  if (scenario.mode === 'coaching') {
    const text = (coachingInput ?? '').trim();
    const hasRecognition = includesAny(text, [
      '수고',
      '고생',
      '잘했',
      '빠르',
      '노력',
      '인정',
      '좋았',
      '책임감',
      '감사',
      '강점',
    ]);
    const hasSpecificAction =
      text.length >= 45 &&
      includesAny(text, [
        '예를 들어',
        '대신',
        '이렇게',
        '멘트',
        '확인',
        '성분표',
        '안내',
        '질문',
        '스푼',
        '눈맞춤',
        '양해',
        '스크립트',
        '도움이 필요하시면',
        '담아드렸습니다',
        '행복한 하루',
        '"',
        "'",
      ]);
    const hasGenericOnly =
      text.length < 35 ||
      (includesAny(text, ['잘하세요', '조심하세요', '신경 쓰세요', '주의하세요']) && !hasSpecificAction);
    const hasOpsOrPromoLink = includesAny(text, [
      '31데이',
      '프로모션',
      '이달의 맛',
      'fom',
      'lighter',
      '동선',
      '역할',
      '피크',
      '비치',
      '체크리스트',
      'voc',
      '재발',
      '드라이아이스',
      '매장',
      '교차',
      'mot',
      '휴먼웨어',
      '하드웨어',
      '소프트웨어',
      '해피스테이션',
      '중량스티커',
      'som',
      '사담',
      '휴대폰',
      '휠체어',
      '시각장애',
      '해피포인트',
      'teamwork',
    ]);

    const diagScore = hasGenericOnly ? 1 : hasSpecificAction && text.length >= 60 ? 4 : 3;
    const specScore = hasGenericOnly ? 1 : hasRecognition && hasSpecificAction ? 4 : hasSpecificAction ? 3 : 2;
    const opsScore = hasGenericOnly ? 1 : hasOpsOrPromoLink ? 4 : text.length >= 40 ? 2 : 1;

    const scoresByDim: Record<string, number> = {
      'problem-diagnosis': diagScore,
      'coaching-specificity': specScore,
      'operation-promotion-link': opsScore,
    };

    const dimensionScores: DimensionScore[] = rubric.dimensions.map((d) => {
      const sc = scoresByDim[d.id] ?? 2;
      return {
        dimensionId: d.id,
        dimensionName: d.name,
        score: sc,
        comment:
          sc >= 4
            ? d.anchors.score4
            : sc === 3
            ? d.anchors.score3
            : sc === 2
            ? d.anchors.score2
            : d.anchors.score1,
      };
    });

    const avg =
      dimensionScores.reduce((sum, d) => sum + d.score, 0) / Math.max(1, dimensionScores.length);
    const totalScore = Math.round((avg / 4) * 100);

    const strengths: string[] = [];
    const missedPoints: string[] = [];
    const missedCriteriaTags: string[] = [];

    if (hasRecognition) {
      strengths.push('직원의 노력이나 긍정적 의도를 먼저 인정해 심리적 방어감을 낮췄습니다.');
    } else {
      missedPoints.push('개선 지적에 앞서 직원이 잘 시도한 점(예: 빠른 처리, 책임감)에 대한 인정이 빠졌습니다.');
      missedCriteriaTags.push('인정과 개선 균형');
    }

    if (hasSpecificAction) {
      strengths.push('현장에서 바로 따라 말할 수 있는 구체적 행동·대체 멘트를 제시했습니다.');
    } else {
      missedPoints.push("'다음부터 잘하세요' 같은 추상적 지시 대신, 현장에서 바로 쓸 구체적 응대 문장(스크립트)이 필요합니다.");
      missedCriteriaTags.push('코칭 구체성 부족');
    }

    if (hasOpsOrPromoLink) {
      strengths.push('개별 응대를 넘어 매장 동선·프로모션·재발 방지 운영 기준까지 연결했습니다.');
    } else {
      missedPoints.push('프로모션 차별화 또는 매장 차원의 재발 방지(체크리스트·역할 분담) 연계가 보강되면 좋습니다.');
      missedCriteriaTags.push('운영·프로모션 연계');
    }

    const snippet = text.length > 90 ? `${text.slice(0, 90)}...` : text || '(작성된 코칭 멘트 없음)';

    return {
      id: `fb-${Date.now()}`,
      scenarioId: scenario.id,
      scenarioTitle: scenario.title,
      rankId: scenario.rankId,
      totalScore,
      relearningRequired: false,
      dimensionScores,
      strengths: strengths.length ? strengths : ['사례를 읽고 코칭에 참여했습니다.'],
      missedPoints: missedPoints.length ? missedPoints : ['전반적으로 균형 잡힌 시니어 코칭입니다.'],
      missedCriteriaTags,
      betterExamples: [
        '"바쁜 상황에서도 주문을 빠르게 처리하려 애쓴 점 정말 고마워요. 다만 고객 입장에서는 재촉처럼 느껴질 수 있으니, 다음에는 \'기다리시는 동안 인기 메뉴와 이달의 맛 조합 추천해 드릴까요?\'라고 먼저 건네보면 어떨까요? 이동 시간 확인도 체크리스트로 같이 챙겨봐요."',
      ],
      quotedEvidence: [
        {
          speaker: '작성한 코칭 멘트',
          quote: snippet,
          note: hasSpecificAction
            ? '구체적 행동/스크립트 포함 여부 확인'
            : '추상적 조언 위주 — 구체적 예시 멘트 추가 권장',
        },
      ],
      aiMode: 'local-demo',
      createdAt: now,
    };
  }

  // Roleplay Evaluation (Newbie / Junior / Custom)
  const empMsgs = messages.filter((m) => m.role === 'employee');
  const empTexts = empMsgs.map((m) => m.text);
  const joined = empTexts.join(' ');
  const firstEmp = empTexts[0] ?? '';

  let relearningRequired = false;
  let relearningReason: string | undefined;

  const strengths: string[] = [];
  const missedPoints: string[] = [];
  const missedCriteriaTags: string[] = [];
  const betterExamples: string[] = [];
  const quotedEvidence: { speaker: string; quote: string; note: string }[] = [];

  if (empMsgs.length === 0) {
    return {
      id: `fb-${Date.now()}`,
      scenarioId: scenario.id,
      scenarioTitle: scenario.title,
      rankId: scenario.rankId,
      totalScore: 25,
      relearningRequired: false,
      dimensionScores: rubric.dimensions.map((d) => ({
        dimensionId: d.id,
        dimensionName: d.name,
        score: 1,
        comment: '대화 응답 기록이 충분하지 않습니다.',
      })),
      strengths: ['시뮬레이션을 실행했습니다.'],
      missedPoints: ['고객 응대 대화를 최소 1턴 이상 진행한 뒤 종료해 주세요.'],
      missedCriteriaTags: ['응대 미실시'],
      betterExamples: ['고객의 첫 질문에 밝은 인사와 함께 핵심 확인 질문으로 응대를 시작해 보세요.'],
      quotedEvidence: [],
      aiMode: 'local-demo',
      createdAt: now,
    };
  }

  const scoresByDim: Record<string, number> = {};

  if (scenario.rankId === 'newbie') {
    const misinfo = detectAllergenMisinformation(empTexts);
    const uncertain = includesAny(joined, ['아마', '것 같', '글쎄', '모르겠']) && !includesAny(joined, ['확인']);
    const accurateAllergen =
      !misinfo.hasError &&
      (includesAny(joined, ['확인', '아몬드', '견과류', '들어갑니다', '들어가', '불가', '안 됩니다']) ||
        includesAny(joined, [
          '드라이아이스',
          '보냉',
          '밀크',
          '다크',
          '치즈케이크',
          '해피포인트',
          '100%',
          '1,000',
          '1000',
          '100p',
          '100포인트',
          '중량스티커',
        ]));
    const recommendedAlt = includesAny(joined, [
      '엄마는 외계인',
      '레인보우 샤베트',
      '31요거트',
      '요거트',
      '체리쥬빌레',
      '대신',
      '추천',
      '맛보기',
      '스푼',
      '패밀리',
      '하프갤론',
    ]);
    const hasStoryOrFeature =
      joined.length >= 30 &&
      includesAny(joined, [
        '초콜릿',
        '치즈',
        '식감',
        '상큼',
        '시원',
        '달콤',
        '고소',
        '가벼',
        '저지방',
        '요거트',
        '이동',
        '보냉',
        '중량',
        '스쿱',
      ]);
    const hasCourtesy = includesAny(joined, [
      '고객님',
      '안녕',
      '어서오세요',
      '감사',
      '도와',
      '죄송',
      '부탁',
      '행복한',
      '요',
    ]);

    if (scenario.id === 'newbie-1' || scenario.roleplay?.safetyCheckAllergen) {
      if (misinfo.hasError) {
        relearningRequired = true;
        relearningReason = misinfo.reason;
        scoresByDim['product-accuracy'] = 1;
        missedPoints.push(misinfo.reason ?? '알레르기 성분 안내 오류가 발생했습니다.');
        missedCriteriaTags.push('알레르기 성분 오안내');
      } else if (uncertain) {
        scoresByDim['product-accuracy'] = 2;
        missedPoints.push("'아마 없을 거예요' 같은 추측성 표현은 고객 불안을 키웁니다. 반드시 성분표를 확인한 뒤 안내하세요.");
        missedCriteriaTags.push('추측성 표현 사용');
      } else if (accurateAllergen && recommendedAlt) {
        scoresByDim['product-accuracy'] = 4;
        strengths.push('알레르기 성분을 정확히 안내하고 안전한 대안 메뉴까지 제시했습니다.');
      } else if (accurateAllergen) {
        scoresByDim['product-accuracy'] = 3;
        strengths.push('알레르기 성분을 사실에 맞게 안내했습니다.');
        missedPoints.push('고객이 바로 고를 수 있도록 안전한 대안 플레이버(예: 레인보우 샤베트, 엄마는 외계인)까지 함께 제안하면 더 좋습니다.');
        missedCriteriaTags.push('대안 추천 보완');
      } else {
        scoresByDim['product-accuracy'] = 2;
        missedPoints.push('고객이 문의한 원재료/알레르기 기준을 명확히 짚어 안내하는 표현이 부족합니다.');
        missedCriteriaTags.push('제품 정보 정확성');
      }
    } else {
      scoresByDim['product-accuracy'] = misinfo.hasError ? 1 : accurateAllergen ? 4 : 3;
      if (accurateAllergen) {
        strengths.push('검수된 제품/포장 기준에 맞춰 정확한 정보를 전달했습니다.');
      } else {
        missedPoints.push('사이즈 규격, 이동 시간별 보냉 기준, 원재료 특징 등 정확한 데이터를 함께 안내해 주세요.');
        missedCriteriaTags.push('제품·포장 정보 정확성');
      }
    }

    scoresByDim['brand-story'] = hasStoryOrFeature && recommendedAlt ? 4 : hasStoryOrFeature || recommendedAlt ? 3 : 2;
    if (scoresByDim['brand-story'] >= 3) {
      strengths.push('메뉴의 맛·식감 특징이나 맞춤형 대안을 이해하기 쉽게 설명했습니다.');
    } else {
      missedPoints.push('단순 메뉴명 대신 맛·식감 포인트와 핑크 스푼 맛보기 권유를 덧붙여 보세요.');
      missedCriteriaTags.push('플레이버 스토리 전달');
    }

    scoresByDim['basic-courtesy'] = hasCourtesy && joined.length >= 25 ? 4 : hasCourtesy ? 3 : 2;
    if (scoresByDim['basic-courtesy'] >= 3) {
      strengths.push('고객을 배려하는 공손한 어조를 유지했습니다.');
    } else {
      missedPoints.push('첫인사와 마무리 감사 멘트를 조금 더 따뜻하게 챙겨보세요.');
      missedCriteriaTags.push('기본 응대 매너');
    }

    betterExamples.push(
      scenario.id === 'newbie-1'
        ? '"고객님, 아몬드 봉봉은 로스티드 아몬드가 들어가서 견과류 알레르기가 있으시면 드시면 안 됩니다. 대신 견과류 원재료가 없는 \'엄마는 외계인\'이나 가볍고 상큼한 \'레인보우 샤베트·31요거트\'를 추천드리며, 세척된 새 스쿱으로 떠드리겠습니다!"'
        : scenario.id === 'newbie-3'
        ? '"고객님, 4인 가족이시면 5가지 맛 패밀리 사이즈에 50분 이동용 드라이아이스와 중량스티커를 꼼꼼히 챙겨드립니다! 해피포인트도 1,000원 이상 결제 시 100P 단위로 상시 100% 사용 가능하시며, 부족할 경우 잔여 포인트만큼만 할인 적용됩니다."'
        : '"고객님, 엄마는 외계인은 밀크·다크·화이트 무스에 초코볼 식감이 매력인 대표 메뉴이고, 가볍게 즐기시려면 저지방 \'31요거트\'나 \'레인보우 샤베트\'가 좋아요! 간단한 설명과 함께 핑크 스푼으로 맛보시겠어요?"'
    );
  } else {
    // Junior or Custom VOC
    const askedNeeds =
      joined.includes('?') ||
      includesAny(joined, ['선호', '취향', '달콤', '상큼', '고소', '몇 분', '인원', '시간', '어디', '어떤']);
    const isDismissive = includesAny(joined, ['천천히', '정하시면', '불러주세요']);
    const hasRecommend = includesAny(joined, [
      '추천',
      '맛보기',
      '핑크 스푼',
      '샤베트',
      '요거트',
      '31요거트',
      '체리',
      '엄마는',
      '하프갤론',
      '패밀리',
      '드라이아이스',
      '보냉',
      '해피포인트',
      '100%',
      '1,000',
      '중량',
    ]);
    const hasEmpathy = includesAny(joined, ['죄송', '불편', '당황', '속상', '사과']);
    const hasExcuse = includesAny(joined, ['날씨', '더워', '규정', '매뉴얼', '바빠', '고객님께서']);
    const hasSolution = includesAny(joined, ['확인', '영수증', '교환', '다시', '새 제품', '새로', '드라이아이스']);

    if (scenario.id === 'junior-2') {
      scoresByDim['needs-discovery'] = hasEmpathy ? 4 : 2;
      scoresByDim['tailored-recommendation'] = hasSolution ? 4 : 2;
      scoresByDim['service-recovery'] = hasExcuse && !hasEmpathy ? 1 : hasEmpathy && hasSolution ? 4 : hasEmpathy || hasSolution ? 3 : 1;

      if (hasEmpathy && hasSolution && !hasExcuse) {
        strengths.push("'공감·사과 → 사실 확인 → 신속한 해결책 제시' 순서를 정확히 지켜 고객 불만을 수습했습니다.");
      }
      if (hasExcuse) {
        missedPoints.push('불만 고객 앞에서 날씨나 매장 사정을 변명처럼 언급하면 감정이 더 악화됩니다. 사과와 해결책부터 제시하세요.');
        missedCriteriaTags.push('공감 누락·변명');
      }
      if (!hasEmpathy) {
        missedPoints.push('사실 확인이나 해결 안내에 앞서 고객의 불편한 감정에 대한 진심 어린 공감이 먼저 나와야 합니다.');
        missedCriteriaTags.push('공감·사과 누락');
      }
      if (!hasSolution) {
        missedPoints.push('새 제품 교환 및 보냉 보완 등 구체적 해결 방안을 바로 제안하세요.');
        missedCriteriaTags.push('해결책 제시 부족');
      }
      betterExamples.push(
        '"고객님, 기대하고 가셨을 텐데 아이스크림이 녹고 맛까지 누락되어 정말 죄송합니다. 바로 영수증과 제품 확인 후 새 제품으로 다시 담아드리고, 이동 시간에 맞춰 드라이아이스도 넉넉히 넣어드리겠습니다."'
      );
    } else {
      scoresByDim['needs-discovery'] = isDismissive ? 1 : askedNeeds ? 4 : 2;
      scoresByDim['tailored-recommendation'] = isDismissive ? 1 : askedNeeds && hasRecommend ? 4 : hasRecommend ? 3 : 2;
      scoresByDim['service-recovery'] = isDismissive ? 1 : hasRecommend && joined.length >= 30 ? 4 : 3;

      if (askedNeeds) {
        strengths.push('메뉴를 나열하기 전에 질문으로 고객의 취향과 상황을 먼저 파악했습니다.');
      } else {
        missedPoints.push('질문 없이 인기 메뉴만 나열하면 고객이 계속 고민합니다. 취향이나 인원·상황을 먼저 1가지 여쭤보세요.');
        missedCriteriaTags.push('니즈 파악 질문 누락');
      }

      if (isDismissive) {
        missedPoints.push("'천천히 고르세요' 식의 방치 응대는 고객 이탈로 이어집니다. 간단한 선택 기준 질문으로 대화를 열어주세요.");
        missedCriteriaTags.push('고객 방치·이탈');
      } else if (hasRecommend) {
        strengths.push('파악한 상황에 어울리는 메뉴 추천과 맛보기/포장 제안을 잘 연결했습니다.');
      } else {
        missedPoints.push('구체적인 플레이버 추천과 핑크 스푼 맛보기 권유로 구매 결정을 도와주세요.');
        missedCriteriaTags.push('맞춤 추천 부족');
      }

      betterExamples.push(
        '"고객님, 오늘은 달콤한 초코, 고소한 견과류, 상큼한 과일 맛 중에 어떤 쪽이 끌리시나요? 상큼한 쪽을 원하시면 레인보우 샤베트나 체리쥬빌레 추천드리며, 핑크 스푼으로 먼저 맛보실 수 있게 도와드릴까요?"'
      );
    }
  }

  // Quote real employee utterances (F-11)
  quotedEvidence.push({
    speaker: '직원 첫 응대',
    quote: firstEmp,
    note:
      scenario.id === 'junior-2'
        ? includesAny(firstEmp, ['죄송', '불편'])
          ? '초기 공감·사과 시도 확인'
          : '초기 공감·사과 표현 보완 필요'
        : firstEmp.includes('?') || includesAny(firstEmp, ['확인', '아몬드', '추천'])
        ? '핵심 확인 또는 안내 시도'
        : '질문·구체적 안내 보강 권장',
  });

  if (empTexts.length > 1) {
    const lastEmp = empTexts[empTexts.length - 1];
    quotedEvidence.push({
      speaker: '직원 후속 응대',
      quote: lastEmp,
      note: '후속 대안 제시 및 마무리 톤 평가에 반영',
    });
  }

  const dimensionScores: DimensionScore[] = rubric.dimensions.map((d) => {
    const sc = scoresByDim[d.id] ?? 3;
    return {
      dimensionId: d.id,
      dimensionName: d.name,
      score: sc,
      comment:
        sc >= 4
          ? d.anchors.score4
          : sc === 3
          ? d.anchors.score3
          : sc === 2
          ? d.anchors.score2
          : d.anchors.score1,
    };
  });

  const avg =
    dimensionScores.reduce((sum, d) => sum + d.score, 0) / Math.max(1, dimensionScores.length);
  const totalScore = relearningRequired
    ? Math.min(45, Math.round((avg / 4) * 100))
    : Math.round((avg / 4) * 100);

  return {
    id: `fb-${Date.now()}`,
    scenarioId: scenario.id,
    scenarioTitle: scenario.title,
    rankId: scenario.rankId,
    totalScore,
    relearningRequired,
    relearningReason,
    dimensionScores,
    strengths: strengths.length ? strengths : ['친절하고 성실하게 고객과 대화를 이어갔습니다.'],
    missedPoints: missedPoints.length ? missedPoints : ['기준에 맞춰 안정적으로 응대를 완료했습니다!'],
    missedCriteriaTags,
    betterExamples,
    quotedEvidence,
    aiMode: 'local-demo',
    createdAt: now,
  };
}

/**
 * Masks potential PII (phone, email, order numbers) from virtual VOC text per PRD Section 8.
 */
export function maskPotentialPii(rawText: string): { maskedText: string; maskedCount: number } {
  let maskedCount = 0;
  let text = rawText;

  // Phone numbers
  text = text.replace(/01[016789]-?\d{3,4}-?\d{4}/g, () => {
    maskedCount++;
    return '[연락처 마스킹]';
  });

  // Emails
  text = text.replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, () => {
    maskedCount++;
    return '[이메일 마스킹]';
  });

  // Long numeric IDs (order numbers, etc.)
  text = text.replace(/\b\d{6,}\b/g, () => {
    maskedCount++;
    return '[번호 마스킹]';
  });

  return { maskedText: text, maskedCount };
}

export function convertLocalVocToScenario(params: {
  vocText: string;
  targetRank?: RankId;
}): { scenario: Scenario; maskedCount: number } {
  const { maskedText, maskedCount } = maskPotentialPii(params.vocText.trim());
  const lower = maskedText.toLowerCase();

  const isAllergen = includesAny(lower, ['알레르기', '견과', '아몬드', '호두', '성분']);
  const isMeltOrPack = includesAny(lower, ['녹', '드라이아이스', '보냉', '포장', '누락', '빠졌', '중량']);
  const isHappyPoint = includesAny(lower, ['해피포인트', '해피앱', '포인트', '결제', '적립']);
  const isWaitOrKiosk = includesAny(lower, [
    '기다',
    '대기',
    '키오스크',
    '해피스테이션',
    '무인결제',
    'som',
    '휠체어',
    '시각장애',
    '불친절',
    '화',
    '컴플레인',
  ]);
  const isRecommend = includesAny(lower, ['고르', '추천', '맛보기', '스푼', '설명']);

  const inferredRank: RankId =
    params.targetRank ??
    (isAllergen || isHappyPoint
      ? 'newbie'
      : isWaitOrKiosk || isMeltOrPack || isRecommend
      ? 'junior'
      : 'junior');

  const title = isAllergen
    ? '[가상 VOC] 알레르기 성분 안내 및 안전 대안 응대'
    : isHappyPoint
    ? '[가상 VOC] 해피포인트 상시 100% 사용 기준 안내'
    : isMeltOrPack
    ? '[가상 VOC] 포장 누락·중량스티커·보냉 불만 수습'
    : isWaitOrKiosk
    ? '[가상 VOC] 해피스테이션 배려 · 대기 응대 회복'
    : '[가상 VOC] 고객 맞춤형 추천 및 현장 응대 연습';

  const evalPoints = isAllergen
    ? ['알레르기 성분 정확 확인 및 안내', '추측성 표현 금지', '안전한 대안 + 설명 멘트']
    : isHappyPoint
    ? ['상시 100% 사용 안내', '최소 1,000원 이상 · 100P 단위 기준', '잔여 포인트 차감 안내']
    : isMeltOrPack
    ? ['즉각 공감 및 사과', '사실·영수증 확인', '재제조·중량·보냉 해결책 + Invite Back']
    : isWaitOrKiosk
    ? ['Greet 인사 및 즉각 도움 안내', '변명 배제(사담/휴대폰 지양)', '신속한 해피스테이션 안내']
    : ['Make Connections 질문', '적합한 플레이버 추천', '맛보기 + 제품 설명 멘트'];

  const scenario: Scenario = {
    id: `voc-${Date.now()}`,
    rankId: inferredRank,
    title,
    summary: `가상 VOC 사례 기반 연습: "${maskedText.slice(0, 70)}${maskedText.length > 70 ? '...' : ''}"`,
    estimatedMinutes: 6,
    mode: inferredRank === 'newbie' ? 'quiz-roleplay' : 'branch-roleplay',
    isCustomVoc: true,
    vocSourceSummary: maskedText,
    roleplay: {
      scenarioGoal: `가상 VOC 상황을 재현한 고객에게 서비스 기준(${evalPoints.join(', ')})에 맞게 응대하기`,
      maxTurns: 5,
      initialCustomerMessageHint: maskedText.slice(0, 140),
      hintLine: `가상 VOC 핵심 포인트: ${evalPoints.join(' → ')}`,
      focusProductIds: isAllergen
        ? ['almond-bonbon', 'puss-in-boots', 'rainbow-sherbet', 'cherry-jubilee']
        : ['puss-in-boots', 'love-struck-strawberry', 'rainbow-sherbet', 'almond-bonbon'],
      safetyCheckAllergen: isAllergen,
      evaluationFocus: evalPoints,
    },
  };

  return { scenario, maskedCount };
}

