import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Pencil, Printer, XCircle } from 'lucide-react';
import type { AppNavTab, Assessment, Submission } from '../types';
import { formatCleanNumber, formatIndonesianScore } from '../lib/grading';

interface Props {
  assessment: Assessment | null;
  submissions: Submission[];
  initialStudentId?: string;
  onNavigate: (tab: AppNavTab, studentId?: string) => void;
}

export const StudentResultView: React.FC<Props> = ({
  assessment,
  submissions,
  initialStudentId,
  onNavigate,
}) => {
  const [selectedSubId, setSelectedSubId] = useState('');

  const sortedSubs = useMemo(
    () =>
      [...submissions].sort(
        (a, b) => a.className.localeCompare(b.className) || a.absentNumber - b.absentNumber
      ),
    [submissions]
  );

  useEffect(() => {
    if (initialStudentId) {
      const found = sortedSubs.find((s) => s.studentId === initialStudentId);
      if (found) {
        setSelectedSubId(found.id);
        return;
      }
    }
    if (!selectedSubId && sortedSubs.length > 0) {
      setSelectedSubId(sortedSubs[0].id);
    }
  }, [initialStudentId, sortedSubs]);

  const sub = useMemo(
    () => sortedSubs.find((s) => s.id === selectedSubId) || null,
    [sortedSubs, selectedSubId]
  );

  const kktp = assessment?.kktp ?? 75;

  if (sortedSubs.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
        <h2 className="font-display text-xl font-bold text-slate-900">Belum Ada Hasil Koreksi</h2>
        <p className="text-sm text-slate-600 max-w-lg mx-auto">
          Lakukan input atau unggah lembar jawaban peserta didik terlebih dahulu untuk melihat laporan hasil koreksi individual.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('upload')}
          className="px-4 py-2.5 text-xs font-semibold bg-[#0F294A] text-white rounded-lg"
        >
          Unggah Lembar Jawaban
        </button>
      </div>
    );
  }

  const passed = sub ? sub.finalGrade >= kktp : false;

  return (
    <div className="space-y-6">
      {/* Top Toolbar (Hidden when printing PDF) */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 flex-1 min-w-0">
          <label className="text-xs font-semibold text-slate-600 whitespace-nowrap">Peserta Didik:</label>
          <select
            value={selectedSubId}
            onChange={(e) => setSelectedSubId(e.target.value)}
            className="w-full sm:w-auto sm:min-w-[260px] px-3.5 py-2.5 text-sm font-semibold border border-slate-300 rounded-lg bg-white"
          >
            {sortedSubs.map((s) => (
              <option key={s.id} value={s.id}>
                {s.className} · Absen {s.absentNumber} — {s.studentName} ({formatIndonesianScore(s.finalGrade)})
              </option>
            ))}
          </select>
        </div>

        {sub && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('grading', sub.studentId)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-lg whitespace-nowrap"
            >
              <Pencil className="w-4 h-4" />
              Edit Hasil Koreksi
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#0F294A] hover:bg-[#173B69] text-white rounded-lg whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              Cetak Hasil Koreksi (PDF)
            </button>
          </div>
        )}
      </div>

      {/* Printable Student Correction Report */}
      {sub && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          {/* Official Header */}
          <div className="border-b-2 border-[#0F294A] pb-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-[#0F294A] tracking-wide">
                LAPORAN HASIL KOREKSI ASESMEN SUMATIF AKHIR SEMESTER GANJIL
              </div>
              <h2 className="font-display text-xl font-bold text-slate-900">
                {assessment?.schoolName || 'SMP Islam Bustanul Ulum Pakusari'}
              </h2>
              <div className="text-xs text-slate-600">
                Mata Pelajaran: {assessment?.subject || 'IPS'} · Kelas: {assessment?.gradeLevel || 'IX'} · Tahun Pelajaran:{' '}
                {assessment?.academicYear || '2026/2027'}
              </div>
              <div className="text-xs text-slate-600">
                Guru Pengampu: {assessment?.teacherName || 'Tifa Wisanti, S.Pd., M.Pd.'}
              </div>
            </div>

            <div className="text-left sm:text-right space-y-1">
              <div className="text-xs text-slate-500">Nilai Akhir (Skala 100)</div>
              <div className="font-mono text-3xl font-bold text-[#0F294A] tabular-nums">
                {formatIndonesianScore(sub.finalGrade)}
              </div>
              <div className={`text-xs font-semibold ${passed ? 'text-emerald-700' : 'text-red-700'}`}>
                {passed ? `Tuntas (KKTP ${kktp})` : `Belum Tuntas (KKTP ${kktp})`}
              </div>
            </div>
          </div>

          {/* Student Identity & Summary Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 border border-slate-200 rounded-lg p-4">
            <div className="space-y-1.5 text-xs">
              <div className="flex gap-2">
                <span className="text-slate-500 w-28">Nama Siswa</span>
                <span className="font-bold text-slate-900">: {sub.studentName}</span>
              </div>
              <div className="flex gap-2">
                <span className="text-slate-500 w-28">Kelas / Absen</span>
                <span className="font-semibold text-slate-800">: {sub.className} / No. {sub.absentNumber}</span>
              </div>
              <div className="flex gap-2">
                <span className="text-slate-500 w-28">NIS</span>
                <span className="font-mono text-slate-800">: {sub.nis || '-'}</span>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="bg-white border border-slate-200 rounded-lg p-2.5">
                <div className="text-[11px] text-slate-500">Skor PG</div>
                <div className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                  {sub.mcScore}/40
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-2.5">
                <div className="text-[11px] text-slate-500">Skor Uraian</div>
                <div className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                  {formatCleanNumber(sub.essayScore)}/30
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-2.5">
                <div className="text-[11px] text-slate-500">Total Skor</div>
                <div className="font-mono text-lg font-bold text-[#0F294A] tabular-nums">
                  {formatCleanNumber(sub.totalScore)}/70
                </div>
              </div>
            </div>
          </div>

          {/* Section A: 40 Multiple Choice Answers */}
          <div className="space-y-3 print-break-inside-avoid">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-slate-900">
                A. Hasil Pilihan Ganda (Nomor 1–40)
              </h3>
              <span className="text-xs font-mono text-slate-600 tabular-nums">
                Benar: {sub.mcCorrectCount} · Salah/Kosong: {40 - sub.mcCorrectCount} · Skor: {sub.mcScore}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2">
              {Array.from({ length: 40 }, (_, idx) => {
                const qNum = idx + 1;
                const ans = sub.mcAnswers[idx] || '-';
                const key = assessment?.mcQuestions[idx]?.correctAnswer || '-';
                const isCorrect = ans !== '-' && key !== '-' && ans === key;
                return (
                  <div
                    key={qNum}
                    className={`border rounded-md px-2.5 py-1.5 text-xs flex items-center justify-between ${
                      isCorrect
                        ? 'border-emerald-200 bg-emerald-50/50'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <span className="font-mono font-bold text-slate-700 tabular-nums">{qNum}.</span>
                    <span className="font-mono text-slate-800">
                      {ans} <span className="text-slate-400">/ {key}</span>
                    </span>
                    {isCorrect ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section B: 5 Essay Questions & Component Breakdown */}
          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-slate-900">
                B. Hasil Uraian & Rincian Rubrik (Nomor 41–45)
              </h3>
              <span className="text-xs font-mono font-semibold text-slate-700 tabular-nums">
                Total Skor Uraian: {formatCleanNumber(sub.essayScore)} / 30
              </span>
            </div>

            <div className="space-y-4">
              {sub.essayResults.map((er) => {
                const qMeta = assessment?.essayQuestions.find((q) => q.number === er.questionNumber);
                return (
                  <div
                    key={er.questionNumber}
                    className="border border-slate-200 rounded-lg p-4 space-y-3 print-break-inside-avoid"
                  >
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <div className="text-xs font-bold text-[#0F294A]">
                        Nomor {er.questionNumber} — {qMeta?.topic || 'Soal Uraian'}
                      </div>
                      <div className="font-mono text-xs font-bold text-slate-900 tabular-nums">
                        Skor: {formatCleanNumber(er.totalScore)} / {er.maxScore}
                      </div>
                    </div>

                    <div className="text-xs text-slate-700 bg-slate-50 rounded p-2.5">
                      <span className="font-semibold text-slate-800">Jawaban Siswa: </span>
                      {er.ocrText ? er.ocrText : <em className="text-slate-400">(Tidak ada jawaban)</em>}
                    </div>

                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-1.5 pr-3">Komponen Penilaian</th>
                          <th className="py-1.5 pr-3">Alasan Pemberian Skor</th>
                          <th className="py-1.5 text-right w-20">Skor</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {er.components.map((c) => (
                          <tr key={c.id}>
                            <td className="py-1.5 pr-3 font-medium text-slate-800">{c.label}</td>
                            <td className="py-1.5 pr-3 text-slate-600">{c.reason || '-'}</td>
                            <td className="py-1.5 text-right font-mono font-semibold tabular-nums">
                              {formatCleanNumber(c.score)} / {c.maxScore}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    {er.feedback && (
                      <div className="text-xs text-slate-600">
                        <strong>Umpan Balik:</strong> {er.feedback}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Teacher Notes */}
          <div className="border border-slate-200 rounded-lg p-4 bg-slate-50 space-y-1 print-break-inside-avoid">
            <div className="text-xs font-bold text-slate-800">Catatan Guru</div>
            <p className="text-xs text-slate-700 leading-relaxed">
              {sub.teacherNotes || 'Terus tingkatkan pemahaman konsep IPS serta ketelitian dalam menganalisis kasus.'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
