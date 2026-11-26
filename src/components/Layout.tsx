import type { ReactNode } from 'react';
import { getRankMeta } from '../data/catalog';
import type { AppScreen, UserProfile } from '../types';
import { ArrowLeftIcon, ChartIcon, HomeIcon, WrenchIcon } from './Icons';

interface LayoutProps {
  user: UserProfile | null;
  currentScreen: AppScreen;
  title?: string;
  showBack?: boolean;
  onBack?: () => void;
  onNavigate: (screen: AppScreen) => void;
  onSwitchRank: () => void;
  children: ReactNode;
}

export function Layout({
  user,
  currentScreen,
  title,
  showBack,
  onBack,
  onNavigate,
  onSwitchRank,
  children,
}: LayoutProps) {
  const rankMeta = user ? getRankMeta(user.rankId) : null;
  const showBottomNav =
    user !== null &&
    ['home', 'survey-history', 'educator-tools'].includes(currentScreen);

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand-mark">
          {showBack && onBack ? (
            <button
              type="button"
              className="btn-ghost"
              onClick={onBack}
              aria-label="뒤로 가기"
              style={{ padding: '4px 6px', minHeight: 34 }}
            >
              <ArrowLeftIcon />
            </button>
          ) : (
            <div className="brand-pill">BR</div>
          )}
          <div>
            <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--br-navy)', lineHeight: 1.2 }}>
              {title ?? 'BR Service Level-Up'}
            </div>
            {user && rankMeta && (
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                {user.nameOrId} · {rankMeta.name}
              </div>
            )}
          </div>
        </div>

        {user && currentScreen !== 'login' && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onSwitchRank}
            style={{ fontSize: 12, padding: '4px 10px', minHeight: 32 }}
          >
            직급/사용자 변경
          </button>
        )}
      </header>

      <main className="app-main" style={{ paddingBottom: showBottomNav ? 88 : 28 }}>
        {children}
      </main>

      {showBottomNav && (
        <nav className="app-bottom-nav" aria-label="주 메뉴">
          <button
            type="button"
            className={`nav-item ${currentScreen === 'home' ? 'active' : ''}`}
            onClick={() => onNavigate('home')}
          >
            <HomeIcon />
            <span>연습 홈</span>
          </button>
          <button
            type="button"
            className={`nav-item ${currentScreen === 'survey-history' ? 'active' : ''}`}
            onClick={() => onNavigate('survey-history')}
          >
            <ChartIcon />
            <span>내 학습 기록</span>
          </button>
          <button
            type="button"
            className={`nav-item ${currentScreen === 'educator-tools' ? 'active' : ''}`}
            onClick={() => onNavigate('educator-tools')}
          >
            <WrenchIcon />
            <span>교육팀 도구</span>
          </button>
        </nav>
      )}
    </div>
  );
}

