import { useMemo, useState } from 'react';
import { DiagnosticScreen } from './components/DiagnosticScreen';
import { EducatorToolsScreen } from './components/EducatorToolsScreen';
import { FeedbackScreen } from './components/FeedbackScreen';
import { HomeScreen } from './components/HomeScreen';
import { JuniorBranchScreen } from './components/JuniorBranchScreen';
import { Layout } from './components/Layout';
import { LoginScreen } from './components/LoginScreen';
import { NewbieQuizScreen } from './components/NewbieQuizScreen';
import { PartnerSequenceScreen } from './components/PartnerSequenceScreen';
import { RoleplayScreen } from './components/RoleplayScreen';
import { SeniorCoachingScreen } from './components/SeniorCoachingScreen';
import { SurveyAndHistoryScreen } from './components/SurveyAndHistoryScreen';
import { BASE_SCENARIOS } from './data/catalog';
import {
  appendSession,
  appendSurvey,
  clearUserProfile,
  deleteCustomScenario,
  getRemainingDailyAiCalls,
  loadCustomScenarios,
  loadDiagnostics,
  loadSessions,
  loadSurveys,
  loadUserProfile,
  resetAllLearningData,
  saveCustomScenario,
  saveDiagnostic,
  saveUserProfile,
} from './services/storage';
import type {
  AppScreen,
  DiagnosticResult,
  FeedbackReport,
  Scenario,
  SessionRecord,
  SurveyResponse,
  UserProfile,
} from './types';

