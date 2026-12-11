import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  FileUp,
  Save,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { Assessment, EssayQuestion, MCOption, MCQuestion } from '../types';
import { extractDocumentsApi } from '../lib/api';
import { generateSafeId, saveAssessment } from '../lib/firestoreRepo';
import {
  DEFAULT_LJK_CONFIG,
  OFFICIAL_ESSAY_QUESTIONS,
  OFFICIAL_MC_QUESTIONS,
} from '../data/officialIpsAssessment';

interface Props {
  teacherUid: string;
  assessment: Assessment | null;
  onRefresh: () => Promise<void>;
}

export const AssessmentsView: React.FC<Props> = ({ teacherUid, assessment, onRefresh }) => {
  const [examFile, setExamFile] = useState<File | null>(null);
  const [rubricFile, setRubricFile] = useState<File | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState<'dokumen' | 'kunci_pg' | 'rubrik_uraian'>('dokumen');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [draft, setDraft] = useState<Omit<Assessment, 'createdAt' | 'updatedAt'>>(() =>
    assessment
      ? { ...assessment }
      : {
          id: generateSafeId('asm'),
          teacherUid,
          title: 'Asesmen Sumatif Akhir Semester Ganjil IPS Kelas IX',
          subject: 'Ilmu Pengetahuan Sosial (IPS)',
          gradeLevel: 'IX (Sembilan) SMP',
          academicYear: '2026/2027',
          teacherName: 'Tifa Wisanti, S.Pd., M.Pd.',
          schoolName: 'SMP Islam Bustanul Ulum Pakusari',
          durationMinutes: 120,
          kktp: 75,
          mcCount: 40,
          essayCount: 5,
          mcMaxScore: 40,
          essayMaxScore: 30,
          totalMaxScore: 70,
          isConfirmed: false,
          sourceExamFileName: '',
          sourceRubricFileName: '',
          extractionWarnings: [],
          mcQuestions: OFFICIAL_MC_QUESTIONS,
          essayQuestions: OFFICIAL_ESSAY_QUESTIONS,
          ljkConfig: DEFAULT_LJK_CONFIG,
        }
  );

  // Sync draft if parent assessment changes and user hasn't started extracting
  React.useEffect(() => {
    if (assessment) {
      setDraft({ ...assessment });
    }
  }, [assessment?.id, assessment?.updatedAt]);

  const missingKeyNumbers = draft.mcQuestions
    .filter((q) => !['A', 'B', 'C', 'D'].includes(q.correctAnswer))
    .map((q) => q.number);

  const totalEssayMax = draft.essayQuestions.reduce((acc, q) => acc + (Number(q.maxScore) || 0), 0);

  const handleExtractFromFiles = async (useAttachedOfficial: boolean) => {
    if (!useAttachedOfficial && !examFile && !rubricFile) {
      setFeedback({
        type: 'error',
        text: 'Unggah minimal satu dokumen (File Soal atau File Kisi-kisi & Pedoman Penskoran).',
      });
      return;
    }

    setExtracting(true);
    setFeedback(null);
    try {
      const data = await extractDocumentsApi({
        examFile,
        rubricFile,
        useAttachedOfficial,
      });

      const extractedMc: MCQuestion[] = Array.isArray(data.mcQuestions)
        ? data.mcQuestions.map((q: Partial<MCQuestion>, idx: number) => ({
            number: Number(q.number) || idx + 1,
            questionText: q.questionText || '',
            options: {
              a: q.options?.a || '',
              b: q.options?.b || '',
              c: q.options?.c || '',
              d: q.options?.d || '',
            },
            correctAnswer: (['A', 'B', 'C', 'D'].includes(String(q.correctAnswer || '').toUpperCase())
              ? String(q.correctAnswer).toUpperCase()
              : '') as MCOption,
            topic: q.topic || '',
            indicator: q.indicator || '',
            cognitiveLevel: q.cognitiveLevel || 'C1',
          }))
        : draft.mcQuestions;

      const extractedEssay: EssayQuestion[] = Array.isArray(data.essayQuestions)
        ? data.essayQuestions.map((q: Partial<EssayQuestion>, idx: number) => ({
            number: Number(q.number) || 41 + idx,
            questionText: q.questionText || '',
            topic: q.topic || '',
            indicator: q.indicator || '',
            cognitiveLevel: q.cognitiveLevel || 'C3',
            maxScore: Number(q.maxScore) || 6,
            answerKey: q.answerKey || '',
            rubricComponents: Array.isArray(q.rubricComponents)
              ? q.rubricComponents.map((c, cIdx) => ({
                  id: c.id || `${41 + idx}_comp_${cIdx + 1}`,
                  label: c.label || `Komponen ${cIdx + 1}`,
                  maxScore: Number(c.maxScore) || 1,
                  description: c.description || '',
                }))
              : [],
          }))
        : draft.essayQuestions;

      setDraft((prev) => ({
        ...prev,
        title: data.title || prev.title,
        subject: data.subject || prev.subject,
        gradeLevel: data.gradeLevel || prev.gradeLevel,
        academicYear: data.academicYear || prev.academicYear,
        teacherName: data.teacherName || prev.teacherName,
        schoolName: data.schoolName || prev.schoolName,
        durationMinutes: Number(data.durationMinutes) || prev.durationMinutes,
        sourceExamFileName: data.sourceExamFileName || prev.sourceExamFileName,
        sourceRubricFileName: data.sourceRubricFileName || prev.sourceRubricFileName,
        extractionWarnings: Array.isArray(data.warnings) ? data.warnings : [],
        mcQuestions: extractedMc.length > 0 ? extractedMc : prev.mcQuestions,
        essayQuestions: extractedEssay.length > 0 ? extractedEssay : prev.essayQuestions,
        isConfirmed: false,
      }));

      setActiveSubTab('kunci_pg');
      setFeedback({
        type: 'success',
        text: 'Dokumen berhasil diekstrak! Mohon periksa kunci jawaban PG (1–40) dan rubrik uraian (41–45), lalu klik Konfirmasi.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal mengekstrak dokumen.',
      });
    } finally {
      setExtracting(false);
    }
  };

  const handleLoadVerifiedOfficial = () => {
    setDraft((prev) => ({
      ...prev,
      title: 'Asesmen Sumatif Akhir Semester Ganjil IPS Kelas IX',
      subject: 'Ilmu Pengetahuan Sosial (IPS)',
      gradeLevel: 'IX (Sembilan) SMP',
      academicYear: '2026/2027',
      teacherName: 'Tifa Wisanti, S.Pd., M.Pd.',
      schoolName: 'SMP Islam Bustanul Ulum Pakusari',
      durationMinutes: 120,
      sourceExamFileName: 'IPS_9_a94aaf96.pdf',
      sourceRubricFileName: 'Kisi-kisi_IPS_IX_5382856d.pdf',
      extractionWarnings: [],
      mcQuestions: OFFICIAL_MC_QUESTIONS,
      essayQuestions: OFFICIAL_ESSAY_QUESTIONS,
      isConfirmed: false,
    }));
    setFeedback({
      type: 'success',
      text: 'Dokumen resmi terlampir (IPS_9 & Kisi-kisi_IPS_IX) berhasil dimuat. Silakan periksa lalu klik Konfirmasi.',
    });
  };

  const handleMcKeyChange = (qNum: number, ans: MCOption) => {
    setDraft((prev) => ({
      ...prev,
      isConfirmed: false,
      mcQuestions: prev.mcQuestions.map((q) => (q.number === qNum ? { ...q, correctAnswer: ans } : q)),
    }));
  };

  const handleEssayKeyChange = (qNum: number, answerKey: string) => {
    setDraft((prev) => ({
      ...prev,
      isConfirmed: false,
      essayQuestions: prev.essayQuestions.map((q) => (q.number === qNum ? { ...q, answerKey } : q)),
    }));
  };

  const handleSaveAssessment = async (confirmNow: boolean) => {
    if (confirmNow && missingKeyNumbers.length > 0) {
      setFeedback({
        type: 'error',
        text: `Tidak dapat mengonfirmasi: kunci jawaban nomor ${missingKeyNumbers.join(', ')} masih kosong.`,
      });
      setActiveSubTab('kunci_pg');
      return;
    }

    if (confirmNow && totalEssayMax !== 30) {
      setFeedback({
        type: 'error',
        text: `Total skor maksimal uraian saat ini ${totalEssayMax}, harus tepat 30 poin sesuai pedoman penskoran.`,
      });
      setActiveSubTab('rubrik_uraian');
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const isNew = !assessment || assessment.id !== draft.id;
      await saveAssessment(
        {
          ...draft,
          teacherUid,
          isConfirmed: confirmNow ? true : draft.isConfirmed,
          extractionWarnings: confirmNow ? [] : draft.extractionWarnings,
        },
        isNew
      );
      await onRefresh();
      setFeedback({
        type: 'success',
        text: confirmNow
          ? 'Asesmen, kunci jawaban resmi 1–40, dan rubrik uraian 41–45 telah dikonfirmasi dan disimpan ke database.'
          : 'Perubahan draf asesmen berhasil disimpan.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menyimpan data asesmen.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>Sumber Data & Pedoman Penilaian</span>
            <span aria-hidden="true">·</span>
            <span className={draft.isConfirmed ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
              {draft.isConfirmed ? 'Terkonfirmasi Siap Koreksi' : 'Menunggu Konfirmasi Guru'}
            </span>
          </div>
          <h2 className="font-display text-xl font-bold text-slate-900">{draft.title}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => handleSaveAssessment(false)}
            disabled={saving}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <Save className="w-4 h-4" />
            Simpan Draf
          </button>
          <button
            type="button"
            onClick={() => handleSaveAssessment(true)}
            disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-lg transition-colors whitespace-nowrap"
          >
            <ShieldCheck className="w-4 h-4" />
            {saving ? 'Menyimpan...' : 'Konfirmasi Kunci Jawaban & Rubrik'}
          </button>
        </div>
      </div>

      {/* Extraction Warnings Alert */}
      {((draft.extractionWarnings && draft.extractionWarnings.length > 0) || missingKeyNumbers.length > 0) && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-amber-900 font-semibold text-sm">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <span>Peringatan Kelengkapan Dokumen — Mohon Periksa Sebelum Koreksi</span>
          </div>
          <ul className="list-disc list-inside text-xs text-amber-800 space-y-1">
            {missingKeyNumbers.length > 0 && (
              <li>Kunci jawaban PG belum lengkap pada nomor: {missingKeyNumbers.join(', ')}.</li>
            )}
            {draft.extractionWarnings?.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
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

      {/* Segmented Sub-tabs */}
      <div className="flex flex-wrap sm:inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
        <button
          type="button"
          onClick={() => setActiveSubTab('dokumen')}
          className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
            activeSubTab === 'dokumen'
              ? 'bg-white text-[#0F294A] shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          1. Unggah Dokumen & Identitas
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('kunci_pg')}
          className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
            activeSubTab === 'kunci_pg'
              ? 'bg-white text-[#0F294A] shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          2. Kunci Jawaban PG (1–40)
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('rubrik_uraian')}
          className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
            activeSubTab === 'rubrik_uraian'
              ? 'bg-white text-[#0F294A] shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          3. Rubrik & Kunci Uraian (41–45)
        </button>
      </div>

      {/* Tab 1: Upload Documents & Metadata */}
      {activeSubTab === 'dokumen' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="space-y-1">
              <h3 className="font-display text-base font-bold text-slate-900">
                Unggah Dokumen Sumber (PDF, DOCX, atau Gambar)
              </h3>
              <p className="text-xs text-slate-500">
                Sistem mengekstrak soal dan pedoman penskoran resmi dari dokumen guru tanpa mengarang kunci jawaban.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="border border-dashed border-slate-300 hover:border-[#0F294A] rounded-xl p-4 cursor-pointer transition-colors block">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 mb-1">
                  <FileText className="w-4 h-4 text-[#0F294A]" />
                  <span>1. File Soal IPS Kelas IX</span>
                </div>
                <p className="text-xs text-slate-500 mb-2">PDF, DOCX, JPG, atau PNG</p>
                <input
                  type="file"
                  accept=".pdf,.docx,.png,.jpg,.jpeg,.webp"
                  onChange={(e) => setExamFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
                <div className="text-xs font-mono text-emerald-700 truncate">
                  {examFile ? examFile.name : draft.sourceExamFileName || 'Pilih file soal...'}
                </div>
              </label>

              <label className="border border-dashed border-slate-300 hover:border-[#0F294A] rounded-xl p-4 cursor-pointer transition-colors block">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 mb-1">
                  <FileText className="w-4 h-4 text-emerald-700" />
                  <span>2. File Kisi-kisi & Pedoman Penskoran</span>
                </div>
                <p className="text-xs text-slate-500 mb-2">PDF, DOCX, JPG, atau PNG</p>
                <input
                  type="file"
                  accept=".pdf,.docx,.png,.jpg,.jpeg,.webp"
                  onChange={(e) => setRubricFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
                <div className="text-xs font-mono text-emerald-700 truncate">
                  {rubricFile ? rubricFile.name : draft.sourceRubricFileName || 'Pilih file kisi-kisi...'}
                </div>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => handleExtractFromFiles(false)}
                disabled={extracting || (!examFile && !rubricFile)}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#0F294A] hover:bg-[#173B69] disabled:opacity-50 text-white rounded-lg transition-colors whitespace-nowrap"
              >
                <FileUp className="w-4 h-4" />
                {extracting ? 'Mengekstrak Dokumen...' : 'Ekstrak Dokumen Unggahan dengan AI'}
              </button>

              <button
                type="button"
                onClick={handleLoadVerifiedOfficial}
                disabled={extracting}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border border-emerald-600 text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4" />
                Muat Dokumen Resmi Terlampir (IPS IX)
              </button>

              <button
                type="button"
                onClick={() => handleExtractFromFiles(true)}
                disabled={extracting}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
              >
                Ekstrak Ulang PDF Terlampir via AI
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-slate-900">Identitas Asesmen</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Judul Asesmen</label>
                <input
                  type="text"
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mata Pelajaran</label>
                  <input
                    type="text"
                    value={draft.subject}
                    onChange={(e) => setDraft({ ...draft, subject: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Kelas</label>
                  <input
                    type="text"
                    value={draft.gradeLevel}
                    onChange={(e) => setDraft({ ...draft, gradeLevel: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tahun Pelajaran</label>
                  <input
                    type="text"
                    value={draft.academicYear}
                    onChange={(e) => setDraft({ ...draft, academicYear: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Alokasi Waktu (Menit)</label>
                  <input
                    type="number"
                    value={draft.durationMinutes}
                    onChange={(e) => setDraft({ ...draft, durationMinutes: Number(e.target.value) || 120 })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Guru Pengampu</label>
                  <input
                    type="text"
                    value={draft.teacherName}
                    onChange={(e) => setDraft({ ...draft, teacherName: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nilai KKTP</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={draft.kktp}
                    onChange={(e) => setDraft({ ...draft, kktp: Number(e.target.value) || 0 })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: 40 MC Answer Keys */}
      {activeSubTab === 'kunci_pg' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Kunci Jawaban Resmi Pilihan Ganda (Nomor 1–40)
              </h3>
              <p className="text-xs text-slate-500">
                Benar = 1 poin · Salah/Kosong = 0 poin · Skor Maksimal = 40 poin
              </p>
            </div>
            <div className="text-xs font-mono font-semibold text-slate-700 tabular-nums">
              Terisi: {40 - missingKeyNumbers.length} / 40
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4 w-16">No</th>
                  <th className="py-3 px-4 w-48">Materi & Level</th>
                  <th className="py-3 px-4">Ringkasan Soal & Indikator</th>
                  <th className="py-3 px-4 w-52">Kunci Jawaban</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {draft.mcQuestions.map((q) => (
                  <tr
                    key={q.number}
                    className={!q.correctAnswer ? 'bg-amber-50/70' : 'hover:bg-slate-50/70'}
                  >
                    <td className="py-3 px-4 font-mono font-bold text-slate-900 tabular-nums">
                      {q.number}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800">{q.topic}</div>
                      <div className="text-slate-500 mt-0.5">{q.cognitiveLevel}</div>
                    </td>
                    <td className="py-3 px-4 space-y-1">
                      <div className="text-slate-800 line-clamp-2">{q.questionText}</div>
                      <div className="text-slate-500">Indikator: {q.indicator}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="inline-flex items-center gap-1">
                        {(['A', 'B', 'C', 'D'] as MCOption[]).map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => handleMcKeyChange(q.number, opt)}
                            className={`w-9 h-9 rounded-md font-mono text-xs font-bold border transition-colors ${
                              q.correctAnswer === opt
                                ? 'bg-[#0F294A] border-[#0F294A] text-white'
                                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Essay Rubrics 41-45 */}
      {activeSubTab === 'rubrik_uraian' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Kunci Jawaban & Pedoman Penskoran Uraian (Nomor 41–45)
              </h3>
              <p className="text-xs text-slate-500">
                Total skor maksimal uraian wajib 30 poin (No 41=4, No 42=6, No 43=6, No 44=7, No 45=7).
              </p>
            </div>
            <div
              className={`font-mono text-xs font-bold tabular-nums ${
                totalEssayMax === 30 ? 'text-emerald-700' : 'text-red-700'
              }`}
            >
              Total Skor Maksimal Uraian: {totalEssayMax} / 30
            </div>
          </div>

          {draft.essayQuestions.map((q) => (
            <div key={q.number} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-sm font-bold text-[#0F294A]">Soal No. {q.number}</span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span className="text-sm font-semibold text-slate-900">{q.topic}</span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span className="text-xs text-slate-500">{q.cognitiveLevel}</span>
                </div>
                <div className="font-mono text-xs font-bold text-emerald-700 tabular-nums">
                  Skor Maksimal: {q.maxScore} Poin
                </div>
              </div>

              <div className="text-sm text-slate-800 whitespace-pre-line bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                {q.questionText}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Kunci Jawaban Resmi Guru
                </label>
                <textarea
                  rows={4}
                  value={q.answerKey}
                  onChange={(e) => handleEssayKeyChange(q.number, e.target.value)}
                  className="w-full px-3 py-2 text-xs text-slate-800 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F294A]"
                />
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-700">
                  Komponen Rubrik Penskoran ({q.rubricComponents.length} komponen)
                </div>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                  {q.rubricComponents.map((comp) => (
                    <div
                      key={comp.id}
                      className="p-3 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="space-y-0.5">
                        <div className="text-xs font-semibold text-slate-900">{comp.label}</div>
                        <div className="text-xs text-slate-500">{comp.description}</div>
                      </div>
                      <div className="font-mono text-xs font-semibold text-[#0F294A] whitespace-nowrap shrink-0 tabular-nums">
                        Maks {comp.maxScore} poin
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
