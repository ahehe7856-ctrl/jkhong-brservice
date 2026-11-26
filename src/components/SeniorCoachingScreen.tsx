import { useState, type FormEvent } from 'react';
import { fetchSessionEvaluation } from '../services/aiService';
import type { FeedbackReport, Scenario } from '../types';
import { LightbulbIcon } from './Icons';

interface SeniorCoachingScreenProps {
  scenario: Scenario;
  onFinish: (report: FeedbackReport) => void;
}

export function SeniorCoachingScreen({ scenario, onFinish }: SeniorCoachingScreenProps) {
  const coaching = scenario.coachingCase;
  const [coachingText, setCoachingText] = useState('');
  const [showTips, setShowTips] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!coaching) {
    return <div className="card">사례 데이터가 없습니다.</div>;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (coachingText.trim().length < 10) {
      setError('직원에게 건넬 코칭 멘트를 최소 10자 이상 작성해 주세요.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const report = await fetchSessionEvaluation({
        scenario,
        messages: [],
        coachingInput: coachingText.trim(),
      });
      onFinish(report);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <section className="card card-highlight">
        <span className="badge badge-navy">시니어 · 코칭·운영 판단형 (F-04)</span>
        <h2 style={{ fontSize: 18, fontWeight: 800, color: 'var(--br-navy)', marginTop: 6 }}>
          {scenario.title}
        </h2>
        <p style={{ fontSize: 13.5, color: 'var(--text-sub)', marginTop: 6 }}>{coaching.context}</p>
        {coaching.promotionNote && (
          <div
            style={{
              marginTop: 8,
              background: '#fff',
              borderRadius: 10,
              padding: '8px 10px',
              fontSize: 12.5,
              color: 'var(--br-pink)',
              fontWeight: 600,
              border: '1px solid var(--br-pink-border)',
            }}
          >
            {coaching.promotionNote}
          </div>
        )}
      </section>

      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--br-navy)' }}>
          매장 응대 사례 (대화문)
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {coaching.dialogue.map((line, idx) => {
            const isStaff = line.speaker === '직원' || line.speaker === '매니저';
            return (
              <div
                key={idx}
                style={{
                  padding: '10px 12px',
                  borderRadius: 11,
                  background: isStaff ? '#f5f3ff' : '#f8fafc',
                  border: `1px solid ${isStaff ? '#ddd6fe' : 'var(--border)'}`,
                  fontSize: 13.5,
                }}
              >
                <strong style={{ color: isStaff ? '#6d28d9' : 'var(--br-navy)', marginRight: 6 }}>
                  [{line.speaker}]
                </strong>
                <span>{line.text}</span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <label htmlFor="coaching-input" style={{ fontSize: 14, fontWeight: 800, color: 'var(--br-navy)' }}>
            시니어 매니저 코칭 멘트 작성
          </label>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setShowTips((v) => !v)}
            style={{ minHeight: 30, fontSize: 12 }}
          >
            <LightbulbIcon width={14} height={14} /> {showTips ? '가이드 닫기' : '코칭 힌트'}
          </button>
        </div>

        {showTips && (
          <div className="alert-box alert-info" style={{ flexDirection: 'column', gap: 4 }}>
            <strong>코칭 작성 포인트 (인정 + 구체적 행동 + 운영/프로모션 연계)</strong>
            <ul style={{ margin: '4px 0 0 16px', padding: 0 }}>
              {coaching.coachingTips.map((tip, idx) => (
                <li key={idx} style={{ fontSize: 12.5 }}>
                  {tip}
                </li>
              ))}
            </ul>
          </div>
        )}

        <textarea
          id="coaching-input"
          rows={6}
          className="textarea-field"
          placeholder="직원의 노력/강점을 먼저 인정한 뒤, 무엇이 문제인지 진단하고 현장에서 바로 쓸 구체적인 대안 멘트와 매장 운영 팁을 적어보세요."
          value={coachingText}
          onChange={(e) => {
            setCoachingText(e.target.value);
            if (error) setError('');
          }}
        />
        {error && <div style={{ fontSize: 12.5, color: 'var(--danger)', fontWeight: 600 }}>{error}</div>}

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-muted)' }}>
          <span>평가 기준: 문제 진단 · 구체성/균형 · 프로모션/VOC 연계</span>
          <span>{coachingText.length}자</span>
        </div>
      </section>

      <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
        {submitting ? 'AI가 코칭 품질을 평가하는 중...' : '코칭 멘트 제출 및 AI 평가 받기'}
      </button>
    </form>
  );
}