export function App() {
  const [user, setUser] = useState<UserProfile | null>(() => loadUserProfile());
  const [screen, setScreen] = useState<AppScreen>(() => (loadUserProfile() ? 'home' : 'login'));

  const [sessions, setSessions] = useState<SessionRecord[]>(() => loadSessions());
  const [diagnostics, setDiagnostics] = useState(() => loadDiagnostics());
  const [surveys, setSurveys] = useState<SurveyResponse[]>(() => loadSurveys());
  const [customScenarios, setCustomScenarios] = useState<Scenario[]>(() => loadCustomScenarios());
  const [remainingAiCalls, setRemainingAiCalls] = useState<number>(() =>
    getRemainingDailyAiCalls()
  );

  const [activeScenario, setActiveScenario] = useState<Scenario | null>(null);
  const [diagnosticType, setDiagnosticType] = useState<'pre' | 'post'>('pre');
  const [branchContext, setBranchContext] = useState<string | undefined>(undefined);
  const [activeReport, setActiveReport] = useState<FeedbackReport | null>(null);
  const [pendingSurveyScenarioId, setPendingSurveyScenarioId] = useState<string | null>(null);
  const [sessionRetryKey, setSessionRetryKey] = useState(0);

  const rankScenarios = useMemo(() => {
    if (!user) return [];
    const all = [...customScenarios, ...BASE_SCENARIOS];
    return all.filter((s) => s.rankId === user.rankId);
  }, [user, customScenarios]);

  const handleLoginStart = (profile: UserProfile) => {
    saveUserProfile(profile);
    setUser(profile);
    setScreen('home');
  };

  const handleSwitchRank = () => {
    clearUserProfile();
    setActiveScenario(null);
    setActiveReport(null);
    setPendingSurveyScenarioId(null);
    setScreen('login');
  };

  const handleStartScenario = (scenario: Scenario) => {
    // If scenario rank differs (e.g. launching from Educator VOC tab), switch user rank smoothly
    if (user && scenario.rankId !== user.rankId) {
      const updated = { ...user, rankId: scenario.rankId };
      saveUserProfile(updated);
      setUser(updated);
    }
    setActiveScenario(scenario);
    setBranchContext(undefined);
    setActiveReport(null);
    setSessionRetryKey((k) => k + 1);

    if (scenario.mode === 'sequence') {
      setScreen('partner-sequence');
    } else if (scenario.mode === 'quiz-roleplay') {
      setScreen('newbie-quiz');
    } else if (scenario.mode === 'branch-roleplay') {
      setScreen('junior-branch');
    } else {
      setScreen('senior-coaching');
    }
  };

  const handleCompleteReport = (report: FeedbackReport) => {
    const newRecord: SessionRecord = {
      id: `sess-${Date.now()}`,
      scenarioId: report.scenarioId,
      scenarioTitle: report.scenarioTitle,
      rankId: report.rankId,
      score: report.totalScore,
      relearningRequired: report.relearningRequired,
      missedCriteriaTags: report.missedCriteriaTags,
      completedAt: new Date().toISOString(),
      feedback: report,
    };
    const nextSessions = appendSession(newRecord);
    setSessions(nextSessions);
    setRemainingAiCalls(getRemainingDailyAiCalls());
    setActiveReport(report);
    setScreen('feedback');
  };

  const handleRetryScenario = () => {
    if (!activeScenario) return;
    handleStartScenario(activeScenario);
  };

  const handleGoToSurvey = () => {
    if (activeReport) {
      setPendingSurveyScenarioId(activeReport.scenarioId);
    }
    setScreen('survey-history');
  };

  const handleCompleteDiagnostic = (result: DiagnosticResult) => {
    if (!user) return;
    saveDiagnostic(user.rankId, result);
    setDiagnostics(loadDiagnostics());
    setScreen('home');
  };

  const handleSubmitSurvey = (survey: SurveyResponse) => {
    const next = appendSurvey(survey);
    setSurveys(next);
    setPendingSurveyScenarioId(null);
  };

  const handleSaveCustomScenario = (scenario: Scenario) => {
    setCustomScenarios(saveCustomScenario(scenario));
  };

  const handleDeleteCustomScenario = (id: string) => {
    setCustomScenarios(deleteCustomScenario(id));
  };

  const handleResetAll = () => {
    resetAllLearningData();
    setSessions([]);
    setDiagnostics(loadDiagnostics());
    setSurveys([]);
    setCustomScenarios([]);
    setRemainingAiCalls(getRemainingDailyAiCalls());
    setPendingSurveyScenarioId(null);
  };

  const screenTitleMap: Record<AppScreen, string> = {
    login: 'BR LEVEL-UP',
    home: 'BR LEVEL-UP · 연습 홈',
    diagnostic: diagnosticType === 'pre' ? '사전 진단' : '사후 진단',
    'partner-sequence': '파트너 시뮬레이션',
    'newbie-quiz': '신입 제품 퀴즈',
    'junior-branch': '주니어 상황 분기',
    'senior-coaching': '시니어 코칭 평가',
    roleplay: 'AI 고객 롤플레이',
    feedback: 'AI 피드백 리포트',
    'survey-history': '설문 · 내 학습 기록',
    'educator-tools': '교육팀 도구 (VOC · 품질검증)',
  };

  const canGoBack = ['diagnostic', 'partner-sequence', 'newbie-quiz', 'junior-branch', 'senior-coaching', 'roleplay', 'feedback'].includes(
    screen
  );

  const currentRankDiag = user ? diagnostics[user.rankId] : undefined;

  return (
    <Layout
      user={user}
      currentScreen={screen}
      title={screenTitleMap[screen]}
      showBack={canGoBack}
      onBack={() => setScreen('home')}
      onNavigate={(nextScreen) => {
        if (nextScreen !== 'survey-history') {
          setPendingSurveyScenarioId(null);
        }
        setScreen(nextScreen);
      }}
      onSwitchRank={handleSwitchRank}
    >
      {screen === 'login' && (
        <LoginScreen initialUser={user} onStart={handleLoginStart} />
      )}

      {screen === 'home' && user && (
        <HomeScreen
          user={user}
          scenarios={rankScenarios}
          sessions={sessions}
          preDiagnostic={currentRankDiag?.pre}
          postDiagnostic={currentRankDiag?.post}
          remainingAiCalls={remainingAiCalls}
          onSelectScenario={handleStartScenario}
          onStartDiagnostic={(type) => {
            setDiagnosticType(type);
            setScreen('diagnostic');
          }}
        />
      )}

      {screen === 'diagnostic' && user && (
        <DiagnosticScreen
          type={diagnosticType}
          preResult={currentRankDiag?.pre}
          onComplete={handleCompleteDiagnostic}
          onCancel={() => setScreen('home')}
        />
      )}

      {screen === 'partner-sequence' && activeScenario && (
        <PartnerSequenceScreen
          key={`${activeScenario.id}-${sessionRetryKey}`}
          scenario={activeScenario}
          onFinish={handleCompleteReport}
        />
      )}

      {screen === 'newbie-quiz' && activeScenario && (
        <NewbieQuizScreen
          key={`${activeScenario.id}-${sessionRetryKey}`}
          scenario={activeScenario}
          onProceedToRoleplay={() => setScreen('roleplay')}
        />
      )}

      {screen === 'junior-branch' && activeScenario && (
        <JuniorBranchScreen
          key={`${activeScenario.id}-${sessionRetryKey}`}
          scenario={activeScenario}
          onProceedToRoleplay={(summary) => {
            setBranchContext(summary);
            setScreen('roleplay');
          }}
        />
      )}

      {screen === 'senior-coaching' && activeScenario && (
        <SeniorCoachingScreen
          key={`${activeScenario.id}-${sessionRetryKey}`}
          scenario={activeScenario}
          onFinish={handleCompleteReport}
        />
      )}

      {screen === 'roleplay' && activeScenario && (
        <RoleplayScreen
          key={`${activeScenario.id}-rp-${sessionRetryKey}`}
          scenario={activeScenario}
          branchContext={branchContext}
          onQuotaUpdate={setRemainingAiCalls}
          onFinish={handleCompleteReport}
        />
      )}

      {screen === 'feedback' && activeReport && (
        <FeedbackScreen
          report={activeReport}
          onRetry={handleRetryScenario}
          onGoToSurvey={handleGoToSurvey}
        />
      )}

      {screen === 'survey-history' && user && (
        <SurveyAndHistoryScreen
          user={user}
          pendingSurveyScenarioId={pendingSurveyScenarioId}
          scenarios={rankScenarios}
          sessions={sessions}
          surveys={surveys}
          preDiagnostic={currentRankDiag?.pre}
          postDiagnostic={currentRankDiag?.post}
          onSubmitSurvey={handleSubmitSurvey}
          onSkipSurveyToHome={() => {
            setPendingSurveyScenarioId(null);
            setScreen('home');
          }}
          onResetAllData={handleResetAll}
        />
      )}

      {screen === 'educator-tools' && (
        <EducatorToolsScreen
          customScenarios={customScenarios}
          onSaveCustomScenario={handleSaveCustomScenario}
          onDeleteCustomScenario={handleDeleteCustomScenario}
          onPlayScenario={handleStartScenario}
        />
      )}
    </Layout>
  );
}

export default App;
