import { useCallback, useEffect, useRef, useState } from 'react';
import { getRedirectResult, onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  BarChart3,
  BookOpenCheck,
  ClipboardCheck,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { auth } from './lib/firebase';
import {
  ensureTeacherProfile,
  generateSafeId,
  listAssessments,
  listStudents,
  listSubmissions,
  saveAssessment,
  saveStudent,
  saveSubmission,
} from './lib/firestoreRepo';
import { buildOfficialAssessmentDraft } from './data/officialIpsAssessment';
import { buildSampleSubmissions, SAMPLE_STUDENTS_DATA } from './lib/sampleData';
import type { AppNavTab, Assessment, Student, Submission, TeacherProfile } from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginView } from './components/LoginView';
import { DashboardView } from './components/DashboardView';
import { StudentsView } from './components/StudentsView';
import { AssessmentsView } from './components/AssessmentsView';
import { UploadSheetsView } from './components/UploadSheetsView';
import { GradingView } from './components/GradingView';
import { StudentResultView } from './components/StudentResultView';
import { RecapView } from './components/RecapView';
import { AnalysisView } from './components/AnalysisView';
import { SettingsView } from './components/SettingsView';

const NAV_ITEMS: Array<{ id: AppNavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'students', label: 'Data Peserta Didik', icon: Users },
  { id: 'assessments', label: 'Data Asesmen', icon: FileText },
  { id: 'upload', label: 'Unggah Lembar Jawaban', icon: Upload },
  { id: 'grading', label: 'Koreksi Otomatis', icon: ClipboardCheck },
  { id: 'results', label: 'Hasil Koreksi', icon: FileCheck2 },
  { id: 'recap', label: 'Rekapitulasi Nilai', icon: FileSpreadsheet },
  { id: 'analysis', label: 'Analisis Hasil', icon: BarChart3 },
  { id: 'settings', label: 'Pengaturan', icon: Settings },
];

