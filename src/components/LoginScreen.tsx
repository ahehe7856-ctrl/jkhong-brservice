import { useState, type FormEvent } from 'react';
import brLogo from '../assets/br-logo.png';
import { RANKS } from '../data/catalog';
import type { RankId, UserProfile } from '../types';
import { CheckCircleIcon, SparklesIcon } from './Icons';

interface LoginScreenProps {
  initialUser: UserProfile | null;
  onStart: (user: UserProfile) => void;
}

export function LoginScreen({ initialUser, onStart }: LoginScreenProps) {
  const [nameOrId, setNameOrId] = useState(initialUser?.nameOrId ?? '');
  const [selectedRank, setSelectedRank] = useState<RankId>(initialUser?.rankId ?? 'partner');
  const [error, setError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = nameOrId.trim();
    if (!trimmed) {
      setError('이름 또는 사번을 입력해 주세요.');
      return;
    }
    onStart({
      nameOrId: trimmed,
      rankId: selectedRank,
      createdAt: initialUser?.createdAt ?? new Date().toISOString(),
    });
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <section className="card card-highlight">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
              <span className="badge badge-pink">
                <SparklesIcon width={13} height={13} /> 직영점 서비스 시뮬레이터
              </span>
              <span className="badge badge-navy">5~10분 학습</span>
            </div>
            <h1 style={{ fontSize: 22, fontWeight: 800, color: 'var(--br-navy)', lineHeight: 1.3 }}>
              배스킨라빈스
              <br />
              서비스 레벨업{' '}
              <span style={{ color: 'var(--br-pink)', fontWeight: 900 }}>(BR LEVEL-UP)</span>
            </h1>
          </div>
          <img
            src={brLogo}
            alt="Baskin-Robbins 로고"
            style={{
              width: 84,
              height: 84,
              objectFit: 'contain',
              flexShrink: 0,
            }}
          />
        </div>
        <p style={{ fontSize: 13.5, color: 'var(--text-sub)', marginTop: 8 }}>
          <strong>“We make people happy”</strong> · 한 달 31일 내내 새로운 맛을 선사하는 배스킨라빈스의 시그니처 서비스를 안전하게 반복 연습하고 AI 코치의 즉시 피드백을 받아보세요.
        </p>
      </section>

      <div className="alert-box alert-info">
        <div>
          <strong>학습 전용 안내 (비공개 원칙)</strong>
          <div style={{ marginTop: 2 }}>
            모든 점수와 대화 기록은 <strong>본인 학습 확인용으로만</strong> 사용되며 인사평가에 반영되지 않습니다. 관리자에게 개인 점수는 공개되지 않습니다.
          </div>
        </div>
      </div>

      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <label htmlFor="name-or-id" style={{ fontSize: 14, fontWeight: 700, color: 'var(--br-navy)' }}>
          1. 이름 또는 사번
        </label>
        <input
          id="name-or-id"
          type="text"
          className="input-field"
          placeholder="예: 홍길동 또는 BR202601"
          value={nameOrId}
          onChange={(e) => {
            setNameOrId(e.target.value);
            if (error) setError('');
          }}
        />
        {error && <div style={{ fontSize: 12.5, color: 'var(--danger)', fontWeight: 600 }}>{error}</div>}
      </section>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--br-navy)', paddingInline: 2 }}>
          2. 현재 직급 선택 (맞춤 시뮬레이션이 열립니다)
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {RANKS.map((rank) => {
            const active = selectedRank === rank.id;
            return (
              <button
                key={rank.id}
                type="button"
                onClick={() => setSelectedRank(rank.id)}
                className="card"
                style={{
                  textAlign: 'left',
                  cursor: 'pointer',
                  border: active ? `2px solid ${rank.color}` : '1px solid var(--border)',
                  background: active ? rank.badgeBg : '#fff',
                  padding: 14,
                  transition: 'border-color 0.15s, background 0.15s',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                    marginBottom: 6,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <strong style={{ fontSize: 16, color: 'var(--br-navy)' }}>{rank.name}</strong>
                    <span
                      className="badge"
                      style={{ background: '#fff', color: rank.color, border: `1px solid ${rank.color}33` }}
                    >
                      {rank.competencyLevel}
                    </span>
                  </div>
                  {active && <CheckCircleIcon style={{ color: rank.color }} />}
                </div>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-main)', marginBottom: 3 }}>
                  {rank.learningTopic}
                </div>
                <p style={{ fontSize: 12.5, color: 'var(--text-sub)', lineHeight: 1.45 }}>
                  {rank.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      <button type="submit" className="btn btn-primary btn-block" style={{ fontSize: 16, minHeight: 50 }}>
        학습 시작하기
      </button>
    </form>
  );
}

