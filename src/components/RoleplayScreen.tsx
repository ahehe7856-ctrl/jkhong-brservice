import { useEffect, useRef, useState, type FormEvent } from 'react';
import { fetchCustomerRoleplayReply, fetchSessionEvaluation } from '../services/aiService';
import { buildOpeningCustomerMessage, generateRandomPersona } from '../services/localAiEngine';
import type { ChatMessage, CustomerPersona, FeedbackReport, Scenario } from '../types';
import { BookOpenIcon, LightbulbIcon, SendIcon, ShuffleIcon } from './Icons';
import { ProductDrawer } from './ProductDrawer';

interface RoleplayScreenProps {
  scenario: Scenario;
  branchContext?: string;
  onQuotaUpdate: (remaining: number) => void;
  onFinish: (report: FeedbackReport) => void;
}

export function RoleplayScreen({
  scenario,
  branchContext,
  onQuotaUpdate,
  onFinish,
}: RoleplayScreenProps) {
  const maxTurns = scenario.roleplay?.maxTurns ?? 5;
  const [initialPersona] = useState<CustomerPersona>(() => generateRandomPersona());
  const [persona, setPersona] = useState<CustomerPersona>(initialPersona);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'init-1',
      role: 'customer',
      text: buildOpeningCustomerMessage(scenario, initialPersona),
      timestamp: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const [input, setInput] = useState('');
  const [turnCount, setTurnCount] = useState(0);
  const [isTyping, setIsTyping] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [conversationEnded, setConversationEnded] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [lastAiMode, setLastAiMode] = useState<'openai' | 'local-demo'>('local-demo');
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleShufflePersona = () => {
    if (turnCount > 0 || isTyping) return;
    const nextPersona = generateRandomPersona(Math.floor(Math.random() * 50));
    setPersona(nextPersona);
    setMessages([
      {
        id: `init-${Date.now()}`,
        role: 'customer',
        text: buildOpeningCustomerMessage(scenario, nextPersona),
        timestamp: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isTyping || conversationEnded) return;

    const nowTime = new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
    const empMsg: ChatMessage = {
      id: `emp-${Date.now()}`,
      role: 'employee',
      text: trimmed,
      timestamp: nowTime,
    };

    const nextMessages = [...messages, empMsg];
    const nextTurn = turnCount + 1;
    setMessages(nextMessages);
    setTurnCount(nextTurn);
    setInput('');
    setIsTyping(true);

    try {
      const res = await fetchCustomerRoleplayReply({
        scenario,
        persona,
        messages: nextMessages,
        turnCount: nextTurn,
      });
      setLastAiMode(res.aiMode);
      onQuotaUpdate(res.remainingCalls);

      const custMsg: ChatMessage = {
        id: `cust-${Date.now()}`,
        role: 'customer',
        text: res.reply,
        timestamp: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, custMsg]);
      if (res.shouldEnd || nextTurn >= maxTurns) {
        setConversationEnded(true);
      }
    } finally {
      setIsTyping(false);
    }
  };

  const handleEndAndEvaluate = async () => {
    setIsEvaluating(true);
    try {
      const report = await fetchSessionEvaluation({
        scenario,
        messages,
        persona,
      });
      onFinish(report);
    } finally {
      setIsEvaluating(false);
    }
  };

  const remainingTurns = Math.max(0, maxTurns - turnCount);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* 고객 프로필 & 남은 턴 수 */}
      <section className="card card-highlight" style={{ padding: 13 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
            marginBottom: 6,
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            <span className="badge badge-pink">성향: {persona.mood}</span>
            <span className="badge badge-navy">상황: {persona.situation}</span>
          </div>
          <span className="badge badge-neutral">
            남은 턴 {remainingTurns} / {maxTurns}
          </span>
        </div>

        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--br-navy)' }}>
          {persona.customerName} 고객 · {scenario.title}
        </div>
        <p style={{ fontSize: 12, color: 'var(--text-sub)', marginTop: 2 }}>
          {persona.profileSummary}
        </p>
        {branchContext && (
          <div style={{ fontSize: 11.5, color: 'var(--br-pink)', marginTop: 4, fontWeight: 600 }}>
            연결 상황: {branchContext}
          </div>
        )}

        <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setShowHint((v) => !v)}
            style={{ minHeight: 32, fontSize: 12 }}
          >
            <LightbulbIcon width={14} height={14} /> {showHint ? '힌트 숨기기' : '서비스 기준 힌트'}
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setDrawerOpen(true)}
            style={{ minHeight: 32, fontSize: 12 }}
          >
            <BookOpenIcon width={14} height={14} /> BR 서비스·제품 기준표
          </button>
          {turnCount === 0 && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleShufflePersona}
              style={{ minHeight: 32, fontSize: 12 }}
            >
              <ShuffleIcon width={13} height={13} /> 페르소나 바꾸기
            </button>
          )}
        </div>

        {showHint && (
          <div className="alert-box alert-info" style={{ marginTop: 8, padding: '8px 10px', fontSize: 12.5 }}>
            {scenario.roleplay?.hintLine ?? '고객의 상황을 먼저 확인하고 정확한 정보와 대안을 안내하세요.'}
          </div>
        )}
      </section>

      {/* 채팅창 */}
      <section
        className="card"
        style={{
          minHeight: 280,
          maxHeight: 380,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          background: '#f8f7fb',
          padding: 12,
        }}
      >
        {messages.map((msg) => {
          const isEmp = msg.role === 'employee';
          return (
            <div
              key={msg.id}
              style={{
                alignSelf: isEmp ? 'flex-end' : 'flex-start',
                maxWidth: '84%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: isEmp ? 'flex-end' : 'flex-start',
              }}
            >
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 3 }}>
                {isEmp ? '나 (직원)' : `${persona.customerName} 고객`} · {msg.timestamp}
              </div>
              <div
                style={{
                  padding: '10px 13px',
                  borderRadius: isEmp ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
                  background: isEmp ? 'var(--br-navy)' : '#ffffff',
                  color: isEmp ? '#ffffff' : 'var(--text-main)',
                  border: isEmp ? 'none' : '1px solid var(--border)',
                  fontSize: 14,
                  lineHeight: 1.45,
                  boxShadow: 'var(--shadow-sm)',
                }}
              >
                {msg.text}
              </div>
            </div>
          );
        })}

        {isTyping && (
          <div style={{ alignSelf: 'flex-start', padding: '8px 12px', background: '#fff', borderRadius: 12, border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: 'var(--text-muted)' }}>
              <span>고객이 응답을 입력 중입니다</span>
              <span className="typing-dots">
                <span />
                <span />
                <span />
              </span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </section>

      {/* 입력창 또는 종료 안내 */}
      {!conversationEnded ? (
        <form onSubmit={handleSend} style={{ display: 'flex', gap: 8 }}>
          <input
            type="text"
            className="input-field"
            placeholder="고객에게 건넬 응대 멘트를 입력하세요..."
            value={input}
            disabled={isTyping || isEvaluating}
            onChange={(e) => setInput(e.target.value)}
            style={{ flex: 1 }}
          />
          <button
            type="submit"
            className="btn btn-primary"
            disabled={!input.trim() || isTyping || isEvaluating}
            aria-label="응대 전송"
            style={{ padding: '0 14px', flexShrink: 0 }}
          >
            <SendIcon />
          </button>
        </form>
      ) : (
        <div className="alert-box alert-success">
          <div>
            <strong>고객 응대 대화가 완료되었습니다.</strong>
            <div>아래 버튼을 눌러 AI 루브릭 피드백을 확인하세요.</div>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
          엔진: {lastAiMode === 'openai' ? 'OpenAI 실시간' : '로컬 페르소나 시뮬레이터'}
        </span>
        <button
          type="button"
          className={`btn ${conversationEnded ? 'btn-primary btn-block' : 'btn-navy btn-sm'}`}
          disabled={turnCount === 0 || isTyping || isEvaluating}
          onClick={handleEndAndEvaluate}
        >
          {isEvaluating ? '피드백 생성 중...' : '응대 종료 및 피드백 받기'}
        </button>
      </div>

      <ProductDrawer
        open={drawerOpen}
        focusProductIds={scenario.roleplay?.focusProductIds}
        onClose={() => setDrawerOpen(false)}
      />
    </div>
  );
}
