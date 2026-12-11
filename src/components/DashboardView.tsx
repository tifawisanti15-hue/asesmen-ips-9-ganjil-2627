import React from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  Sparkles,
  Upload,
  Users,
} from 'lucide-react';
import type { AppNavTab, Assessment, Student, Submission } from '../types';
import { formatIndonesianScore } from '../lib/grading';

interface Props {
  assessment: Assessment | null;
  students: Student[];
  submissions: Submission[];
  onNavigate: (tab: AppNavTab, studentId?: string) => void;
  onSeedSampleData: () => Promise<void>;
  seeding: boolean;
}

export const DashboardView: React.FC<Props> = ({
  assessment,
  students,
  submissions,
  onNavigate,
  onSeedSampleData,
  seeding,
}) => {
  const kktp = assessment?.kktp ?? 75;
  const submissionByStudent = new Map<string, Submission>();
  for (const sub of submissions) {
    submissionByStudent.set(sub.studentId, sub);
  }

  const gradedSubmissions = submissions.filter(
    (s) => s.gradingStatus === 'selesai' || s.gradingStatus === 'perlu_verifikasi'
  );
  const gradedCount = gradedSubmissions.length;
  const ungradedCount = Math.max(0, students.length - gradedCount);
  const needsVerificationList = gradedSubmissions.filter((s) => s.gradingStatus === 'perlu_verifikasi');

  const grades = gradedSubmissions.map((s) => s.finalGrade);
  const avgGrade = grades.length ? grades.reduce((a, b) => a + b, 0) / grades.length : 0;
  const maxGrade = grades.length ? Math.max(...grades) : 0;
  const minGrade = grades.length ? Math.min(...grades) : 0;
  const passedCount = gradedSubmissions.filter((s) => s.finalGrade >= kktp).length;
  const passPercent = gradedCount > 0 ? (passedCount / gradedCount) * 100 : 0;

  // Grade distribution buckets
  const buckets = [
    { label: '0 – 59', min: 0, max: 59.99, count: 0, color: 'bg-red-500' },
    { label: '60 – 74', min: 60, max: 74.99, count: 0, color: 'bg-amber-500' },
    { label: '75 – 84', min: 75, max: 84.99, count: 0, color: 'bg-[#0F294A]' },
    { label: '85 – 100', min: 85, max: 100, count: 0, color: 'bg-emerald-600' },
  ];
  for (const g of grades) {
    const b = buckets.find((x) => g >= x.min && g <= x.max);
    if (b) b.count += 1;
  }
  const maxBucketCount = Math.max(1, ...buckets.map((b) => b.count));

  return (
    <div className="space-y-6">
      {/* Top Context Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>{assessment?.subject || 'Ilmu Pengetahuan Sosial (IPS)'}</span>
            <span aria-hidden="true">·</span>
            <span>{assessment?.gradeLevel || 'Kelas IX SMP'}</span>
            <span aria-hidden="true">·</span>
            <span>Tahun Pelajaran {assessment?.academicYear || '2026/2027'}</span>
            <span aria-hidden="true">·</span>
            <span>KKTP {kktp}</span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
            {assessment?.title || 'Asesmen Sumatif Akhir Semester Ganjil IPS Kelas IX'}
          </h2>
          <div className="flex flex-wrap items-center gap-3 text-xs pt-1">
            {assessment?.isConfirmed ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                <CheckCircle2 className="w-4 h-4" />
                Kunci Jawaban & Rubrik Terkonfirmasi
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-amber-700 font-medium">
                <AlertCircle className="w-4 h-4" />
                Kunci Jawaban & Rubrik Belum Dikonfirmasi Guru
              </span>
            )}
            <span aria-hidden="true" className="text-slate-300">|</span>
            <span className="text-slate-600">
              Skor Maksimal: 40 PG + 30 Uraian = <strong className="tabular-nums">70</strong>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {!assessment?.isConfirmed && (
            <button
              type="button"
              onClick={() => onNavigate('assessments')}
              className="px-4 py-2.5 text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white rounded-lg transition-colors whitespace-nowrap"
            >
              Periksa & Konfirmasi Kunci
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('upload')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#0F294A] hover:bg-[#173B69] text-white rounded-lg transition-colors whitespace-nowrap"
          >
            <Upload className="w-4 h-4" />
            Unggah Lembar Jawaban
          </button>
        </div>
      </div>

      {/* Empty Onboarding Helper when no students exist */}
      {students.length === 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="font-display text-base font-bold text-slate-900">
              Belum Ada Data Peserta Didik
            </h3>
            <p className="text-sm text-slate-600 max-w-2xl">
              Tambahkan peserta didik secara manual / impor Excel, atau muat data contoh kelas IX (termasuk uji coba skor PG 32 + Uraian 24 = Nilai 80,00) untuk melihat simulasi lengkap.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('students')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <Users className="w-4 h-4" />
              Kelola Peserta Didik
            </button>
            <button
              type="button"
              onClick={onSeedSampleData}
              disabled={seeding}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-lg transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" />
              {seeding ? 'Memuat Data Contoh...' : 'Muat Data Uji Coba Contoh'}
            </button>
          </div>
        </div>
      )}

      {/* 6 Primary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
          <div className="text-xs font-medium text-slate-500">Sudah Dikoreksi</div>
          <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums">{gradedCount}</div>
          <div className="text-xs text-slate-500">dari {students.length} siswa</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
          <div className="text-xs font-medium text-slate-500">Belum Dikoreksi</div>
          <div className="font-mono text-2xl font-bold text-amber-700 tabular-nums">{ungradedCount}</div>
          <div className="text-xs text-slate-500">peserta didik</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
          <div className="text-xs font-medium text-slate-500">Rata-rata Kelas</div>
          <div className="font-mono text-2xl font-bold text-[#0F294A] tabular-nums">
            {gradedCount ? formatIndonesianScore(avgGrade) : '0,00'}
          </div>
          <div className="text-xs text-slate-500">skala 0 – 100</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
          <div className="text-xs font-medium text-slate-500">Nilai Tertinggi</div>
          <div className="font-mono text-2xl font-bold text-emerald-700 tabular-nums">
            {gradedCount ? formatIndonesianScore(maxGrade) : '0,00'}
          </div>
          <div className="text-xs text-slate-500">capaian terbaik</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
          <div className="text-xs font-medium text-slate-500">Nilai Terendah</div>
          <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {gradedCount ? formatIndonesianScore(minGrade) : '0,00'}
          </div>
          <div className="text-xs text-slate-500">perlu pendampingan</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
          <div className="text-xs font-medium text-slate-500">Ketuntasan KKTP</div>
          <div className="font-mono text-2xl font-bold text-emerald-700 tabular-nums">
            {gradedCount ? `${formatIndonesianScore(passPercent, 1)}%` : '0,0%'}
          </div>
          <div className="text-xs text-slate-500">
            {passedCount} tuntas (KKTP {kktp})
          </div>
        </div>
      </div>

      {/* Main Split: Distribution Chart + Verification Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Grade Distribution Chart */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4 mb-6">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">Distribusi Nilai Peserta Didik</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Sebaran nilai akhir skala 0–100 berdasarkan rentang capaian
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('analysis')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F294A] hover:underline whitespace-nowrap"
              >
                Lihat Analisis Lengkap
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {gradedCount === 0 ? (
              <div className="py-12 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-lg">
                Grafik distribusi nilai akan tampil otomatis setelah minimal satu peserta didik selesai dikoreksi.
              </div>
            ) : (
              <div className="space-y-4">
                {buckets.map((bucket) => {
                  const pct = Math.round((bucket.count / maxBucketCount) * 100);
                  const sharePct = gradedCount > 0 ? Math.round((bucket.count / gradedCount) * 100) : 0;
                  return (
                    <div key={bucket.label} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-700 font-mono tabular-nums">{bucket.label}</span>
                        <span className="text-slate-600 tabular-nums">
                          <strong>{bucket.count}</strong> siswa ({sharePct}%)
                        </span>
                      </div>
                      <div className="w-full h-3 bg-slate-100 rounded-md overflow-hidden">
                        <div
                          className={`h-full ${bucket.color} rounded-md transition-all duration-300`}
                          style={{ width: `${bucket.count > 0 ? Math.max(4, pct) : 0}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-6 mt-6 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
            <span>Rumus Nilai Akhir: (Skor PG + Skor Uraian) ÷ 70 × 100</span>
            <button
              type="button"
              onClick={() => onNavigate('recap')}
              className="font-semibold text-emerald-700 hover:underline whitespace-nowrap"
            >
              Buka Rekapitulasi Kelas
            </button>
          </div>
        </div>

        {/* Verification & Pending Students */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">Antrean Verifikasi Guru</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Siswa dengan tulisan meragukan atau belum dikoreksi
                </p>
              </div>
              <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                {needsVerificationList.length} perlu cek
              </span>
            </div>

            {students.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-lg">
                Belum ada daftar peserta didik yang terdaftar.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {students.slice(0, 6).map((st) => {
                  const sub = submissionByStudent.get(st.id);
                  const statusLabel =
                    sub?.gradingStatus === 'perlu_verifikasi'
                      ? 'Perlu Verifikasi Guru'
                      : sub?.gradingStatus === 'selesai'
                      ? 'Selesai Dikoreksi'
                      : 'Belum Dikoreksi';
                  return (
                    <div key={st.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 truncate">{st.name}</div>
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span>{st.className}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">Absen {st.absentNumber}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              sub?.gradingStatus === 'perlu_verifikasi'
                                ? 'text-amber-700 font-medium'
                                : sub?.gradingStatus === 'selesai'
                                ? 'text-emerald-700 font-medium'
                                : 'text-slate-500'
                            }
                          >
                            {statusLabel}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate(
                            sub ? (sub.gradingStatus === 'perlu_verifikasi' ? 'grading' : 'results') : 'upload',
                            st.id
                          )
                        }
                        className="px-3 py-1.5 text-xs font-semibold border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
                      >
                        {sub ? (sub.gradingStatus === 'perlu_verifikasi' ? 'Verifikasi' : 'Detail') : 'Input'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onNavigate('grading')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F294A] hover:underline whitespace-nowrap"
            >
              <ClipboardCheck className="w-4 h-4" />
              Buka Panel Koreksi Otomatis
            </button>
            <button
              type="button"
              onClick={() => onNavigate('results')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 whitespace-nowrap"
            >
              <FileCheck2 className="w-4 h-4" />
              Hasil per Siswa
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
