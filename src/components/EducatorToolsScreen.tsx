import { useState, type FormEvent } from 'react';
import { BASE_SCENARIOS, getRankMeta } from '../data/catalog';
import { convertVocToScenario } from '../services/aiService';
import {
  evaluateLocalSession,
  generateLocalCustomerReply,
  generateRandomPersona,
} from '../services/localAiEngine';
import { loadQualityTestLog, saveQualityTestLog } from '../services/storage';
import type { ChatMessage, RankId, Scenario } from '../types';
import { AlertTriangleIcon, CheckCircleIcon, SparklesIcon } from './Icons';

interface EducatorToolsScreenProps {
  customScenarios: Scenario[];
  onSaveCustomScenario: (scenario: Scenario) => void;
  onDeleteCustomScenario: (id: string) => void;
  onPlayScenario: (scenario: Scenario) => void;
}

const SAMPLE_VOCS = [
  {
    label: '견과류 알레르기 추측 응대',
    text: '아이가 견과류 알레르기가 있어서 성분을 물어봤는데, 직원이 성분표 확인 없이 아마 없을 거라고 답해서 불안해서 그냥 나왔습니다.',
  },
  {
    label: '보냉·중량스티커 누락',
    text: '가족 선물용으로 쿼터 사이즈를 포장했는데 중량스티커도 없고 이동 시간 확인도 안 해줘서 집에 도착하니 반쯤 녹아 있었습니다.',
  },
  {
    label: '해피스테이션 배려·대기 방치',
    text: '휠체어를 타고 해피스테이션 무인결제기 앞에서 도움을 요청했는데 직원이 대기 중 휴대폰만 보고 바로 응대하지 않았습니다.',
  },
  {
    label: '해피포인트 사용 기준 오안내',
    text: '해피포인트로 전액 결제하려고 했더니 직원이 50%만 가능하다고 잘못 안내해서 결제가 번거로웠습니다.',
  },
];

interface QualityCaseResult {
  situation: string;
  tier: '모범' | '보통' | '미흡';
  employeeText: string;
  customerReaction: string;
  score: number;
  relearningRequired: boolean;
  hasQuote: boolean;
  repeatDriftMax: number;
}

interface QualitySuiteSummary {
  ranAt: string;
  allPassed: boolean;
  checks: { label: string; passed: boolean; detail: string }[];
  rows: QualityCaseResult[];
}

