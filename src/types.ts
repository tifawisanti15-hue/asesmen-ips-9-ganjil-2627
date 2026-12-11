export type MCOption = 'A' | 'B' | 'C' | 'D' | '';

export interface MCQuestion {
  number: number; // 1 - 40
  questionText: string;
  options: {
    a: string;
    b: string;
    c: string;
    d: string;
  };
  correctAnswer: MCOption;
  topic: string;
  indicator: string;
  cognitiveLevel: string;
}

export interface RubricComponent {
  id: string;
  label: string;
  maxScore: number;
  description: string;
}

export interface EssayQuestion {
  number: number; // 41 - 45
  questionText: string;
  topic: string;
  indicator: string;
  cognitiveLevel: string;
  maxScore: number;
  answerKey: string;
  rubricComponents: RubricComponent[];
}

export interface LjkConfig {
  layoutType: 'standar_2_kolom' | 'standar_4_kolom' | 'tabel_kustom' | 'bebas';
  columns: number;
  markStyle: 'silang' | 'lingkaran' | 'hitamkan_lzk' | 'huruf_tulis';
  questionRangeNotes: string;
}

export interface Assessment {
  id: string;
  teacherUid: string;
  title: string;
  subject: string;
  gradeLevel: string;
  academicYear: string;
  teacherName: string;
  schoolName?: string;
  durationMinutes: number;
  kktp: number;
  mcCount: number;
  essayCount: number;
  mcMaxScore: number; // 40
  essayMaxScore: number; // 30
  totalMaxScore: number; // 70
  isConfirmed: boolean;
  sourceExamFileName?: string;
  sourceRubricFileName?: string;
  extractionWarnings?: string[];
  mcQuestions: MCQuestion[];
  essayQuestions: EssayQuestion[];
  ljkConfig?: LjkConfig;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Student {
  id: string;
  teacherUid: string;
  name: string;
  className: string;
  absentNumber: number;
  nis?: string;
  nisn?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EssayComponentScore {
  id: string;
  label: string;
  maxScore: number;
  score: number;
  reason: string;
}

export type EssayGradingStatus = 'otomatis' | 'perlu_verifikasi' | 'manual';

export interface EssayResult {
  questionNumber: number;
  ocrText: string;
  status: EssayGradingStatus;
  components: EssayComponentScore[];
  totalScore: number;
  maxScore: number;
  feedback: string;
  aiFeedback?: string;
}

export type SubmissionStatus = 'belum_dikoreksi' | 'perlu_verifikasi' | 'selesai';

export interface Submission {
  id: string;
  teacherUid: string;
  assessmentId: string;
  studentId: string;
  studentName: string;
  className: string;
  absentNumber: number;
  nis?: string;
  mcAnswers: MCOption[]; // length 40
  mcCorrectCount: number;
  mcScore: number; // 0..40
  mcSheetImagePath?: string;
  essaySheetImagePaths?: string[];
  essayResults: EssayResult[]; // length 5
  essayScore: number; // 0..30
  totalScore: number; // 0..70
  finalGrade: number; // 0..100 (2 decimals)
  teacherNotes?: string;
  gradingStatus: SubmissionStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TeacherProfile {
  uid: string;
  email: string;
  displayName: string;
  schoolName?: string;
  nip?: string;
  defaultKktp?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type AppNavTab =
  | 'dashboard'
  | 'students'
  | 'assessments'
  | 'upload'
  | 'grading'
  | 'results'
  | 'recap'
  | 'analysis'
  | 'settings';
