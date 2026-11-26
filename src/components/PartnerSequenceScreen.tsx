import { useState } from 'react';
import type { FeedbackReport, Scenario, SequenceStep } from '../types';
import { AlertTriangleIcon, CheckCircleIcon } from './Icons';

interface PartnerSequenceScreenProps {
  scenario: Scenario;
  onFinish: (report: FeedbackReport) => void;
}

function shuffleSteps(steps: SequenceStep[]): SequenceStep[] {
  const arr = [...steps];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  // Ensure it's not already 100% sorted
  const same = arr.every((s, idx) => s.id === steps[idx].id);
  if (same && arr.length > 1) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  return arr;
}

export function PartnerSequenceScreen({ scenario, onFinish }: PartnerSequenceScreenProps) {
  const correctSteps = scenario.sequenceSteps ?? [];
  const [items, setItems] = useState<SequenceStep[]>(() => shuffleSteps(correctSteps));
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const moveItem = (from: number, to: number) => {
    if (submitted || to < 0 || to >= items.length || from === to) return;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setItems(next);
  };

  const correctCount = items.filter((step, idx) => step.id === correctSteps[idx]?.id).length;
  const totalCount = correctSteps.length;
  const score = totalCount ? Math.round((correctCount / totalCount) * 100) : 100;

  const handleSubmit = () => {
    setSubmitted(true);
  };

  const handleReset = () => {
    setItems(shuffleSteps(correctSteps));
    setSubmitted(false);
  };

  const handleContinueToReport = () => {
    const wrongSteps = items
      .map((step, idx) => ({
        step,
        idx,
        expectedIdx: correctSteps.findIndex((c) => c.id === step.id),
      }))
      .filter((x) => x.idx !== x.expectedIdx);

    const orderScore = correctCount === totalCount ? 4 : correctCount >= totalCount - 2 ? 3 : 2;
    const report: FeedbackReport = {
      id: `fb-${Date.now()}`,
      scenarioId: scenario.id,
      scenarioTitle: scenario.title,
      rankId: 'partner',
      totalScore: score,
      relearningRequired: false,
      dimensionScores: [
        {
          dimensionId: 'step-order',
          dimensionName: '응대 단계 순서 준수',
          score: orderScore,
          comment: `${totalCount}단계 중 ${correctCount}단계를 정확한 순서에 배치했습니다.`,
        },
        {
          dimensionId: 'service-standard',
          dimensionName: '인사·맛보기·안내 기준',
          score: orderScore,
          comment:
            wrongSteps.length === 0
              ? '매뉴얼 표준 흐름을 완벽히 이해하고 있습니다.'
              : '순서가 어긋난 단계의 세부 설명을 한 번 더 확인해 보세요.',
        },
      ],
      strengths:
        wrongSteps.length === 0
          ? ['모든 응대 단계를 매뉴얼 표준 순서대로 정확히 배열했습니다.']
          : [`${totalCount}단계 중 ${correctCount}개 단계의 위치를 정확히 맞혔습니다.`],
      missedPoints:
        wrongSteps.length === 0
          ? ['놓친 단계 없이 완벽하게 통과했습니다!']
          : wrongSteps.map(
              (w) =>
                `'${w.step.label}'은(는) ${w.idx + 1}번째가 아니라 ${w.expectedIdx + 1}번째 단계입니다. (${w.step.detail})`
            ),
      missedCriteriaTags: wrongSteps.map((w) => w.step.label),
      betterExamples: [
        `정답 순서: ${correctSteps.map((s, i) => `${i + 1}. ${s.label}`).join(' → ')}`,
      ],
      quotedEvidence: wrongSteps.slice(0, 2).map((w) => ({
        speaker: `배치 ${w.idx + 1}번`,
        quote: w.step.label,
        note: `표준 순서는 ${w.expectedIdx + 1}번 단계`,
      })),
      aiMode: 'local-demo',
      createdAt: new Date().toISOString(),
    };
    onFinish(report);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <section className="card card-highlight">
        <span className="badge badge-pink">파트너 · 순서 맞추기 (F-01)</span>
        <h2 style={{ fontSize: 18, fontWeight: 800, color: 'var(--br-navy)', marginTop: 6 }}>
          {scenario.title}
        </h2>
        <p style={{ fontSize: 13, color: 'var(--text-sub)', marginTop: 4 }}>
          카드를 <strong>드래그</strong>하거나 오른쪽 <strong>▲ / ▼ 버튼</strong>으로 올바른 매장 응대 순서대로 배열한 뒤 제출하세요.
        </p>
      </section>

      {submitted && (
        <div className={`alert-box ${correctCount === totalCount ? 'alert-success' : 'alert-warning'}`}>
          <div>
            <strong>
              채점 결과: {totalCount}단계 중 {correctCount}단계 일치 ({score}점)
            </strong>
            <div style={{ marginTop: 2 }}>
              {correctCount === totalCount
                ? '완벽합니다! 모든 응대 절차를 정확하게 이해했습니다.'
                : '빨간색으로 표시된 단계의 올바른 위치를 확인하고 다시 연습해 보세요.'}
            </div>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {items.map((step, idx) => {
          const isCorrect = submitted && step.id === correctSteps[idx]?.id;
          const isWrong = submitted && !isCorrect;
          const expectedPos = correctSteps.findIndex((c) => c.id === step.id) + 1;

          return (
            <div
              key={step.id}
              draggable={!submitted}
              onDragStart={() => setDragIndex(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIndex !== null) {
                  moveItem(dragIndex, idx);
                  setDragIndex(null);
                }
              }}
              className="card"
              style={{
                padding: '12px 13px',
                border: isCorrect
                  ? '2px solid var(--success)'
                  : isWrong
                  ? '2px solid var(--danger)'
                  : '1.5px solid var(--border)',
                background: isCorrect
                  ? 'var(--success-bg)'
                  : isWrong
                  ? 'var(--danger-bg)'
                  : '#fff',
                cursor: submitted ? 'default' : 'grab',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, flex: 1 }}>
                <span
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 8,
                    background: isCorrect
                      ? 'var(--success)'
                      : isWrong
                      ? 'var(--danger)'
                      : 'var(--br-navy)',
                    color: '#fff',
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: 13,
                    fontWeight: 800,
                    flexShrink: 0,
                  }}
                >
                  {idx + 1}
                </span>
                <div>
                  <div style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--text-main)' }}>
                    {step.label}
                  </div>
                  {submitted && (
                    <div style={{ fontSize: 12.5, color: 'var(--text-sub)', marginTop: 4 }}>
                      {isWrong && (
                        <strong style={{ color: 'var(--danger)', display: 'block', marginBottom: 2 }}>
                          → 올바른 순서는 {expectedPos}단계입니다.
                        </strong>
                      )}
                      {step.detail}
                    </div>
                  )}
                </div>
              </div>

              {!submitted ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={idx === 0}
                    onClick={() => moveItem(idx, idx - 1)}
                    aria-label="위로 이동"
                    style={{ minHeight: 30, padding: '2px 9px', fontSize: 12 }}
                  >
                    ▲
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={idx === items.length - 1}
                    onClick={() => moveItem(idx, idx + 1)}
                    aria-label="아래로 이동"
                    style={{ minHeight: 30, padding: '2px 9px', fontSize: 12 }}
                  >
                    ▼
                  </button>
                </div>
              ) : isCorrect ? (
                <CheckCircleIcon style={{ color: 'var(--success)', flexShrink: 0 }} />
              ) : (
                <AlertTriangleIcon style={{ color: 'var(--danger)', flexShrink: 0 }} />
              )}
            </div>
          );
        })}
      </div>

      {!submitted ? (
        <button type="button" className="btn btn-primary btn-block" onClick={handleSubmit}>
          순서 제출하고 확인하기
        </button>
      ) : (
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn btn-secondary" onClick={handleReset} style={{ flex: 1 }}>
            순서 다시 풀기
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleContinueToReport}
            style={{ flex: 1.5 }}
          >
            피드백 저장 · 다음으로
          </button>
        </div>
      )}
    </div>
  );
}

