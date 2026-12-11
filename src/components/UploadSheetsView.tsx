import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  ImagePlus,
  ScanLine,
  Settings2,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import type {
  AppNavTab,
  Assessment,
  LjkConfig,
  MCOption,
  Student,
  Submission,
} from '../types';
import {
  buildEmptyEssayResults,
  calculateMcScore,
  calculateTotals,
  deriveSubmissionStatus,
  normalizeMCOption,
} from '../lib/grading';
import { gradeEssayApi, ocrEssaySheetsApi, ocrMcSheetApi } from '../lib/api';
import { generateSafeId, saveSubmission } from '../lib/firestoreRepo';
import { DEFAULT_LJK_CONFIG } from '../data/officialIpsAssessment';
import { CameraCaptureModal } from './CameraCaptureModal';

interface Props {
  teacherUid: string;
  assessment: Assessment | null;
  students: Student[];
  submissions: Submission[];
  initialStudentId?: string;
  onRefresh: () => Promise<void>;
  onNavigate: (tab: AppNavTab, studentId?: string) => void;
}

export const UploadSheetsView: React.FC<Props> = ({
  teacherUid,
  assessment,
  students,
  submissions,
  initialStudentId,
  onRefresh,
  onNavigate,
}) => {
  const [selectedStudentId, setSelectedStudentId] = useState<string>(initialStudentId || '');
  const [studentSearch, setStudentSearch] = useState('');
  const [mcMethod, setMcMethod] = useState<'foto' | 'manual'>('foto');

  const [ljkConfig, setLjkConfig] = useState<LjkConfig>(assessment?.ljkConfig || DEFAULT_LJK_CONFIG);
  const [showLjkSettings, setShowLjkSettings] = useState(false);

  const [mcFile, setMcFile] = useState<File | null>(null);
  const [mcPreviewUrl, setMcPreviewUrl] = useState('');
  const [mcSheetImagePath, setMcSheetImagePath] = useState('');
  const [mcAnswers, setMcAnswers] = useState<MCOption[]>(Array(40).fill(''));
  const [uncertainMcNumbers, setUncertainMcNumbers] = useState<number[]>([]);
  const [mcOcrNotes, setMcOcrNotes] = useState('');
  const [ocrMcLoading, setOcrMcLoading] = useState(false);

  const [essayFiles, setEssayFiles] = useState<File[]>([]);
  const [essayPreviewUrls, setEssayPreviewUrls] = useState<string[]>([]);
  const [essaySheetImagePaths, setEssaySheetImagePaths] = useState<string[]>([]);
  const [essayTexts, setEssayTexts] = useState<Record<number, string>>({
    41: '',
    42: '',
    43: '',
    44: '',
    45: '',
  });
  const [essayFlags, setEssayFlags] = useState<Record<number, { needsReview: boolean; note: string }>>({});
  const [ocrEssayLoading, setOcrEssayLoading] = useState(false);

  const [gradingLoading, setGradingLoading] = useState(false);
  const [cameraTarget, setCameraTarget] = useState<'mc' | 'essay' | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const mcInputRef = useRef<HTMLInputElement>(null);
  const mcNativeCameraRef = useRef<HTMLInputElement>(null);
  const essayInputRef = useRef<HTMLInputElement>(null);
  const essayNativeCameraRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialStudentId) {
      setSelectedStudentId(initialStudentId);
    } else if (!selectedStudentId && students.length > 0) {
      setSelectedStudentId(students[0].id);
    }
  }, [initialStudentId, students]);

  const selectedStudent = useMemo(
    () => students.find((s) => s.id === selectedStudentId) || null,
    [students, selectedStudentId]
  );

  const existingSubmission = useMemo(
    () => submissions.find((s) => s.studentId === selectedStudentId) || null,
    [submissions, selectedStudentId]
  );

  // Load existing submission when student changes
  useEffect(() => {
    if (existingSubmission) {
      setMcAnswers([...existingSubmission.mcAnswers]);
      setMcSheetImagePath(existingSubmission.mcSheetImagePath || '');
      setEssaySheetImagePaths(existingSubmission.essaySheetImagePaths || []);
      const nextTexts: Record<number, string> = { 41: '', 42: '', 43: '', 44: '', 45: '' };
      for (const er of existingSubmission.essayResults) {
        nextTexts[er.questionNumber] = er.ocrText || '';
      }
      setEssayTexts(nextTexts);
    } else {
      setMcAnswers(Array(40).fill(''));
      setMcSheetImagePath('');
      setEssaySheetImagePaths([]);
      setEssayTexts({ 41: '', 42: '', 43: '', 44: '', 45: '' });
      setUncertainMcNumbers([]);
      setMcOcrNotes('');
      setEssayFlags({});
    }
    setMcFile(null);
    setMcPreviewUrl('');
    setEssayFiles([]);
    setEssayPreviewUrls([]);
    setFeedback(null);
  }, [selectedStudentId, existingSubmission?.id]);

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.className.toLowerCase().includes(q) ||
        String(s.absentNumber).includes(q)
    );
  }, [students, studentSearch]);

  const liveMcScore = useMemo(() => {
    if (!assessment) return { correctCount: 0, score: 0 };
    return calculateMcScore(mcAnswers, assessment.mcQuestions);
  }, [mcAnswers, assessment]);

  const handleSelectMcFile = (file: File | null) => {
    if (!file) return;
    setMcFile(file);
    setMcPreviewUrl(URL.createObjectURL(file));
  };

  const handleSelectEssayFiles = (files: FileList | File[]) => {
    const arr = Array.from(files).slice(0, 5);
    setEssayFiles((prev) => [...prev, ...arr].slice(0, 5));
    setEssayPreviewUrls((prev) => [...prev, ...arr.map((f) => URL.createObjectURL(f))].slice(0, 5));
  };

  const handleRunMcOcr = async () => {
    if (!mcFile) {
      setFeedback({ type: 'error', text: 'Pilih atau ambil foto lembar jawaban PG terlebih dahulu.' });
      return;
    }
    setOcrMcLoading(true);
    setFeedback(null);
    try {
      const res = await ocrMcSheetApi(mcFile, ljkConfig);
      setMcSheetImagePath(res.imagePath);
      setMcAnswers(res.answers.map((a) => normalizeMCOption(a)));
      setUncertainMcNumbers(res.uncertainNumbers || []);
      setMcOcrNotes(res.notes || '');
      setFeedback({
        type: 'success',
        text: 'Pembacaan OCR PG nomor 1–40 selesai. Periksa nomor yang ditandai atau perbaiki bila ada yang keliru.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal membaca foto lembar PG.',
      });
    } finally {
      setOcrMcLoading(false);
    }
  };

  const handleRunEssayOcr = async () => {
    if (essayFiles.length === 0) {
      setFeedback({ type: 'error', text: 'Pilih atau ambil foto lembar jawaban uraian terlebih dahulu.' });
      return;
    }
    setOcrEssayLoading(true);
    setFeedback(null);
    try {
      const res = await ocrEssaySheetsApi(essayFiles);
      setEssaySheetImagePaths(res.imagePaths);
      const nextTexts = { ...essayTexts };
      const nextFlags: Record<number, { needsReview: boolean; note: string }> = {};
      for (const item of res.items) {
        nextTexts[item.questionNumber] = item.ocrText;
        nextFlags[item.questionNumber] = {
          needsReview: item.needsReview,
          note: item.legibilityNotes,
        };
      }
      setEssayTexts(nextTexts);
      setEssayFlags(nextFlags);
      setFeedback({
        type: 'success',
        text: 'Transkripsi tulisan tangan uraian (41–45) selesai! Periksa dan edit teks bila ada salah baca sebelum koreksi otomatis.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal membaca tulisan tangan uraian.',
      });
    } finally {
      setOcrEssayLoading(false);
    }
  };

  const handleSaveAndGrade = async (runAiEssayGrading: boolean) => {
    if (!assessment) {
      setFeedback({ type: 'error', text: 'Data asesmen belum tersedia.' });
      return;
    }
    if (!assessment.isConfirmed) {
      setFeedback({
        type: 'error',
        text: 'Konfirmasi terlebih dahulu Kunci Jawaban & Rubrik di menu Data Asesmen sebelum mengoreksi.',
      });
      return;
    }
    if (!selectedStudent) {
      setFeedback({ type: 'error', text: 'Pilih peserta didik terlebih dahulu agar nilai tidak tertukar.' });
      return;
    }

    setGradingLoading(true);
    setFeedback(null);
    try {
      const { correctCount, score: mcScore } = calculateMcScore(mcAnswers, assessment.mcQuestions);
      let essayResults = existingSubmission?.essayResults || buildEmptyEssayResults(assessment.essayQuestions);

      const hasAnyEssayText = Object.values(essayTexts).some((t) => t.trim().length > 0);
      if (runAiEssayGrading && hasAnyEssayText) {
        const essayInput = [41, 42, 43, 44, 45].map((num) => ({
          questionNumber: num,
          ocrText: essayTexts[num] || '',
        }));
        essayResults = await gradeEssayApi(essayInput, assessment.essayQuestions);
      } else {
        essayResults = essayResults.map((er) => ({
          ...er,
          ocrText: essayTexts[er.questionNumber] ?? er.ocrText,
        }));
      }

      const essayScore = essayResults.reduce((acc, r) => acc + (Number(r.totalScore) || 0), 0);
      const { totalScore, finalGrade } = calculateTotals(mcScore, essayScore);
      const gradingStatus = deriveSubmissionStatus(mcAnswers, essayResults, runAiEssayGrading);

      const subId = existingSubmission?.id || generateSafeId('sub');
      await saveSubmission(
        {
          id: subId,
          teacherUid,
          assessmentId: assessment.id,
          studentId: selectedStudent.id,
          studentName: selectedStudent.name,
          className: selectedStudent.className,
          absentNumber: selectedStudent.absentNumber,
          nis: selectedStudent.nis || '',
          mcAnswers,
          mcCorrectCount: correctCount,
          mcScore,
          mcSheetImagePath,
          essaySheetImagePaths,
          essayResults,
          essayScore,
          totalScore,
          finalGrade,
          teacherNotes: existingSubmission?.teacherNotes || '',
          gradingStatus,
        },
        !existingSubmission
      );

      await onRefresh();
      onNavigate('grading', selectedStudent.id);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menyimpan dan mengoreksi jawaban siswa.',
      });
    } finally {
      setGradingLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {!assessment?.isConfirmed && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-amber-900">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <strong>Kunci Jawaban & Rubrik Belum Dikonfirmasi.</strong> Harap konfirmasi pedoman penskoran resmi terlebih dahulu sebelum menjalankan koreksi otomatis.
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('assessments')}
            className="px-3.5 py-2 text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white rounded-lg whitespace-nowrap shrink-0"
          >
            Buka Data Asesmen
          </button>
        </div>
      )}

      {feedback && (
        <div
          className={`border rounded-xl px-4 py-3 text-xs font-medium ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Step 1: Student Selection */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Langkah 1: Pilih Identitas Peserta Didik
            </h2>
            <p className="text-xs text-slate-500">
              Pastikan nama, kelas, dan nomor absen sesuai dengan lembar jawaban agar data siswa tidak tertukar.
            </p>
          </div>
          {selectedStudent && (
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F294A] bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
              <UserCheck className="w-4 h-4 text-emerald-600" />
              <span>
                {selectedStudent.name} · {selectedStudent.className} · Absen {selectedStudent.absentNumber}
              </span>
            </div>
          )}
        </div>

        {students.length === 0 ? (
          <div className="border border-dashed border-slate-300 rounded-lg p-6 text-center space-y-3">
            <p className="text-sm text-slate-600">Belum ada peserta didik yang terdaftar.</p>
            <button
              type="button"
              onClick={() => onNavigate('students')}
              className="px-4 py-2 text-xs font-semibold bg-[#0F294A] text-white rounded-lg"
            >
              Tambah Peserta Didik
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="text"
              value={studentSearch}
              onChange={(e) => setStudentSearch(e.target.value)}
              placeholder="Cari nama / kelas / nomor absen siswa..."
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F294A]"
            />
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="px-3 py-2 text-sm font-medium border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0F294A]"
            >
              {filteredStudents.map((s) => {
                const hasSub = submissions.some((sub) => sub.studentId === s.id);
                return (
                  <option key={s.id} value={s.id}>
                    Absen {s.absentNumber} · {s.className} — {s.name} {hasSub ? '(Sudah ada data)' : ''}
                  </option>
                );
              })}
            </select>
          </div>
        )}
      </div>

      {/* Step 2: Multiple Choice Input (Metode A OCR Foto vs Metode B Manual) */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Langkah 2: Jawaban Pilihan Ganda (Nomor 1–40)
            </h2>
            <p className="text-xs text-slate-500">
              Skor sementara: <strong className="font-mono text-[#0F294A] tabular-nums">{liveMcScore.score} / 40</strong>{' '}
              (Benar 1 poin, Salah/Kosong 0 poin)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap sm:inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setMcMethod('foto')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  mcMethod === 'foto' ? 'bg-white text-[#0F294A] shadow-sm' : 'text-slate-600'
                }`}
              >
                Metode A: Foto / OCR LJK
              </button>
              <button
                type="button"
                onClick={() => setMcMethod('manual')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  mcMethod === 'manual' ? 'bg-white text-[#0F294A] shadow-sm' : 'text-slate-600'
                }`}
              >
                Metode B: Input Manual 1–40
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowLjkSettings((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-lg whitespace-nowrap"
            >
              <Settings2 className="w-4 h-4" />
              Format LJK
            </button>
          </div>
        </div>

        {/* LJK Format Configuration */}
        {showLjkSettings && (
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tata Letak Kolom LJK</label>
              <select
                value={ljkConfig.layoutType}
                onChange={(e) =>
                  setLjkConfig({
                    ...ljkConfig,
                    layoutType: e.target.value as LjkConfig['layoutType'],
                  })
                }
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="standar_2_kolom">2 Kolom (1–20 & 21–40)</option>
                <option value="standar_4_kolom">4 Kolom (10 soal per kolom)</option>
                <option value="tabel_kustom">Tabel Nomor 1–40</option>
                <option value="bebas">Format Tulis Tangan Bebas</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Cara Penandaan Siswa</label>
              <select
                value={ljkConfig.markStyle}
                onChange={(e) =>
                  setLjkConfig({
                    ...ljkConfig,
                    markStyle: e.target.value as LjkConfig['markStyle'],
                  })
                }
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="silang">Tanda Silang (X)</option>
                <option value="hitamkan_lzk">Bulatan Dihitamkan (LJK)</option>
                <option value="lingkaran">Dilingkari</option>
                <option value="huruf_tulis">Huruf Tulis Tangan (A/B/C/D)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan Posisi LJK</label>
              <input
                type="text"
                value={ljkConfig.questionRangeNotes}
                onChange={(e) => setLjkConfig({ ...ljkConfig, questionRangeNotes: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              />
            </div>
          </div>
        )}

        {/* Metode A: Upload / Camera for PG */}
        {mcMethod === 'foto' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-5 space-y-3">
              <input
                ref={mcInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  handleSelectMcFile(e.target.files?.[0] || null);
                  e.target.value = '';
                }}
                className="hidden"
              />
              <input
                ref={mcNativeCameraRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => {
                  handleSelectMcFile(e.target.files?.[0] || null);
                  e.target.value = '';
                }}
                className="hidden"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => mcNativeCameraRef.current?.click()}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold bg-[#0F294A] hover:bg-[#173B69] text-white rounded-lg whitespace-nowrap"
                >
                  <Camera className="w-4 h-4" />
                  Kamera HP
                </button>
                <button
                  type="button"
                  onClick={() => mcInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold border border-[#0F294A] text-[#0F294A] hover:bg-slate-50 rounded-lg whitespace-nowrap"
                >
                  <ImagePlus className="w-4 h-4" />
                  Galeri / File
                </button>
                <button
                  type="button"
                  onClick={() => setCameraTarget('mc')}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-lg whitespace-nowrap"
                >
                  <Camera className="w-4 h-4" />
                  Kamera Web
                </button>
              </div>

              {mcPreviewUrl && (
                <img
                  src={mcPreviewUrl}
                  alt="Pratinjau Lembar PG"
                  className="w-full max-h-64 object-contain rounded-lg border border-slate-200 bg-slate-50"
                />
              )}

              <button
                type="button"
                onClick={handleRunMcOcr}
                disabled={!mcFile || ocrMcLoading}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg transition-colors"
              >
                <ScanLine className="w-4 h-4" />
                {ocrMcLoading ? 'Membaca Pilihan Ganda...' : 'Baca Jawaban 1–40 dengan OCR AI'}
              </button>

              {mcOcrNotes && (
                <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3">
                  <strong>Catatan Pembacaan:</strong> {mcOcrNotes}
                  {uncertainMcNumbers.length > 0 && (
                    <div className="text-amber-700 font-semibold mt-1">
                      Mohon cek nomor: {uncertainMcNumbers.join(', ')}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Editable 1-40 grid right beside preview */}
            <div className="lg:col-span-7">
              <div className="text-xs font-semibold text-slate-700 mb-2">
                Hasil Pembacaan & Edit Jawaban PG (1–40)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2 max-h-96 overflow-y-auto pr-1">
                {mcAnswers.map((ans, idx) => {
                  const qNum = idx + 1;
                  const isUncertain = uncertainMcNumbers.includes(qNum);
                  const key = assessment?.mcQuestions[idx]?.correctAnswer || '';
                  const isCorrect = ans !== '' && key !== '' && ans === key;
                  return (
                    <div
                      key={qNum}
                      className={`p-2 rounded-lg border text-xs flex items-center justify-between gap-1 ${
                        isUncertain ? 'bg-amber-50 border-amber-300' : 'bg-white border-slate-200'
                      }`}
                    >
                      <span className="font-mono font-bold text-slate-700 w-7 tabular-nums">{qNum}.</span>
                      <div className="inline-flex gap-1 sm:gap-0.5">
                        {(['A', 'B', 'C', 'D'] as MCOption[]).map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => {
                              const next = [...mcAnswers];
                              next[idx] = next[idx] === opt ? '' : opt;
                              setMcAnswers(next);
                            }}
                            className={`w-8 h-8 sm:w-6 sm:h-6 rounded text-xs sm:text-[11px] font-mono font-bold transition-colors ${
                              ans === opt
                                ? isCorrect
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-[#0F294A] text-white'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Metode B: Dedicated 1-40 Manual Input Table */}
        {mcMethod === 'manual' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {mcAnswers.map((ans, idx) => {
              const qNum = idx + 1;
              const key = assessment?.mcQuestions[idx]?.correctAnswer || '';
              const status =
                ans === '' ? 'Kosong' : key === '' ? '-' : ans === key ? 'Benar' : 'Salah';
              return (
                <div
                  key={qNum}
                  className="border border-slate-200 rounded-lg p-2.5 flex items-center justify-between gap-2 bg-white"
                >
                  <div>
                    <span className="font-mono text-xs font-bold text-slate-900 tabular-nums">
                      No. {qNum}
                    </span>
                    <div
                      className={`text-[11px] font-medium ${
                        status === 'Benar'
                          ? 'text-emerald-700'
                          : status === 'Salah'
                          ? 'text-red-600'
                          : 'text-slate-400'
                      }`}
                    >
                      {status} {key ? `(Kunci ${key})` : ''}
                    </div>
                  </div>
                  <div className="inline-flex items-center gap-1">
                    {(['A', 'B', 'C', 'D', ''] as MCOption[]).map((opt) => (
                      <button
                        key={opt || 'empty'}
                        type="button"
                        onClick={() => {
                          const next = [...mcAnswers];
                          next[idx] = opt;
                          setMcAnswers(next);
                        }}
                        className={`w-8 h-8 sm:w-7 sm:h-7 rounded text-xs font-mono font-semibold border transition-colors ${
                          ans === opt
                            ? 'bg-[#0F294A] border-[#0F294A] text-white'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                        title={opt === '' ? 'Kosongkan' : `Pilih ${opt}`}
                      >
                        {opt === '' ? '–' : opt}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Step 3: Handwritten Essay Upload & OCR Transcription (41-45) */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Langkah 3: Jawaban Uraian Tulisan Tangan (Nomor 41–45)
            </h2>
            <p className="text-xs text-slate-500">
              Unggah foto lembar jawaban uraian untuk dibaca otomatis dengan OCR AI Vision, lalu edit teks hasil bacaan bila perlu sebelum dikoreksi.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={essayInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => {
                if (e.target.files) handleSelectEssayFiles(e.target.files);
                e.target.value = '';
              }}
              className="hidden"
            />
            <input
              ref={essayNativeCameraRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => {
                if (e.target.files) handleSelectEssayFiles(e.target.files);
                e.target.value = '';
              }}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => essayNativeCameraRef.current?.click()}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold bg-[#0F294A] hover:bg-[#173B69] text-white rounded-lg whitespace-nowrap"
            >
              <Camera className="w-4 h-4" />
              Kamera HP ({essayFiles.length}/5)
            </button>
            <button
              type="button"
              onClick={() => essayInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold border border-[#0F294A] text-[#0F294A] hover:bg-slate-50 rounded-lg whitespace-nowrap"
            >
              <ImagePlus className="w-4 h-4" />
              Galeri / File
            </button>
            <button
              type="button"
              onClick={() => setCameraTarget('essay')}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-lg whitespace-nowrap"
            >
              <Camera className="w-4 h-4" />
              Kamera Web
            </button>
            <button
              type="button"
              onClick={handleRunEssayOcr}
              disabled={essayFiles.length === 0 || ocrEssayLoading}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg whitespace-nowrap"
            >
              <ScanLine className="w-4 h-4" />
              {ocrEssayLoading ? 'Membaca Tulisan Tangan...' : 'Baca Tulisan Tangan (OCR AI)'}
            </button>
          </div>
        </div>

        {essayPreviewUrls.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {essayPreviewUrls.map((url, idx) => (
              <div key={idx} className="relative border border-slate-200 rounded-lg overflow-hidden bg-slate-50">
                <img src={url} alt={`Lembar Uraian ${idx + 1}`} className="w-full h-36 object-contain" />
                <button
                  type="button"
                  onClick={() => {
                    setEssayFiles((prev) => prev.filter((_, i) => i !== idx));
                    setEssayPreviewUrls((prev) => prev.filter((_, i) => i !== idx));
                  }}
                  className="mt-1 w-full py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50 border-t border-slate-200"
                >
                  Hapus Foto {idx + 1}
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Editable Transcriptions 41-45 */}
        <div className="space-y-4">
          {[41, 42, 43, 44, 45].map((qNum) => {
            const q = assessment?.essayQuestions.find((item) => item.number === qNum);
            const flag = essayFlags[qNum];
            return (
              <div key={qNum} className="border border-slate-200 rounded-xl p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-[#0F294A]">
                    Nomor {qNum} — {q?.topic || 'Soal Uraian'} (Maks {q?.maxScore || 6} poin)
                  </div>
                  {flag?.needsReview && (
                    <span className="text-xs font-semibold text-amber-700">
                      Perlu dicek guru: {flag.note || 'Tulisan kurang jelas'}
                    </span>
                  )}
                </div>
                <textarea
                  rows={3}
                  value={essayTexts[qNum] || ''}
                  onChange={(e) => setEssayTexts((prev) => ({ ...prev, [qNum]: e.target.value }))}
                  placeholder={`Ketik atau periksa hasil OCR jawaban siswa untuk soal nomor ${qNum}...`}
                  className="w-full px-3 py-2 text-sm text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F294A]"
                />
              </div>
            );
          })}
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => handleSaveAndGrade(false)}
            disabled={gradingLoading || !selectedStudent}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-50 rounded-lg whitespace-nowrap"
          >
            <CheckCircle2 className="w-4 h-4" />
            Simpan Draf Tanpa Koreksi AI Uraian
          </button>
          <button
            type="button"
            onClick={() => handleSaveAndGrade(true)}
            disabled={gradingLoading || !selectedStudent}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            {gradingLoading ? 'Mengoreksi PG & Uraian...' : 'Koreksi Otomatis & Simpan ke Database'}
          </button>
        </div>
      </div>

      {cameraTarget && (
        <CameraCaptureModal
          title={cameraTarget === 'mc' ? 'Ambil Foto Lembar Jawaban PG' : 'Ambil Foto Lembar Jawaban Uraian'}
          onCapture={(file) => {
            if (cameraTarget === 'mc') {
              handleSelectMcFile(file);
            } else {
              handleSelectEssayFiles([file]);
            }
          }}
          onClose={() => setCameraTarget(null)}
        />
      )}
    </div>
  );
};