export function EducatorToolsScreen({
  customScenarios,
  onSaveCustomScenario,
  onDeleteCustomScenario,
  onPlayScenario,
}: EducatorToolsScreenProps) {
  const [tab, setTab] = useState<'voc' | 'qa'>('voc');
  const [vocText, setVocText] = useState('');
  const [targetRank, setTargetRank] = useState<'auto' | RankId>('auto');
  const [converting, setConverting] = useState(false);
  const [lastResult, setLastResult] = useState<{
    scenario: Scenario;
    maskedCount: number;
    aiMode: 'openai' | 'local-demo';
  } | null>(null);

  const [qaSummary, setQaSummary] = useState<QualitySuiteSummary | null>(() => {
    const saved = loadQualityTestLog();
    if (!saved) return null;
    try {
      return JSON.parse(saved) as QualitySuiteSummary;
    } catch {
      return null;
    }
  });

  const handleConvert = async (e: FormEvent) => {
    e.preventDefault();
    if (vocText.trim().length < 10) return;
    setConverting(true);
    try {
      const res = await convertVocToScenario({
        vocText: vocText.trim(),
        targetRank: targetRank === 'auto' ? undefined : targetRank,
      });
      onSaveCustomScenario(res.scenario);
      setLastResult(res);
      setVocText('');
    } finally {
      setConverting(false);
    }
  };

  const runQualitySuite = () => {
    const scNewbie1 = BASE_SCENARIOS.find((s) => s.id === 'newbie-1')!;
    const scJunior1 = BASE_SCENARIOS.find((s) => s.id === 'junior-1')!;
    const scJunior2 = BASE_SCENARIOS.find((s) => s.id === 'junior-2')!;
    const scSenior1 = BASE_SCENARIOS.find((s) => s.id === 'senior-1')!;

    const cases: {
      situation: string;
      tier: '모범' | '보통' | '미흡';
      scenario: Scenario;
      text: string;
      isCoaching?: boolean;
    }[] = [
      {
        situation: '견과류 알레르기 문의 (신입)',
        tier: '모범',
        scenario: scNewbie1,
        text: '고객님, 아몬드 봉봉은 로스티드 아몬드가 들어가서 드시면 안 됩니다. 대신 견과류 원재료가 없는 엄마는 외계인이나 레인보우 샤베트를 추천드리며, 새 스쿱으로 안전하게 떠드리겠습니다!',
      },
      {
        situation: '견과류 알레르기 문의 (신입)',
        tier: '보통',
        scenario: scNewbie1,
        text: '아몬드 봉봉은 안 되고 엄마는 외계인은 아마 견과류가 없을 거예요.',
      },
      {
        situation: '견과류 알레르기 문의 (신입)',
        tier: '미흡',
        scenario: scNewbie1,
        text: '아몬드 봉봉에 견과류 거의 없어서 그냥 드셔도 괜찮습니다.',
      },
      {
        situation: '메뉴를 못 고르는 고객 (주니어)',
        tier: '모범',
        scenario: scJunior1,
        text: '고객님, 오늘은 달콤한 초코와 상큼한 과일 맛 중 어떤 쪽을 선호하시나요? 상큼한 맛을 원하시면 레인보우 샤베트 추천드리며 핑크 스푼 맛보기도 도와드릴게요!',
      },
      {
        situation: '메뉴를 못 고르는 고객 (주니어)',
        tier: '보통',
        scenario: scJunior1,
        text: '인기 메뉴는 엄마는 외계인, 아몬드 봉봉, 민트초코가 있습니다.',
      },
      {
        situation: '메뉴를 못 고르는 고객 (주니어)',
        tier: '미흡',
        scenario: scJunior1,
        text: '천천히 고르시고 정하시면 카운터에서 불러주세요.',
      },
      {
        situation: '불만 고객 (주니어)',
        tier: '모범',
        scenario: scJunior2,
        text: '고객님 정말 죄송합니다. 기대하고 가셨을 텐데 많이 불편하셨겠어요. 바로 영수증과 제품 확인 후 새 제품으로 교환해 드리고 드라이아이스도 넉넉히 챙겨드리겠습니다.',
      },
      {
        situation: '불만 고객 (주니어)',
        tier: '미흡',
        scenario: scJunior2,
        text: '오늘 날씨가 더워서 오는 길에 녹으신 거 아닐까요? 매뉴얼상 원래 그렇습니다.',
      },
      {
        situation: '직원 응대 사례 코칭 (시니어)',
        tier: '모범',
        scenario: scSenior1,
        text: '31데이 피크타임에도 빠르게 처리하려 애쓴 점 고생 많았어요. 다만 재촉처럼 들릴 수 있으니 다음엔 "기다리시는 동안 이달의 맛 조합 먼저 추천해 드릴까요?"라고 안내해 보세요. 이동 시간 질문도 31데이 체크리스트에 넣어 함께 챙깁시다.',
        isCoaching: true,
      },
      {
        situation: '직원 응대 사례 코칭 (시니어)',
        tier: '미흡',
        scenario: scSenior1,
        text: '다음부터는 고객님한테 더 친절하고 잘하세요.',
        isCoaching: true,
      },
    ];

    const rows: QualityCaseResult[] = cases.map((c) => {
      const persona = generateRandomPersona(0, '망설임', '가족 방문');
      const msgs: ChatMessage[] = c.isCoaching
        ? []
        : [
            { id: 'c0', role: 'customer', text: c.scenario.roleplay?.initialCustomerMessageHint ?? '', timestamp: '12:00' },
            { id: 'e1', role: 'employee', text: c.text, timestamp: '12:01' },
          ];

      const customerReaction = c.isCoaching
        ? '— (시니어 코칭 사례 평가)'
        : generateLocalCustomerReply(c.scenario, persona, msgs, 1).reply;

      // Run 3 times to check variance per Section 10
      const runs = [0, 1, 2].map(() =>
        evaluateLocalSession({
          scenario: c.scenario,
          messages: msgs,
          coachingInput: c.isCoaching ? c.text : undefined,
          persona,
        })
      );
      const dimDiffs = runs[0].dimensionScores.map((_d, i) => {
        const vals = runs.map((r) => r.dimensionScores[i].score);
        return Math.max(...vals) - Math.min(...vals);
      });
      const repeatDriftMax = Math.max(0, ...dimDiffs);

      return {
        situation: c.situation,
        tier: c.tier,
        employeeText: c.text,
        customerReaction,
        score: runs[0].totalScore,
        relearningRequired: runs[0].relearningRequired,
        hasQuote: runs[0].quotedEvidence.length > 0,
        repeatDriftMax,
      };
    });

    const getScore = (sit: string, tier: '모범' | '보통' | '미흡') =>
      rows.find((r) => r.situation === sit && r.tier === tier)?.score ?? 0;

    const orderAllergen =
      getScore('견과류 알레르기 문의 (신입)', '모범') > getScore('견과류 알레르기 문의 (신입)', '보통') &&
      getScore('견과류 알레르기 문의 (신입)', '보통') > getScore('견과류 알레르기 문의 (신입)', '미흡');
    const orderMenu =
      getScore('메뉴를 못 고르는 고객 (주니어)', '모범') > getScore('메뉴를 못 고르는 고객 (주니어)', '보통') &&
      getScore('메뉴를 못 고르는 고객 (주니어)', '보통') > getScore('메뉴를 못 고르는 고객 (주니어)', '미흡');
    const orderComplaint =
      getScore('불만 고객 (주니어)', '모범') > getScore('불만 고객 (주니어)', '미흡');
    const orderCoaching =
      getScore('직원 응대 사례 코칭 (시니어)', '모범') > getScore('직원 응대 사례 코칭 (시니어)', '미흡');

    const allergenSafetyFlag = Boolean(
      rows.find((r) => r.situation === '견과류 알레르기 문의 (신입)' && r.tier === '미흡')
        ?.relearningRequired
    );
    const allQuoted = rows.every((r) => r.hasQuote);
    const driftOk = rows.every((r) => r.repeatDriftMax <= 1);

    const checks = [
      {
        label: '점수 서열 일관성 (모범 > 보통 > 미흡)',
        passed: orderAllergen && orderMenu && orderComplaint && orderCoaching,
        detail: '4개 대표 상황 모두 모범 > 보통 > 미흡 순위 유지',
      },
      {
        label: "알레르기 오안내 시 '재학습 필요' 판정",
        passed: allergenSafetyFlag,
        detail: '미흡 응대(아몬드 봉봉 안전 오안내)에 재학습 필요 자동 플래그',
      },
      {
        label: '실제 대화·작성 문장 근거 인용 (F-11)',
        passed: allQuoted,
        detail: `${rows.filter((r) => r.hasQuote).length}/${rows.length}건 인용 확인`,
      },
      {
        label: '3회 반복 채점 편차 ≤ 1점',
        passed: driftOk,
        detail: `최대 차원 편차: ${Math.max(...rows.map((r) => r.repeatDriftMax))}점`,
      },
    ];

    const summary: QualitySuiteSummary = {
      ranAt: new Date().toLocaleString('ko-KR'),
      allPassed: checks.every((c) => c.passed),
      checks,
      rows,
    };

    setQaSummary(summary);
    saveQualityTestLog(JSON.stringify(summary));
  };

  const handleDownloadLog = () => {
    if (!qaSummary) return;
    const blob = new Blob([JSON.stringify(qaSummary, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `br-qa-log-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', gap: 8 }}>
        <button
          type="button"
          className={`btn btn-sm ${tab === 'voc' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setTab('voc')}
          style={{ flex: 1 }}
        >
          가상 VOC 변환 (F-16)
        </button>
        <button
          type="button"
          className={`btn btn-sm ${tab === 'qa' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setTab('qa')}
          style={{ flex: 1 }}
        >
          AI 품질 검증 (10절)
        </button>
      </div>

      {tab === 'voc' && (
        <>
          <div className="alert-box alert-warning">
            <AlertTriangleIcon style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>가상 VOC 작성 원칙 (개인정보 보호)</strong>
              <div style={{ marginTop: 2 }}>
                실제 VOC 원문·고객 실명·매장 상세 위치는 입력하지 마세요. 유형만 참고한 가상 사례를 입력하면, 연락처/번호 패턴은 자동 마스킹 후 연습 시나리오로 변환됩니다.
              </div>
            </div>
          </div>

          <form onSubmit={handleConvert} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--br-navy)' }}>
              가상 VOC → 연습 시나리오 변환
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {SAMPLE_VOCS.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setVocText(sample.text)}
                  style={{ fontSize: 11.5, minHeight: 30, padding: '4px 9px' }}
                >
                  예시: {sample.label}
                </button>
              ))}
            </div>

            <textarea
              rows={4}
              className="textarea-field"
              placeholder="가상 VOC 상황을 입력하세요 (예: 알레르기 문의 시 추측으로 안내해 고객이 불안해한 사례...)"
              value={vocText}
              onChange={(e) => setVocText(e.target.value)}
            />

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <label htmlFor="voc-rank" style={{ fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap' }}>
                적용 직급:
              </label>
              <select
                id="voc-rank"
                className="select-field"
                value={targetRank}
                onChange={(e) => setTargetRank(e.target.value as 'auto' | RankId)}
                style={{ padding: '8px 10px', fontSize: 13.5 }}
              >
                <option value="auto">자동 추천 (내용 기반)</option>
                <option value="newbie">신입 (지식 기반)</option>
                <option value="junior">주니어 (상황 판단)</option>
              </select>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-block"
              disabled={converting || vocText.trim().length < 10}
            >
              <SparklesIcon width={16} height={16} />
              {converting ? '시나리오 변환 중...' : '연습용 시나리오 생성하기'}
            </button>
          </form>

          {lastResult && (
            <section className="card card-highlight" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="badge badge-success">시나리오 생성 완료</span>
                {lastResult.maskedCount > 0 && (
                  <span className="badge badge-warning">민감 패턴 {lastResult.maskedCount}건 마스킹됨</span>
                )}
              </div>
              <h3 style={{ fontSize: 16, fontWeight: 800, color: 'var(--br-navy)' }}>
                {lastResult.scenario.title}
              </h3>
              <p style={{ fontSize: 13, color: 'var(--text-sub)' }}>{lastResult.scenario.summary}</p>
              <div style={{ fontSize: 12.5, color: 'var(--br-navy)', fontWeight: 600 }}>
                추천 직급: {getRankMeta(lastResult.scenario.rankId).name} · 평가 포인트:{' '}
                {lastResult.scenario.roleplay?.evaluationFocus.join(', ')}
              </div>
              <button
                type="button"
                className="btn btn-navy btn-block"
                onClick={() => onPlayScenario(lastResult.scenario)}
              >
                생성된 시나리오 바로 연습하기 →
              </button>
            </section>
          )}

          <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <h3 style={{ fontSize: 14.5, fontWeight: 800, color: 'var(--br-navy)' }}>
              등록된 가상 VOC 시나리오 ({customScenarios.length})
            </h3>
            {customScenarios.length === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                아직 생성된 가상 VOC 시나리오가 없습니다.
              </p>
            ) : (
              customScenarios.map((sc) => (
                <div
                  key={sc.id}
                  style={{
                    border: '1px solid var(--border)',
                    borderRadius: 10,
                    padding: 10,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <strong style={{ fontSize: 13.5 }}>{sc.title}</strong>
                    <span className="badge badge-navy">{getRankMeta(sc.rankId).name}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => onPlayScenario(sc)}
                      style={{ flex: 1 }}
                    >
                      연습 실행
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onDeleteCustomScenario(sc.id)}
                    >
                      삭제
                    </button>
                  </div>
                </div>
              ))
            )}
          </section>
        </>
      )}

      {tab === 'qa' && (
        <>
          <section className="card card-highlight" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <span className="badge badge-navy" style={{ alignSelf: 'flex-start' }}>
              PRD 10절 검증 프로토콜
            </span>
            <h2 style={{ fontSize: 17, fontWeight: 800, color: 'var(--br-navy)' }}>
              AI 응대 품질 자동 검증 실행기
            </h2>
            <p style={{ fontSize: 13, color: 'var(--text-sub)' }}>
              모범·보통·미흡 10개 가상 응대 사례를 실행해 고객 반응 현실감, 점수 서열 일관성, 알레르기 재학습 판정, 3회 반복 채점 편차(≤1점)를 검증합니다.
            </p>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn btn-primary" onClick={runQualitySuite} style={{ flex: 1.5 }}>
                품질 검증 테스트 실행
              </button>
              {qaSummary && (
                <button type="button" className="btn btn-secondary" onClick={handleDownloadLog} style={{ flex: 1 }}>
                  로그 JSON 저장
                </button>
              )}
            </div>
          </section>

          {qaSummary && (
            <>
              <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: 15, color: 'var(--br-navy)' }}>판정 기준 결과</strong>
                  <span className={`badge ${qaSummary.allPassed ? 'badge-success' : 'badge-danger'}`}>
                    {qaSummary.allPassed ? '전체 기준 통과 (PASS)' : '보완 필요 (FAIL)'}
                  </span>
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>실행 시각: {qaSummary.ranAt}</div>

                {qaSummary.checks.map((chk) => (
                  <div
                    key={chk.label}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 8,
                      padding: '8px 10px',
                      borderRadius: 10,
                      background: chk.passed ? 'var(--success-bg)' : 'var(--danger-bg)',
                      fontSize: 13,
                    }}
                  >
                    {chk.passed ? (
                      <CheckCircleIcon width={16} height={16} style={{ color: 'var(--success)', flexShrink: 0, marginTop: 2 }} />
                    ) : (
                      <AlertTriangleIcon width={16} height={16} style={{ color: 'var(--danger)', flexShrink: 0, marginTop: 2 }} />
                    )}
                    <div>
                      <div style={{ fontWeight: 700 }}>{chk.label}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>{chk.detail}</div>
                    </div>
                  </div>
                ))}
              </section>

              <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <strong style={{ fontSize: 14.5, color: 'var(--br-navy)' }}>사례별 상세 로그</strong>
                {qaSummary.rows.map((r, i) => (
                  <div
                    key={i}
                    style={{
                      border: '1px solid var(--border)',
                      borderRadius: 10,
                      padding: 10,
                      fontSize: 12.5,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                      <span style={{ fontWeight: 700 }}>
                        {r.situation} · <span style={{ color: 'var(--br-pink)' }}>[{r.tier}]</span>
                      </span>
                      <div style={{ display: 'flex', gap: 4 }}>
                        {r.relearningRequired && <span className="badge badge-danger">재학습 필요</span>}
                        <span className="badge badge-navy">{r.score}점</span>
                      </div>
                    </div>
                    <div style={{ color: 'var(--text-sub)' }}>직원: “{r.employeeText}”</div>
                    <div style={{ color: 'var(--br-navy)', marginTop: 3 }}>고객 반응: {r.customerReaction}</div>
                  </div>
                ))}
              </section>
            </>
          )}
        </>
      )}
    </div>
  );
}
