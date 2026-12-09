import { useState } from 'react';
import { getRankMeta } from '../data/catalog';
import { MAX_DAILY_AI_CALLS } from '../services/storage';
import type {
  DiagnosticResult,
  Scenario,
  SessionRecord,
  UserProfile,
} from '../types';
import { AlertTriangleIcon, BookOpenIcon, CheckCircleIcon, SparklesIcon } from './Icons';
import { ProductDrawer } from './ProductDrawer';

interface HomeScreenProps {
  user: UserProfile;
  scenarios: Scenario[];
  sessions: SessionRecord[];
  preDiagnostic?: DiagnosticResult;
  postDiagnostic?: DiagnosticResult;
  remainingAiCalls: number;
  onSelectScenario: (scenario: Scenario) => void;
  onStartDiagnostic: (type: 'pre' | 'post') => void;
}

const MODE_LABEL: Record<Scenario['mode'], string> = {
  sequence: '순서 맞추기',
  'quiz-roleplay': '제품 퀴즈 + AI 롤플레이',
  'branch-roleplay': '상황 분기 + AI 롤플레이',
  coaching: '사례 진단 · AI 코칭 평가',
};

export function HomeScreen({
  user,
  scenarios,
  sessions,
  preDiagnostic,
  postDiagnostic,
  remainingAiCalls,
  onSelectScenario,
  onStartDiagnostic,
}: HomeScreenProps) {
  const [guideOpen, setGuideOpen] = useState(false);
  const rankMeta = getRankMeta(user.rankId);

  const getScenarioStats = (scenarioId: string) => {
    const matched = sessions.filter((s) => s.scenarioId === scenarioId);
    if (matched.length === 0) return null;
    const bestScore = Math.max(...matched.map((m) => m.score));
    const latest = matched[0];
    return {
      count: matched.length,
      bestScore,
      relearningRequired: latest.relearningRequired,
    };
  };

  const completedScenarioIds = new Set(sessions.map((s) => s.scenarioId));
  const completedCount = scenarios.filter((sc) => completedScenarioIds.has(sc.id)).length;
  const progressPct = scenarios.length ? Math.round((completedCount / scenarios.length) * 100) : 0;
  const allCompleted = scenarios.length > 0 && completedCount === scenarios.length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* 직급 학습 주제 배너 */}
      <section
        className="card"
        style={{
          background: `linear-gradient(135deg, ${rankMeta.badgeBg} 0%, #ffffff 75%)`,
          borderColor: `${rankMeta.color}44`,
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 8,
            marginBottom: 8,
          }}
        >
          <div>
            <span
              className="badge"
              style={{ background: '#fff', color: rankMeta.color, border: `1px solid ${rankMeta.color}33` }}
            >
              {rankMeta.competencyLevel} 단계
            </span>
            <h2 style={{ fontSize: 19, fontWeight: 800, color: 'var(--br-navy)', marginTop: 6 }}>
              {rankMeta.name} 맞춤 트랙
            </h2>
          </div>
          <span className="badge badge-neutral" title="사용자당 일일 AI 호출 한도">
            오늘 AI {remainingAiCalls}/{MAX_DAILY_AI_CALLS}회
          </span>
        </div>

        <p style={{ fontSize: 13.5, color: 'var(--text-sub)', marginBottom: 12 }}>
          {rankMeta.learningTopic} — {rankMeta.description}
        </p>

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>
          <span style={{ color: 'var(--br-navy)' }}>
            시나리오 진행률 ({completedCount}/{scenarios.length})
          </span>
          <span style={{ color: rankMeta.color }}>{progressPct}%</span>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${progressPct}%` }} />
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm btn-block"
          onClick={() => setGuideOpen(true)}
          style={{ marginTop: 10 }}
        >
          <BookOpenIcon width={15} height={15} /> BR 사내 서비스 기준 · 제품/해피포인트 가이드 보기
        </button>
      </section>

      {/* 사전 · 사후 진단 카드 */}
      {!preDiagnostic ? (
        <section className="card card-highlight" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span className="badge badge-pink">첫 접속 권장</span>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>약 2분 소요 · 8문항</span>
          </div>
          <div>
            <strong style={{ fontSize: 15.5, color: 'var(--br-navy)' }}>
              사전 진단으로 현재 서비스 감각 확인하기
            </strong>
            <p style={{ fontSize: 13, color: 'var(--text-sub)', marginTop: 4 }}>
              연습 전 점수를 기록해 두면, 모든 시나리오 완료 후 사후 진단과 성장 폭을 비교할 수 있습니다.
            </p>
          </div>
          <button type="button" className="btn btn-navy btn-block" onClick={() => onStartDiagnostic('pre')}>
            사전 진단 시작하기
          </button>
        </section>
      ) : (
        <section className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>
              진단 현황 (사전 → 사후)
            </div>
            <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--br-navy)', marginTop: 2 }}>
              사전 {preDiagnostic.score}점
              {postDiagnostic ? ` → 사후 ${postDiagnostic.score}점` : ' · 사후 대기중'}
            </div>
          </div>
          {allCompleted ? (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => onStartDiagnostic('post')}
            >
              {postDiagnostic ? '사후 진단 다시 풀기' : '사후 진단 시작'}
            </button>
          ) : (
            <span className="badge badge-neutral">전체 완료 시 사후 진단 오픈</span>
          )}
        </section>
      )}

      {/* 시나리오 목록 */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingInline: 2 }}>
          <h3 style={{ fontSize: 15.5, fontWeight: 800, color: 'var(--br-navy)' }}>
            연습 시나리오 ({scenarios.length})
          </h3>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>점수는 본인만 확인</span>
        </div>

        {scenarios.map((scenario, idx) => {
          const stats = getScenarioStats(scenario.id);
          return (
            <article key={scenario.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  <span className="badge badge-navy">시나리오 {idx + 1}</span>
                  <span className="badge badge-pink">{MODE_LABEL[scenario.mode]}</span>
                  {scenario.isCustomVoc && (
                    <span className="badge badge-warning">
                      <SparklesIcon width={11} height={11} /> 가상 VOC 변환
                    </span>
                  )}
                </div>
                <span style={{ fontSize: 12, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                  약 {scenario.estimatedMinutes}분
                </span>
              </div>

              <div>
                <h4 style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                  {scenario.title}
                </h4>
                <p style={{ fontSize: 13, color: 'var(--text-sub)', marginTop: 4 }}>{scenario.summary}</p>
              </div>

              {stats && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: stats.relearningRequired ? 'var(--danger-bg)' : 'var(--success-bg)',
                    borderRadius: 10,
                    padding: '8px 10px',
                    fontSize: 12.5,
                    fontWeight: 700,
                    color: stats.relearningRequired ? 'var(--danger)' : 'var(--success)',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    {stats.relearningRequired ? (
                      <>
                        <AlertTriangleIcon width={15} height={15} /> 재학습 필요 (안전 기준 확인)
                      </>
                    ) : (
                      <>
                        <CheckCircleIcon width={15} height={15} /> 완료 ({stats.count}회 연습)
                      </>
                    )}
                  </span>
                  <span>최고 {stats.bestScore}점</span>
                </div>
              )}

              <button
                type="button"
                className={`btn ${stats ? 'btn-secondary' : 'btn-primary'} btn-block`}
                onClick={() => onSelectScenario(scenario)}
              >
                {stats ? '다시 도전하기' : '시나리오 시작'}
              </button>
            </article>
          );
        })}
      </section>

      <ProductDrawer
        open={guideOpen}
        initialTab="standards"
        onClose={() => setGuideOpen(false)}
      />
    </div>
  );
}

