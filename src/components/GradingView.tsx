import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileCheck2,
  Image as ImageIcon,
  Save,
  Sparkles,
} from 'lucide-react';
import type {
  AppNavTab,
  Assessment,
  EssayResult,
  MCOption,
  Submission,
} from '../types';
import {
  calculateEssayQuestionTotal,
  calculateEssayTotal,
  calculateMcScore,
  calculateTotals,
  deriveSubmissionStatus,
  formatCleanNumber,
  formatIndonesianScore,
} from '../lib/grading';
import { gradeEssayApi } from '../lib/api';
import { saveSubmission } from '../lib/firestoreRepo';
import { ProtectedImage } from './ProtectedImage';

interface Props {
  assessment: Assessment | null;
  submissions: Submission[];
  initialStudentId?: string;
  onRefresh: () => Promise<void>;
  onNavigate: (tab: AppNavTab, studentId?: string) => void;
}

export const GradingView: React.FC<Props> = ({
  assessment,
  submissions,
  initialStudentId,
  onRefresh,
  onNavigate,
}) => {
  const [selectedSubId, setSelectedSubId] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'perlu_verifikasi' | 'selesai'>('ALL');
  const [showMcGrid, setShowMcGrid] = useState(false);
  const [showPhotos, setShowPhotos] = useState(false);

  const [mcAnswers, setMcAnswers] = useState<MCOption[]>(Array(40).fill(''));
  const [essayResults, setEssayResults] = useState<EssayResult[]>([]);
  const [teacherNotes, setTeacherNotes] = useState('');

  const [saving, setSaving] = useState(false);
  const [regradingQ, setRegradingQ] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const filteredSubmissions = useMemo(() => {
    const list = submissions.filter((s) =>
      statusFilter === 'ALL' ? true : s.gradingStatus === statusFilter
    );
    return [...list].sort(
      (a, b) => a.className.localeCompare(b.className) || a.absentNumber - b.absentNumber
    );
  }, [submissions, statusFilter]);

  useEffect(() => {
    if (initialStudentId) {
      const match = submissions.find((s) => s.studentId === initialStudentId);
      if (match) {
        setSelectedSubId(match.id);
        return;
      }
    }
    if (!selectedSubId && filteredSubmissions.length > 0) {
      setSelectedSubId(filteredSubmissions[0].id);
    }
  }, [initialStudentId, submissions]);

  const currentSub = useMemo(
    () => submissions.find((s) => s.id === selectedSubId) || null,
    [submissions, selectedSubId]
  );

  useEffect(() => {
    if (currentSub) {
      setMcAnswers([...currentSub.mcAnswers]);
      setEssayResults(JSON.parse(JSON.stringify(currentSub.essayResults)));
      setTeacherNotes(currentSub.teacherNotes || '');
      setFeedback(null);
    }
  }, [currentSub?.id, currentSub?.updatedAt]);

  const liveMc = useMemo(() => {
    if (!assessment) return { correctCount: 0, score: 0 };
    return calculateMcScore(mcAnswers, assessment.mcQuestions);
  }, [mcAnswers, assessment]);

  const liveEssayScore = useMemo(() => calculateEssayTotal(essayResults), [essayResults]);
  const liveTotals = useMemo(
    () => calculateTotals(liveMc.score, liveEssayScore),
    [liveMc.score, liveEssayScore]
  );

  const handleComponentScoreChange = (qNum: number, compId: string, rawVal: number) => {
    setEssayResults((prev) =>
      prev.map((er) => {
        if (er.questionNumber !== qNum) return er;
        const updatedComps = er.components.map((c) => {
          if (c.id !== compId) return c;
          const clamped = Math.max(0, Math.min(c.maxScore, Number(rawVal) || 0));
          return { ...c, score: clamped };
        });
        const nextTotal = calculateEssayQuestionTotal(updatedComps, er.maxScore);
        return {
          ...er,
          components: updatedComps,
          totalScore: nextTotal,
          status: 'manual',
        };
      })
    );
  };

  const handleComponentReasonChange = (qNum: number, compId: string, reason: string) => {
    setEssayResults((prev) =>
      prev.map((er) => {
        if (er.questionNumber !== qNum) return er;
        return {
          ...er,
          components: er.components.map((c) => (c.id === compId ? { ...c, reason } : c)),
        };
      })
    );
  };

  const handleEssayTextChange = (qNum: number, ocrText: string) => {
    setEssayResults((prev) =>
      prev.map((er) => (er.questionNumber === qNum ? { ...er, ocrText } : er))
    );
  };

  const handleToggleQuestionStatus = (qNum: number) => {
    setEssayResults((prev) =>
      prev.map((er) => {
        if (er.questionNumber !== qNum) return er;
        return {
          ...er,
          status: er.status === 'perlu_verifikasi' ? 'manual' : 'perlu_verifikasi',
        };
      })
    );
  };

  const handleRegradeSingleEssay = async (qNum: number) => {
    if (!assessment) return;
    const targetQuestion = assessment.essayQuestions.find((q) => q.number === qNum);
    const targetAns = essayResults.find((er) => er.questionNumber === qNum);
    if (!targetQuestion || !targetAns) return;

    setRegradingQ(qNum);
    setFeedback(null);
    try {
      const results = await gradeEssayApi(
        [{ questionNumber: qNum, ocrText: targetAns.ocrText }],
        [targetQuestion]
      );
      const updated = results[0];
      if (updated) {
        setEssayResults((prev) =>
          prev.map((er) => (er.questionNumber === qNum ? updated : er))
        );
        setFeedback({
          type: 'success',
          text: `Soal nomor ${qNum} berhasil dikoreksi ulang oleh AI sesuai teks terbaru.`,
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal mengoreksi ulang soal uraian.',
      });
    } finally {
      setRegradingQ(null);
    }
  };

  const handleSaveChanges = async () => {
    if (!currentSub) return;
    setSaving(true);
    setFeedback(null);
    try {
      const gradingStatus = deriveSubmissionStatus(mcAnswers, essayResults, true);
      await saveSubmission(
        {
          ...currentSub,
          mcAnswers,
          mcCorrectCount: liveMc.correctCount,
          mcScore: liveMc.score,
          essayResults,
          essayScore: liveEssayScore,
          totalScore: liveTotals.totalScore,
          finalGrade: liveTotals.finalGrade,
          teacherNotes,
          gradingStatus,
        },
        false
      );
      await onRefresh();
      setFeedback({
        type: 'success',
        text: `Perubahan skor untuk ${currentSub.studentName} berhasil disimpan. Nilai akhir: ${formatIndonesianScore(liveTotals.finalGrade)}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menyimpan hasil koreksi.',
      });
    } finally {
      setSaving(false);
    }
  };

  if (submissions.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
        <h2 className="font-display text-xl font-bold text-slate-900">Belum Ada Lembar Jawaban Masuk</h2>
        <p className="text-sm text-slate-600 max-w-lg mx-auto">
          Unggah lembar jawaban peserta didik terlebih dahulu di menu Unggah Lembar Jawaban sebelum melakukan koreksi dan verifikasi guru.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('upload')}
          className="px-4 py-2.5 text-xs font-semibold bg-[#0F294A] text-white rounded-lg"
        >
          Ke Menu Unggah Lembar Jawaban
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Selector & Live Score Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <select
              value={selectedSubId}
              onChange={(e) => setSelectedSubId(e.target.value)}
              className="w-full sm:w-auto sm:min-w-[260px] px-3.5 py-2.5 text-sm font-semibold border border-slate-300 rounded-lg bg-white"
            >
              {filteredSubmissions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.className} · Absen {s.absentNumber} — {s.studentName} (
                  {s.gradingStatus === 'perlu_verifikasi' ? 'Perlu Verifikasi' : 'Selesai'})
                </option>
              ))}
            </select>

            <div className="flex flex-wrap sm:inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['ALL', 'perlu_verifikasi', 'selesai'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    statusFilter === st ? 'bg-white text-[#0F294A] shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {st === 'ALL' ? 'Semua' : st === 'perlu_verifikasi' ? 'Perlu Verifikasi' : 'Selesai'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {currentSub && (
              <button
                type="button"
                onClick={() => onNavigate('results', currentSub.studentId)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-lg whitespace-nowrap"
              >
                <FileCheck2 className="w-4 h-4" />
                Lihat Laporan Siswa
              </button>
            )}
            <button
              type="button"
              onClick={handleSaveChanges}
              disabled={saving || !currentSub}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg whitespace-nowrap"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Menyimpan...' : 'Simpan Hasil Koreksi'}
            </button>
          </div>
        </div>

        {/* Live Calculated Score Strip */}
        {currentSub && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-slate-100">
            <div className="bg-slate-50 rounded-lg p-3">
              <div className="text-xs text-slate-500">Skor Pilihan Ganda</div>
              <div className="font-mono text-xl font-bold text-slate-900 tabular-nums">
                {liveMc.score} <span className="text-xs font-normal text-slate-500">/ 40</span>
              </div>
            </div>
            <div className="bg-slate-50 rounded-lg p-3">
              <div className="text-xs text-slate-500">Skor Uraian (41–45)</div>
              <div className="font-mono text-xl font-bold text-slate-900 tabular-nums">
                {formatCleanNumber(liveEssayScore)}{' '}
                <span className="text-xs font-normal text-slate-500">/ 30</span>
              </div>
            </div>
            <div className="bg-slate-50 rounded-lg p-3">
              <div className="text-xs text-slate-500">Total Skor</div>
              <div className="font-mono text-xl font-bold text-[#0F294A] tabular-nums">
                {formatCleanNumber(liveTotals.totalScore)}{' '}
                <span className="text-xs font-normal text-slate-500">/ 70</span>
              </div>
            </div>
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3">
              <div className="text-xs text-emerald-800 font-medium">Nilai Akhir (Skala 100)</div>
              <div className="font-mono text-2xl font-bold text-emerald-700 tabular-nums">
                {formatIndonesianScore(liveTotals.finalGrade)}
              </div>
            </div>
          </div>
        )}
      </div>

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

      {currentSub && (
        <>
          {/* Optional Photo & PG Quick Edit Toggles */}
          <div className="flex flex-wrap items-center gap-3">
            {(currentSub.mcSheetImagePath || (currentSub.essaySheetImagePaths?.length ?? 0) > 0) && (
              <button
                type="button"
                onClick={() => setShowPhotos((v) => !v)}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-lg"
              >
                <ImageIcon className="w-4 h-4" />
                {showPhotos ? 'Sembunyikan Foto Lembar Jawaban' : 'Tampilkan Foto Lembar Jawaban Asli'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowMcGrid((v) => !v)}
              className="px-3.5 py-2 text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-lg"
            >
              {showMcGrid ? 'Tutup Koreksi Pilihan Ganda (1–40)' : 'Edit Jawaban Pilihan Ganda (1–40)'}
            </button>
          </div>

          {showPhotos && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
              {currentSub.mcSheetImagePath && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-700">Foto Lembar PG</div>
                  <ProtectedImage relativePath={currentSub.mcSheetImagePath} alt="Foto Lembar PG" />
                </div>
              )}
              {currentSub.essaySheetImagePaths?.map((p, i) => (
                <div key={p} className="space-y-2">
                  <div className="text-xs font-semibold text-slate-700">Foto Lembar Uraian {i + 1}</div>
                  <ProtectedImage relativePath={p} alt={`Foto Lembar Uraian ${i + 1}`} />
                </div>
              ))}
            </div>
          )}

          {showMcGrid && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="text-xs font-bold text-slate-800">
                Koreksi Manual Pilihan Ganda (1–40) — Perubahan langsung memperbarui Nilai Akhir
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-2">
                {mcAnswers.map((ans, idx) => {
                  const key = assessment?.mcQuestions[idx]?.correctAnswer || '';
                  return (
                    <div
                      key={idx + 1}
                      className="p-2 border border-slate-200 rounded-lg flex items-center justify-between gap-1 text-xs"
                    >
                      <span className="font-mono font-bold tabular-nums">
                        {idx + 1}. <span className="text-slate-400 font-normal">({key})</span>
                      </span>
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
                            className={`w-7 h-7 sm:w-5 sm:h-5 rounded font-mono text-xs sm:text-[11px] font-bold ${
                              ans === opt
                                ? ans === key
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-red-600 text-white'
                                : 'bg-slate-100 text-slate-600'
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
          )}

          {/* Rubric-based Essay Cards 41-45 */}
          <div className="space-y-5">
            {essayResults.map((er) => {
              const qMeta = assessment?.essayQuestions.find((q) => q.number === er.questionNumber);
              const needsVerify = er.status === 'perlu_verifikasi';

              return (
                <div key={er.questionNumber} className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold text-[#0F294A]">
                          Soal Nomor {er.questionNumber}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <span className="text-sm font-semibold text-slate-900">
                          {qMeta?.topic || 'Uraian IPS'}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <button
                          type="button"
                          onClick={() => handleToggleQuestionStatus(er.questionNumber)}
                          className={`inline-flex items-center gap-1 text-xs font-semibold ${
                            needsVerify ? 'text-amber-700' : 'text-emerald-700'
                          }`}
                        >
                          {needsVerify ? (
                            <>
                              <AlertTriangle className="w-3.5 h-3.5" />
                              Perlu Verifikasi Guru (klik untuk tandai terverifikasi)
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {er.status === 'manual' ? 'Terverifikasi Guru' : 'Koreksi Otomatis'}
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleRegradeSingleEssay(er.questionNumber)}
                        disabled={regradingQ === er.questionNumber}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-lg whitespace-nowrap"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        {regradingQ === er.questionNumber ? 'Mengoreksi...' : 'Koreksi Ulang AI'}
                      </button>
                      <div className="font-mono text-base font-bold text-[#0F294A] tabular-nums">
                        {formatCleanNumber(er.totalScore)} / {er.maxScore}
                      </div>
                    </div>
                  </div>

                  {/* Student Answer OCR Text */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      Teks Jawaban Siswa (Dapat diedit apabila hasil OCR kurang tepat)
                    </label>
                    <textarea
                      rows={3}
                      value={er.ocrText}
                      onChange={(e) => handleEssayTextChange(er.questionNumber, e.target.value)}
                      className="w-full px-3 py-2 text-sm text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F294A]"
                    />
                  </div>

                  {/* Rubric Components Breakdown */}
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-700">
                      Rincian Skor per Komponen Indikator
                    </div>
                    <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 overflow-hidden">
                      {er.components.map((comp) => (
                        <div
                          key={comp.id}
                          className="p-3.5 bg-white grid grid-cols-1 lg:grid-cols-12 gap-3 items-start"
                        >
                          <div className="lg:col-span-5 space-y-1">
                            <div className="text-xs font-semibold text-slate-900">{comp.label}</div>
                            <div className="text-[11px] text-slate-500">
                              Skor maksimal komponen: <strong className="font-mono">{comp.maxScore}</strong>
                            </div>
                          </div>
                          <div className="lg:col-span-5">
                            <input
                              type="text"
                              value={comp.reason}
                              onChange={(e) =>
                                handleComponentReasonChange(er.questionNumber, comp.id, e.target.value)
                              }
                              placeholder="Alasan pemberian skor..."
                              className="w-full px-2.5 py-1.5 text-xs text-slate-700 border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-[#0F294A]"
                            />
                          </div>
                          <div className="lg:col-span-2 flex items-center justify-end gap-2">
                            <input
                              type="number"
                              min={0}
                              max={comp.maxScore}
                              step={0.5}
                              value={comp.score}
                              onChange={(e) =>
                                handleComponentScoreChange(
                                  er.questionNumber,
                                  comp.id,
                                  Number(e.target.value)
                                )
                              }
                              className="w-16 h-9 px-2 text-sm sm:text-xs font-mono font-bold text-center border border-slate-300 rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F294A]"
                            />
                            <span className="font-mono text-xs text-slate-500 tabular-nums">
                              / {comp.maxScore}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Essay Question Feedback */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Catatan / Umpan Balik Soal Nomor {er.questionNumber}
                    </label>
                    <input
                      type="text"
                      value={er.feedback}
                      onChange={(e) =>
                        setEssayResults((prev) =>
                          prev.map((item) =>
                            item.questionNumber === er.questionNumber
                              ? { ...item, feedback: e.target.value }
                              : item
                          )
                        )
                      }
                      className="w-full px-3 py-2 text-xs text-slate-800 border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Overall Teacher Notes */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <label className="block text-xs font-semibold text-slate-700">
              Catatan Guru untuk Peserta Didik (Ditampilkan pada Laporan Hasil Koreksi)
            </label>
            <textarea
              rows={3}
              value={teacherNotes}
              onChange={(e) => setTeacherNotes(e.target.value)}
              placeholder="Tuliskan apresiasi atau saran penguatan materi untuk peserta didik..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F294A]"
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleSaveChanges}
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Menyimpan...' : 'Simpan Hasil Koreksi'}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
