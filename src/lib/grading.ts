import type {
  EssayComponentScore,
  EssayQuestion,
  EssayResult,
  MCOption,
  MCQuestion,
  SubmissionStatus,
} from '../types';

export function normalizeMCOption(value: string | undefined | null): MCOption {
  const upper = String(value || '').trim().toUpperCase();
  if (upper === 'A' || upper === 'B' || upper === 'C' || upper === 'D') {
    return upper;
  }
  return '';
}

export function calculateMcScore(
  mcAnswers: MCOption[],
  mcQuestions: MCQuestion[]
): { correctCount: number; score: number } {
  let correctCount = 0;
  for (let i = 0; i < 40; i++) {
    const q = mcQuestions.find((item) => item.number === i + 1) || mcQuestions[i];
    const studentAns = normalizeMCOption(mcAnswers[i]);
    const keyAns = normalizeMCOption(q?.correctAnswer);
    if (studentAns && keyAns && studentAns === keyAns) {
      correctCount += 1;
    }
  }
  // 1 point per correct answer, 0 for wrong/blank, max 40
  return { correctCount, score: correctCount };
}

export function calculateEssayQuestionTotal(
  components: EssayComponentScore[],
  maxScore: number
): number {
  const sum = components.reduce((acc, c) => {
    const safeScore = Math.max(0, Math.min(c.maxScore, Number(c.score) || 0));
    return acc + safeScore;
  }, 0);
  return Math.min(maxScore, sum);
}

export function calculateEssayTotal(essayResults: EssayResult[]): number {
  const sum = essayResults.reduce((acc, item) => acc + (Number(item.totalScore) || 0), 0);
  return Math.min(30, sum);
}

export function calculateTotals(mcScore: number, essayScore: number): {
  totalScore: number;
  finalGrade: number;
} {
  const safeMc = Math.max(0, Math.min(40, Number(mcScore) || 0));
  const safeEssay = Math.max(0, Math.min(30, Number(essayScore) || 0));
  // Do NOT round intermediate scores before summing
  const totalScore = safeMc + safeEssay;
  // Nilai akhir = (Total skor / 70) * 100, rounded only for display/2 decimals
  const finalGrade = Math.round(((totalScore / 70) * 100) * 100) / 100;
  return { totalScore, finalGrade };
}

export function formatIndonesianScore(num: number, decimals = 2): string {
  const fixed = (Number(num) || 0).toFixed(decimals);
  return fixed.replace('.', ',');
}

export function formatCleanNumber(num: number): string {
  const n = Number(num) || 0;
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace('.', ',');
}

export function buildEmptyEssayResults(essayQuestions: EssayQuestion[]): EssayResult[] {
  return essayQuestions.map((q) => ({
    questionNumber: q.number,
    ocrText: '',
    status: 'otomatis',
    components: q.rubricComponents.map((c) => ({
      id: c.id,
      label: c.label,
      maxScore: c.maxScore,
      score: 0,
      reason: '',
    })),
    totalScore: 0,
    maxScore: q.maxScore,
    feedback: '',
    aiFeedback: '',
  }));
}

export function deriveSubmissionStatus(
  mcAnswers: MCOption[],
  essayResults: EssayResult[],
  hasAttemptedGrading: boolean
): SubmissionStatus {
  if (!hasAttemptedGrading) {
    const anyMc = mcAnswers.some((a) => a !== '');
    const anyEssay = essayResults.some((e) => e.ocrText.trim() !== '' || e.totalScore > 0);
    if (!anyMc && !anyEssay) return 'belum_dikoreksi';
  }
  const needsVerify = essayResults.some((e) => e.status === 'perlu_verifikasi');
  return needsVerify ? 'perlu_verifikasi' : 'selesai';
}
