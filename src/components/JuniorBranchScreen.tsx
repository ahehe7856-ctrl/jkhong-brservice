import { useState } from 'react';
import type { BranchChoice, Scenario } from '../types';

interface JuniorBranchScreenProps {
  scenario: Scenario;
  onProceedToRoleplay: (branchSummary: string) => void;
}

export function JuniorBranchScreen({ scenario, onProceedToRoleplay }: JuniorBranchScreenProps) {
  const nodes = scenario.branchNodes ?? {};
  const startId = scenario.branchStartId ?? '';
  const [currentNodeId, setCurrentNodeId] = useState(startId);
  const [history, setHistory] = useState<{ choice: BranchChoice }[]>([]);
  const [lastReaction, setLastReaction] = useState<BranchChoice | null>(null);

  // If custom VOC scenario without branch nodes, jump to roleplay
  if (!startId || !nodes[startId]) {
    return (
      <div className="card card-highlight" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <span className="badge badge-pink">주니어 · 가상 VOC 실전 롤플레이</span>
        <h2 style={{ fontSize: 18, fontWeight: 800, color: 'var(--br-navy)' }}>{scenario.title}</h2>
        <p style={{ fontSize: 13.5, color: 'var(--text-sub)' }}>{scenario.summary}</p>
        <button
          type="button"
          className="btn btn-primary btn-block"
          onClick={() => onProceedToRoleplay(scenario.vocSourceSummary ?? scenario.summary)}
        >
          AI 고객 롤플레이 시작하기
        </button>
      </div>
    );
  }

  const node = nodes[currentNodeId];

  const handlePick = (choice: BranchChoice) => {
    setLastReaction(choice);
    setHistory((prev) => [...prev, { choice }]);
    setCurrentNodeId(choice.nextNodeId);
  };

  const handleRestartBranch = () => {
    setCurrentNodeId(startId);
    setHistory([]);
    setLastReaction(null);
  };

  const outcomeBadge =
    node.outcomeType === 'positive'
      ? { cls: 'badge-success', text: '결말: 긍정적 해결' }
      : node.outcomeType === 'neutral'
      ? { cls: 'badge-warning', text: '결말: 보완 필요' }
      : { cls: 'badge-danger', text: '결말: 고객 이탈 / 불만 심화' };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <section className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="badge badge-navy">주니어 · 분기형 시나리오 (F-03)</span>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>단계 {history.length + 1}</span>
        </div>
        <h2 style={{ fontSize: 17.5, fontWeight: 800, color: 'var(--br-navy)', marginTop: 6 }}>
          {scenario.title}
        </h2>
      </section>

      {lastReaction && (
        <div
          className={`alert-box ${
            lastReaction.qualityTag === 'good'
              ? 'alert-success'
              : lastReaction.qualityTag === 'average'
              ? 'alert-warning'
              : 'alert-danger'
          }`}
        >
          <div>
            <strong>직전 선택 결과</strong>
            <div style={{ marginTop: 3 }}>고객 반응: “{lastReaction.customerReaction}”</div>
            <div style={{ marginTop: 4, fontSize: 12.5, opacity: 0.9 }}>
              코치 노트: {lastReaction.coachNote}
            </div>
          </div>
        </div>
      )}

      <section className="card card-highlight" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {node.isTerminal && (
          <span className={`badge ${outcomeBadge.cls}`} style={{ alignSelf: 'flex-start' }}>
            {outcomeBadge.text}
          </span>
        )}
        <div style={{ fontSize: 12.5, color: 'var(--text-muted)', fontWeight: 600 }}>
          {node.situationNote}
        </div>
        <div
          style={{
            background: '#fff',
            border: '1px solid var(--border)',
            borderRadius: 12,
            padding: 13,
            fontSize: 14.5,
            fontWeight: 600,
            color: 'var(--br-navy)',
          }}
        >
          고객: “{node.customerLine}”
        </div>
      </section>

      {!node.isTerminal && node.choices ? (
        <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--br-navy)', paddingInline: 2 }}>
            어떻게 응대하시겠습니까?
          </div>
          {node.choices.map((choice, idx) => (
            <button
              key={choice.id}
              type="button"
              onClick={() => handlePick(choice)}
              className="card"
              style={{
                textAlign: 'left',
                cursor: 'pointer',
                padding: '13px 14px',
                border: '1.5px solid var(--border)',
                fontSize: 14,
                fontWeight: 600,
                lineHeight: 1.45,
              }}
            >
              <span style={{ color: 'var(--br-pink)', fontWeight: 800, marginRight: 6 }}>
                선택 {idx + 1}.
              </span>
              {choice.text}
            </button>
          ))}
        </section>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button
            type="button"
            className="btn btn-primary btn-block"
            onClick={() =>
              onProceedToRoleplay(
                `${node.situationNote} 고객 마지막 발화: "${node.customerLine}"`
              )
            }
          >
            마지막 장면: AI 고객 롤플레이로 직접 응대하기 →
          </button>
          <button type="button" className="btn btn-secondary btn-block" onClick={handleRestartBranch}>
            다른 선택지 분기 다시 탐색하기
          </button>
        </div>
      )}
    </div>
  );
}

