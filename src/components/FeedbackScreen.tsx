import type { FeedbackReport } from '../types';
import { AlertTriangleIcon, CheckCircleIcon, SparklesIcon } from './Icons';

interface FeedbackScreenProps {
  report: FeedbackReport;
  onRetry: () => void;
  onGoToSurvey: () => void;
}

export function FeedbackScreen({ report, onRetry, onGoToSurvey }: FeedbackScreenProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* 총점 헤더 */}
      <section className="card card-highlight" style={{ textAlign: 'center', padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginBottom: 8 }}>
          <span className="badge badge-pink">
            <SparklesIcon width={12} height={12} /> AI 루브릭 피드백 리포트
          </span>
          <span className="badge badge-neutral">
            {report.aiMode === 'openai' ? 'OpenAI 실시간 평가' : '루브릭 시뮬레이터 평가'}
          </span>
        </div>

        <h2 style={{ fontSize: 16, fontWeight: 800, color: 'var(--br-navy)' }}>
          {report.scenarioTitle}
        </h2>
        <div
          style={{
            fontSize: 44,
            fontWeight: 900,
            color: report.relearningRequired ? 'var(--danger)' : 'var(--br-navy)',
            margin: '6px 0 2px',
          }}
        >
          {report.totalScore}점
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
          본 점수는 본인 학습 확인용이며 인사평가에 사용되지 않습니다.
        </div>
      </section>

      {/* 알레르기 등 안전 기준 위반 시 재학습 필요 배너 */}
      {report.relearningRequired && (
        <div className="alert-box alert-danger">
          <AlertTriangleIcon style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>재학습 필요 (안전 기준 주의)</strong>
            <div style={{ marginTop: 3 }}>
              {report.relearningReason ??
                '알레르기 성분 등 고객 안전과 직결되는 정보를 잘못 안내해 다른 점수와 무관하게 재학습이 필요합니다.'}
            </div>
          </div>
        </div>
      )}

      {/* 차원별 점수 */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h3 style={{ fontSize: 15, fontWeight: 800, color: 'var(--br-navy)' }}>루브릭 차원별 점수</h3>
        {report.dimensionScores.map((dim) => {
          const pct = Math.round((dim.score / 4) * 100);
          return (
            <div key={dim.dimensionId} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, fontWeight: 700 }}>
                <span>{dim.dimensionName}</span>
                <span style={{ color: dim.score <= 1 ? 'var(--danger)' : 'var(--br-pink)' }}>
                  {dim.score} / 4점
                </span>
              </div>
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{
                    width: `${pct}%`,
                    background:
                      dim.score <= 1
                        ? 'var(--danger)'
                        : dim.score === 2
                        ? 'var(--warning)'
                        : undefined,
                  }}
                />
              </div>
              <p style={{ fontSize: 12.5, color: 'var(--text-sub)' }}>{dim.comment}</p>
            </div>
          );
        })}
      </section>

      {/* 실제 대화/작성 인용 근거 */}
      {report.quotedEvidence.length > 0 && (
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <h3 style={{ fontSize: 15, fontWeight: 800, color: 'var(--br-navy)' }}>
            근거 인용 (실제 응대 문장)
          </h3>
          {report.quotedEvidence.map((ev, idx) => (
            <div
              key={idx}
              style={{
                borderLeft: '3px solid var(--br-pink)',
                background: '#faf8fc',
                padding: '9px 12px',
                borderRadius: '0 10px 10px 0',
              }}
            >
              <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--br-pink)' }}>{ev.speaker}</div>
              <div style={{ fontSize: 13.5, fontWeight: 600, marginTop: 2 }}>“{ev.quote}”</div>
              <div style={{ fontSize: 12, color: 'var(--text-sub)', marginTop: 3 }}>→ {ev.note}</div>
            </div>
          ))}
        </section>
      )}

      {/* 잘한 점 / 놓친 점 / 더 나은 응대 예시 */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div>
          <h3
            style={{
              fontSize: 14.5,
              fontWeight: 800,
              color: 'var(--success)',
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              marginBottom: 6,
            }}
          >
            <CheckCircleIcon width={16} height={16} /> 잘한 점
          </h3>
          <ul style={{ margin: '0 0 0 18px', padding: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
            {report.strengths.map((s, i) => (
              <li key={i} style={{ fontSize: 13.5 }}>
                {s}
              </li>
            ))}
          </ul>
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: 0 }} />

        <div>
          <h3
            style={{
              fontSize: 14.5,
              fontWeight: 800,
              color: 'var(--warning)',
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              marginBottom: 6,
            }}
          >
            <AlertTriangleIcon width={16} height={16} /> 놓친 점 / 보완 포인트
          </h3>
          <ul style={{ margin: '0 0 0 18px', padding: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
            {report.missedPoints.map((m, i) => (
              <li key={i} style={{ fontSize: 13.5 }}>
                {m}
              </li>
            ))}
          </ul>
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: 0 }} />

        <div>
          <h3 style={{ fontSize: 14.5, fontWeight: 800, color: 'var(--br-navy)', marginBottom: 6 }}>
            더 나은 응대 예시 (현장 바로 적용)
          </h3>
          {report.betterExamples.map((ex, i) => (
            <div
              key={i}
              style={{
                background: 'var(--br-navy-soft)',
                borderRadius: 10,
                padding: '10px 12px',
                fontSize: 13.5,
                color: 'var(--br-navy)',
                fontWeight: 600,
                lineHeight: 1.5,
              }}
            >
              {ex}
            </div>
          ))}
        </div>
      </section>

      <div style={{ display: 'flex', gap: 8 }}>
        <button type="button" className="btn btn-secondary" onClick={onRetry} style={{ flex: 1 }}>
          같은 시나리오 다시 도전
        </button>
        <button type="button" className="btn btn-primary" onClick={onGoToSurvey} style={{ flex: 1.2 }}>
          설문 및 기록 저장 →
        </button>
      </div>
    </div>
  );
}