function MainWorkspace() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<TeacherProfile | null>(null);

  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [activeAssessmentId, setActiveAssessmentId] = useState<string>('');
  const [students, setStudents] = useState<Student[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);

  const [activeTab, setActiveTab] = useState<AppNavTab>('dashboard');
  const [focusedStudentId, setFocusedStudentId] = useState<string | undefined>(undefined);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [toast, setToast] = useState<string>('');

  const initAttemptedRef = useRef<string | null>(null);

  useEffect(() => {
    getRedirectResult(auth).catch(() => {
      // Redirect fallback errors are surfaced if user tries again
    });
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setUser(fbUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const loadAllData = useCallback(async (uid: string, preferredAsmId?: string) => {
    setLoadingData(true);
    try {
      const [asmList, stuList] = await Promise.all([listAssessments(uid), listStudents(uid)]);

      let currentAsmList = asmList;
      if (currentAsmList.length === 0 && initAttemptedRef.current !== uid) {
        initAttemptedRef.current = uid;
        const draft = buildOfficialAssessmentDraft(uid, `asm_ips9_${uid.slice(0, 8)}`);
        await saveAssessment(draft, true);
        currentAsmList = await listAssessments(uid);
      }

      setAssessments(currentAsmList);
      setStudents(stuList);

      const targetAsmId = preferredAsmId || activeAssessmentId || currentAsmList[0]?.id || '';
      if (targetAsmId) {
        setActiveAssessmentId(targetAsmId);
        const subList = await listSubmissions(uid, targetAsmId);
        setSubmissions(subList);
      } else {
        setSubmissions([]);
      }
    } finally {
      setLoadingData(false);
    }
  }, [activeAssessmentId]);

  useEffect(() => {
    if (!authReady || !user) return;
    const uid = user.uid;
    ensureTeacherProfile({
      uid,
      email: user.email || '',
      displayName: user.displayName || 'Tifa Wisanti, S.Pd., M.Pd.',
    }).then((prof) => {
      setProfile(prof);
    });
    loadAllData(uid);
  }, [authReady, user?.uid]);

  const activeAssessment =
    assessments.find((a) => a.id === activeAssessmentId) || assessments[0] || null;

  const handleNavigate = (tab: AppNavTab, studentId?: string) => {
    if (studentId) {
      setFocusedStudentId(studentId);
    }
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const handleSeedSampleData = async () => {
    if (!user || !activeAssessment) return;
    setSeeding(true);
    setToast('');
    try {
      // Confirm assessment first so sample grading is consistent
      let confirmedAsm = activeAssessment;
      if (!confirmedAsm.isConfirmed) {
        await saveAssessment({ ...confirmedAsm, isConfirmed: true }, false);
        confirmedAsm = { ...confirmedAsm, isConfirmed: true };
      }

      // Create sample students if needed
      let currentStudents = await listStudents(user.uid);
      if (currentStudents.length === 0) {
        for (const s of SAMPLE_STUDENTS_DATA) {
          await saveStudent(
            {
              id: generateSafeId('stu'),
              teacherUid: user.uid,
              ...s,
            },
            true
          );
        }
        currentStudents = await listStudents(user.uid);
      }

      // Create sample submissions (after assessment and students are committed)
      const existingSubs = await listSubmissions(user.uid, confirmedAsm.id);
      if (existingSubs.length === 0) {
        const sampleSubs = buildSampleSubmissions(user.uid, confirmedAsm, currentStudents);
        for (const sub of sampleSubs) {
          await saveSubmission(sub, true);
        }
      }

      await loadAllData(user.uid, confirmedAsm.id);
      setToast('Data uji coba contoh (termasuk Andi Pratama: PG 32 + Uraian 24 = Nilai 80,00) berhasil dimuat.');
    } finally {
      setSeeding(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-600">
        Memuat sesi CERDAS IPS...
      </div>
    );
  }

  if (!user) {
    return <LoginView />;
  }

  const activeNavMeta = NAV_ITEMS.find((n) => n.id === activeTab);

  return (
    <div className="min-h-screen bg-slate-50 flex overflow-x-hidden">
      {/* Desktop Sidebar (No Print) */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#0F294A] text-white">
        <div className="px-5 py-5 border-b border-white/10 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400 shrink-0">
            <BookOpenCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="font-display text-base font-bold tracking-tight truncate">CERDAS IPS</div>
            <div className="text-[11px] text-slate-300 truncate">Asesmen IPS Kelas IX</div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors text-left whitespace-nowrap ${
                  isActive
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="text-xs">
            <div className="font-semibold text-white truncate">
              {profile?.displayName || user.displayName || 'Guru IPS'}
            </div>
            <div className="text-[11px] text-slate-300 truncate">{user.email}</div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold border border-white/20 text-slate-200 hover:bg-white/10 rounded-lg transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar
          </button>
        </div>
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#0F294A] text-white flex flex-col z-10">
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <BookOpenCheck className="w-5 h-5 text-emerald-400" />
                <span className="font-display font-bold text-base">CERDAS IPS</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold text-left ${
                      isActive
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-white/10">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold border border-white/20 text-slate-200 rounded-lg"
              >
                <LogOut className="w-3.5 h-3.5" />
                Keluar
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar (No Print) */}
        <header className="no-print sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-lg font-bold text-slate-900 truncate">
                {activeNavMeta?.label || 'Dashboard'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {loadingData && (
              <span className="text-xs text-slate-500 hidden sm:inline">Menyinkronkan data...</span>
            )}
            <button
              type="button"
              onClick={() => handleNavigate('upload')}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold bg-[#0F294A] hover:bg-[#173B69] text-white rounded-lg transition-colors whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Input Jawaban</span>
              <span className="sm:hidden">Input</span>
            </button>
          </div>
        </header>

        {/* Page Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {toast && (
            <div className="no-print mb-5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl px-4 py-3 text-xs font-medium flex items-center justify-between gap-3">
              <span>{toast}</span>
              <button type="button" onClick={() => setToast('')} className="p-1">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <DashboardView
              assessment={activeAssessment}
              students={students}
              submissions={submissions}
              onNavigate={handleNavigate}
              onSeedSampleData={handleSeedSampleData}
              seeding={seeding}
            />
          )}

          {activeTab === 'students' && (
            <StudentsView
              teacherUid={user.uid}
              students={students}
              onRefresh={() => loadAllData(user.uid, activeAssessment?.id)}
            />
          )}

          {activeTab === 'assessments' && (
            <AssessmentsView
              teacherUid={user.uid}
              assessment={activeAssessment}
              onRefresh={() => loadAllData(user.uid, activeAssessment?.id)}
            />
          )}

          {activeTab === 'upload' && (
            <UploadSheetsView
              teacherUid={user.uid}
              assessment={activeAssessment}
              students={students}
              submissions={submissions}
              initialStudentId={focusedStudentId}
              onRefresh={() => loadAllData(user.uid, activeAssessment?.id)}
              onNavigate={handleNavigate}
            />
          )}

          {activeTab === 'grading' && (
            <GradingView
              assessment={activeAssessment}
              submissions={submissions}
              initialStudentId={focusedStudentId}
              onRefresh={() => loadAllData(user.uid, activeAssessment?.id)}
              onNavigate={handleNavigate}
            />
          )}

          {activeTab === 'results' && (
            <StudentResultView
              assessment={activeAssessment}
              submissions={submissions}
              initialStudentId={focusedStudentId}
              onNavigate={handleNavigate}
            />
          )}

          {activeTab === 'recap' && (
            <RecapView
              assessment={activeAssessment}
              students={students}
              submissions={submissions}
              onNavigate={handleNavigate}
            />
          )}

          {activeTab === 'analysis' && (
            <AnalysisView
              assessment={activeAssessment}
              submissions={submissions}
              onRefresh={() => loadAllData(user.uid, activeAssessment?.id)}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              teacherUid={user.uid}
              profile={profile}
              assessment={activeAssessment}
              students={students}
              submissions={submissions}
              onRefresh={() => loadAllData(user.uid, activeAssessment?.id)}
              onSeedSampleData={handleSeedSampleData}
              seeding={seeding}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainWorkspace />
    </ErrorBoundary>
  );
}
