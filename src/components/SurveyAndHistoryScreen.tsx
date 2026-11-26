import { useState, type FormEvent } from 'react';
import { getRankMeta } from '../data/catalog';
import type {
  DiagnosticResult,
  Scenario,
  SessionRecord,
  SurveyResponse,
  UserProfile,
} from '../types';
import { CheckCircleIcon } from './Icons';

interface SurveyAndHistoryScreenProps {
  user: UserProfile;
  pendingSurveyScenarioId: string | null;
  scenarios: Scenario[];
  sessions: SessionRecord[];
  surveys: SurveyResponse[];
  preDiagnostic?: DiagnosticResult;
  postDiagnostic?: DiagnosticResult;
  onSubmitSurvey: (survey: SurveyResponse) => void;
  onSkipSurveyToHome: () => void;
  onResetAllData: () => void;
}

export function SurveyAndHistoryScreen({
  user,
  pendingSurveyScenarioId,
  scenarios,
  sessions,
  surveys,
  preDiagnostic,
  postDiagnostic,
  onSubmitSurvey,
  onSkipSurveyToHome,
  onResetAllData,
}: SurveyAndHistoryScreenProps) {
  const [satisfaction, setSatisfaction] = useState(5);
  const [applyIntent, setApplyIntent] = useState(5);
  const [reuseIntent, setReuseIntent] = useState(5);
  const [comment, setComment] = useState('');
  const [surveyDone, setSurveyDone] = useState(false);

  const rankMeta = getRankMeta(user.rankId);
  const rankSessions = sessions.filter((s) => s.rankId === user.rankId);

  // Aggregate missed criteria counts
  const missedCounts = new Map<string, number>();
  for (const s of sessions) {
    for (const tag of s.missedCriteriaTags) {
      missedCounts.set(tag, (missedCounts.get(tag) ?? 0) + 1);
    }
  }
  const topMissed = [...missedCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  // Recent score trend (up to 8 sessions, chronological)
  const trendSessions = [...sessions].slice(0, 8).reverse();

  const handleSurveySubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!pendingSurveyScenarioId) return;
    onSubmitSurvey({
      id: `sv-${Date.now()}`,
      scenarioId: pendingSurveyScenarioId,
      satisfaction,
      applyIntent,
      reuseIntent,
      comment: comment.trim(),
      createdAt: new Date().toISOString(),
    });
    setSurveyDone(true);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* 세션 설문 (S7 - Kirkpatrick 1단계 반응) */}
      {pendingSurveyScenarioId && !surveyDone && (
        <form onSubmit={handleSurveySubmit} className="card card-highlight" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="badge badge-pink">세션 종료 설문 (3문항)</span>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>약 20초 소요</span>
          </div>
          <h2 style={{ fontSize: 17, fontWeight: 800, color: 'var(--br-navy)' }}>
            방금 연습은 어떠셨나요?
          </h2>

          {[
            { label: '1. 이번 시뮬레이션 연습에 만족하시나요?', value: satisfaction, set: setSatisfaction },
            { label: '2. 실제 매장 응대에 바로 적용할 수 있을 것 같나요?', value: applyIntent, set: setApplyIntent },
            { label: '3. 다른 상황이나 재도전 연습도 다시 이용하고 싶나요?', value: reuseIntent, set: setReuseIntent },
          ].map((q, idx) => (
            <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ fontSize: 13.5, fontWeight: 700 }}>{q.label}</span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6 }}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => q.set(n)}
                    className={`btn btn-sm ${q.value === n ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ minHeight: 38 }}
                  >
                    {n}점
                  </button>
                ))}
              </div>
            </div>
          ))}

          <input
            type="text"
            className="input-field"
            placeholder="아쉬운 점이나 바라는 점이 있다면 간단히 적어주세요 (선택)"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />

          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={onSkipSurveyToHome} style={{ flex: 1 }}>
              홈으로
            </button>
            <button type="submit" className="btn btn-primary" style={{ flex: 2 }}>
              설문 제출하기
            </button>
          </div>
        </form>
      )}

      {surveyDone && (
        <div className="alert-box alert-success">
          <CheckCircleIcon style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>설문이 저장되었습니다!</strong>
            <div>아래에서 내 학습 기록과 점수 추이를 확인하거나 홈에서 다음 시나리오에 도전해 보세요.</div>
          </div>
        </div>
      )}

      {/* 사전 vs 사후 진단 비교 */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontSize: 15.5, fontWeight: 800, color: 'var(--br-navy)' }}>
            사전 · 사후 진단 비교 ({rankMeta.name})
          </h3>
          <span className="badge badge-navy">총 {sessions.length}회 연습</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div style={{ background: '#f6f5fa', borderRadius: 12, padding: 12, textAlign: 'center' }}>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>사전 진단</div>
            <div style={{ fontSize: 26, fontWeight: 900, color: 'var(--br-navy)', marginTop: 2 }}>
              {preDiagnostic ? `${preDiagnostic.score}점` : '미실시'}
            </div>
          </div>
          <div style={{ background: 'var(--br-pink-soft)', borderRadius: 12, padding: 12, textAlign: 'center' }}>
            <div style={{ fontSize: 12, color: 'var(--br-pink)', fontWeight: 600 }}>사후 진단</div>
            <div style={{ fontSize: 26, fontWeight: 900, color: 'var(--br-pink)', marginTop: 2 }}>
              {postDiagnostic ? `${postDiagnostic.score}점` : '대기중'}
            </div>
          </div>
        </div>

        {preDiagnostic && postDiagnostic && (
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--success)', textAlign: 'center' }}>
            학습 전후 변화: {postDiagnostic.score - preDiagnostic.score >= 0 ? '+' : ''}
            {postDiagnostic.score - preDiagnostic.score}점
          </div>
        )}
      </section>

      {/* 점수 추이 차트 */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h3 style={{ fontSize: 15.5, fontWeight: 800, color: 'var(--br-navy)' }}>최근 점수 추이</h3>
        {trendSessions.length === 0 ? (
          <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            아직 완료한 시뮬레이션이 없습니다. 첫 시나리오를 완료하면 점수 추이가 표시됩니다.
          </p>
        ) : (
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 120, paddingTop: 14 }}>
            {trendSessions.map((s, idx) => (
              <div
                key={s.id}
                style={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 4,
                  height: '100%',
                  justifyContent: 'flex-end',
                }}
              >
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--br-navy)' }}>{s.score}</span>
                <div
                  style={{
                    width: '100%',
                    maxWidth: 28,
                    height: `${Math.max(10, s.score * 0.8)}px`,
                    borderRadius: '6px 6px 2px 2px',
                    background: s.relearningRequired
                      ? 'var(--danger)'
                      : 'linear-gradient(180deg, var(--br-pink), var(--br-navy))',
                  }}
                />
                <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>#{idx + 1}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 시나리오별 최고점 */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <h3 style={{ fontSize: 15.5, fontWeight: 800, color: 'var(--br-navy)' }}>
          {rankMeta.name} 시나리오별 최고점
        </h3>
        {scenarios.map((sc) => {
          const matched = rankSessions.filter((s) => s.scenarioId === sc.id);
          const best = matched.length ? Math.max(...matched.map((m) => m.score)) : null;
          return (
            <div
              key={sc.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '9px 10px',
                borderRadius: 10,
                background: '#f8f7fb',
                fontSize: 13,
              }}
            >
              <span style={{ fontWeight: 600, flex: 1, paddingRight: 8 }}>{sc.title}</span>
              <span className={`badge ${best !== null ? 'badge-success' : 'badge-neutral'}`}>
                {best !== null ? `최고 ${best}점 (${matched.length}회)` : '미완료'}
              </span>
            </div>
          );
        })}
      </section>

      {/* 자주 놓친 기준 */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <h3 style={{ fontSize: 15.5, fontWeight: 800, color: 'var(--br-navy)' }}>자주 놓친 기준</h3>
        {topMissed.length === 0 ? (
          <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            누적된 감점 기준이 없습니다. 계속 좋은 응대를 유지하세요!
          </p>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {topMissed.map(([tag, cnt]) => (
              <span key={tag} className="badge badge-warning">
                {tag} ({cnt}회)
              </span>
            ))}
          </div>
        )}
      </section>

      {/* 설문 응답 요약 & 초기화 */}
      <section className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontSize: 12.5, color: 'var(--text-sub)' }}>
          저장된 세션 설문: <strong>{surveys.length}건</strong>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onResetAllData}
          style={{ color: 'var(--danger)' }}
        >
          학습 기록 초기화
        </button>
      </section>
    </div>
  );
}

