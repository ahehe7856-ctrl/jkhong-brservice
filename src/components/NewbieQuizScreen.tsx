import { useState } from 'react';
import type { Scenario } from '../types';
import { AlertTriangleIcon, BookOpenIcon, CheckCircleIcon } from './Icons';
import { ProductDrawer } from './ProductDrawer';

interface NewbieQuizScreenProps {
  scenario: Scenario;
  onProceedToRoleplay: (quizScore: number) => void;
}

export function NewbieQuizScreen({ scenario, onProceedToRoleplay }: NewbieQuizScreenProps) {
  const questions = scenario.quizQuestions ?? [];
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // If custom VOC scenario has no quiz, jump directly to roleplay
  if (questions.length === 0) {
    return (
      <div className="card card-highlight" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <span className="badge badge-pink">가상 VOC 실전 롤플레이</span>
        <h2 style={{ fontSize: 18, fontWeight: 800, color: 'var(--br-navy)' }}>{scenario.title}</h2>
        <p style={{ fontSize: 13.5, color: 'var(--text-sub)' }}>{scenario.summary}</p>
        <button type="button" className="btn btn-primary btn-block" onClick={() => onProceedToRoleplay(100)}>
          AI 고객 롤플레이 시작하기
        </button>
      </div>
    );
  }

  const current = questions[index];
  const isAnswered = selected !== null;
  const isCorrect = selected === current.correctIndex;
  const progressPct = Math.round(((index + (isAnswered ? 1 : 0)) / questions.length) * 100);

  const handleSelect = (optIdx: number) => {
    if (isAnswered) return;
    setSelected(optIdx);
    if (optIdx === current.correctIndex) {
      setCorrectCount((c) => c + 1);
    }
  };

  const handleNext = () => {
    if (index + 1 < questions.length) {
      setIndex(index + 1);
      setSelected(null);
    } else {
      const score = Math.round((correctCount / questions.length) * 100);
      onProceedToRoleplay(score);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <section className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span className="badge badge-pink">신입 · 제품 퀴즈 ({index + 1}/{questions.length})</span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setDrawerOpen(true)}
            style={{ minHeight: 30, fontSize: 12 }}
          >
            <BookOpenIcon width={14} height={14} /> BR 서비스·제품 기준표
          </button>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${progressPct}%` }} />
        </div>
      </section>

      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {current.isAllergenCritical && (
          <span className="badge badge-danger" style={{ alignSelf: 'flex-start' }}>
            고객 안전 필수 항목 (알레르기)
          </span>
        )}
        <h2 style={{ fontSize: 16.5, fontWeight: 800, color: 'var(--br-navy)', lineHeight: 1.45 }}>
          {current.question}
        </h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {current.options.map((opt, optIdx) => {
            const picked = selected === optIdx;
            const rightOpt = optIdx === current.correctIndex;
            let borderColor = 'var(--border)';
            let bg = '#fff';
            if (isAnswered) {
              if (rightOpt) {
                borderColor = 'var(--success)';
                bg = 'var(--success-bg)';
              } else if (picked && !rightOpt) {
                borderColor = 'var(--danger)';
                bg = 'var(--danger-bg)';
              }
            }
            return (
              <button
                key={optIdx}
                type="button"
                disabled={isAnswered}
                onClick={() => handleSelect(optIdx)}
                style={{
                  textAlign: 'left',
                  padding: '13px 14px',
                  borderRadius: 12,
                  border: `1.5px solid ${borderColor}`,
                  background: bg,
                  cursor: isAnswered ? 'default' : 'pointer',
                  fontSize: 14,
                  fontWeight: picked || (isAnswered && rightOpt) ? 700 : 500,
                }}
              >
                {optIdx + 1}. {opt}
              </button>
            );
          })}
        </div>

        {isAnswered && (
          <div className={`alert-box ${isCorrect ? 'alert-success' : 'alert-danger'}`}>
            {isCorrect ? (
              <CheckCircleIcon style={{ flexShrink: 0, marginTop: 2 }} />
            ) : (
              <AlertTriangleIcon style={{ flexShrink: 0, marginTop: 2 }} />
            )}
            <div>
              <strong>{isCorrect ? '정답입니다!' : '오답입니다 — 기준을 확인하세요'}</strong>
              <div style={{ marginTop: 3 }}>{current.explanation}</div>
            </div>
          </div>
        )}
      </section>

      {isAnswered && (
        <button type="button" className="btn btn-primary btn-block" onClick={handleNext}>
          {index + 1 === questions.length ? '퀴즈 완료! AI 고객 롤플레이 시작 →' : '다음 문제'}
        </button>
      )}

      <ProductDrawer
        open={drawerOpen}
        focusProductIds={scenario.roleplay?.focusProductIds}
        onClose={() => setDrawerOpen(false)}
      />
    </div>
  );
}

