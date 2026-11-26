import { useState } from 'react';
import { DIAGNOSTIC_QUESTIONS } from '../data/catalog';
import type { DiagnosticResult } from '../types';
import { CheckCircleIcon } from './Icons';

interface DiagnosticScreenProps {
  type: 'pre' | 'post';
  preResult?: DiagnosticResult;
  onComplete: (result: DiagnosticResult) => void;
  onCancel: () => void;
}

export function DiagnosticScreen({
  type,
  preResult,
  onComplete,
  onCancel,
}: DiagnosticScreenProps) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [finished, setFinished] = useState<DiagnosticResult | null>(null);

  const current = DIAGNOSTIC_QUESTIONS[index];
  const progressPct = Math.round(((index + (finished ? 1 : 0)) / DIAGNOSTIC_QUESTIONS.length) * 100);

  const handleNext = () => {
    if (selectedOption === null) return;
    const nextAnswers = [...answers, selectedOption];

    if (index + 1 < DIAGNOSTIC_QUESTIONS.length) {
      setAnswers(nextAnswers);
      setSelectedOption(null);
      setIndex(index + 1);
      return;
    }

    const correctCount = nextAnswers.reduce((acc, ans, idx) => {
      return acc + (ans === DIAGNOSTIC_QUESTIONS[idx].correctIndex ? 1 : 0);
    }, 0);
    const score = Math.round((correctCount / DIAGNOSTIC_QUESTIONS.length) * 100);
    const result: DiagnosticResult = {
      type,
      score,
      correctCount,
      totalCount: DIAGNOSTIC_QUESTIONS.length,
      completedAt: new Date().toISOString(),
      answers: nextAnswers,
    };
    setAnswers(nextAnswers);
    setFinished(result);
  };

  if (finished) {
    const diff = type === 'post' && preResult ? finished.score - preResult.score : null;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <section className="card card-highlight" style={{ textAlign: 'center', padding: 22 }}>
          <span className="badge badge-pink">{type === 'pre' ? '사전 진단 완료' : '사후 진단 완료'}</span>
          <div style={{ fontSize: 42, fontWeight: 900, color: 'var(--br-navy)', marginTop: 8 }}>
            {finished.score}점
          </div>
          <p style={{ fontSize: 14, color: 'var(--text-sub)', marginTop: 4 }}>
            {finished.totalCount}문항 중 {finished.correctCount}문항 정답
          </p>

          {diff !== null && (
            <div
              className={`alert-box ${diff >= 0 ? 'alert-success' : 'alert-warning'}`}
              style={{ marginTop: 14, textAlign: 'left' }}
            >
              <div>
                <strong>사전 진단 대비 변화: {diff >= 0 ? `+${diff}점` : `${diff}점`}</strong>
                <div>
                  사전 {preResult?.score}점 → 사후 {finished.score}점
                </div>
              </div>
            </div>
          )}
        </section>

        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h3 style={{ fontSize: 15, fontWeight: 800, color: 'var(--br-navy)' }}>문항별 핵심 해설</h3>
          {DIAGNOSTIC_QUESTIONS.map((q, idx) => {
            const isCorrect = finished.answers[idx] === q.correctIndex;
            return (
              <div
                key={q.id}
                style={{
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  padding: 12,
                  background: isCorrect ? '#f7fffc' : '#fff7f7',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span className="badge badge-neutral">
                    Q{idx + 1} · {q.dimension}
                  </span>
                  <span className={`badge ${isCorrect ? 'badge-success' : 'badge-danger'}`}>
                    {isCorrect ? '정답' : '오답'}
                  </span>
                </div>
                <div style={{ fontSize: 13.5, fontWeight: 700, marginBottom: 4 }}>{q.question}</div>
                <div style={{ fontSize: 12.5, color: 'var(--text-sub)' }}>{q.explanation}</div>
              </div>
            );
          })}
        </section>

        <button type="button" className="btn btn-primary btn-block" onClick={() => onComplete(finished)}>
          저장하고 홈으로 이동
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <section className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span className="badge badge-navy">
            {type === 'pre' ? '사전 진단' : '사후 진단'} · {current.dimension}
          </span>
          <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--br-pink)' }}>
            {index + 1} / {DIAGNOSTIC_QUESTIONS.length}
          </span>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${progressPct}%` }} />
        </div>
      </section>

      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div
          style={{
            background: '#f6f5fa',
            borderRadius: 10,
            padding: 11,
            fontSize: 13,
            color: 'var(--text-sub)',
          }}
        >
          <strong>상황:</strong> {current.situation}
        </div>

        <h2 style={{ fontSize: 17, fontWeight: 800, color: 'var(--br-navy)', lineHeight: 1.4 }}>
          {current.question}
        </h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {current.options.map((opt, optIdx) => {
            const selected = selectedOption === optIdx;
            return (
              <button
                key={optIdx}
                type="button"
                onClick={() => setSelectedOption(optIdx)}
                style={{
                  textAlign: 'left',
                  padding: '13px 14px',
                  borderRadius: 12,
                  border: selected ? '2px solid var(--br-pink)' : '1.5px solid var(--border)',
                  background: selected ? 'var(--br-pink-soft)' : '#fff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 10,
                  fontSize: 14,
                  fontWeight: selected ? 700 : 500,
                }}
              >
                <span
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: '50%',
                    background: selected ? 'var(--br-pink)' : '#eeeaf5',
                    color: selected ? '#fff' : 'var(--text-sub)',
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: 12,
                    fontWeight: 800,
                    flexShrink: 0,
                    marginTop: 1,
                  }}
                >
                  {selected ? <CheckCircleIcon width={14} height={14} /> : optIdx + 1}
                </span>
                <span>{opt}</span>
              </button>
            );
          })}
        </div>
      </section>

      <div style={{ display: 'flex', gap: 8 }}>
        <button type="button" className="btn btn-secondary" onClick={onCancel} style={{ flex: 1 }}>
          취소
        </button>
        <button
          type="button"
          className="btn btn-primary"
          disabled={selectedOption === null}
          onClick={handleNext}
          style={{ flex: 2 }}
        >
          {index + 1 === DIAGNOSTIC_QUESTIONS.length ? '결과 확인하기' : '다음 문항'}
        </button>
      </div>
    </div>
  );
}

