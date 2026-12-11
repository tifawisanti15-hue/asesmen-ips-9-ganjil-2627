import React, { useEffect, useState } from 'react';
import { Download, Save, Sparkles } from 'lucide-react';
import type { Assessment, Student, Submission, TeacherProfile } from '../types';
import { saveAssessment, updateTeacherProfile } from '../lib/firestoreRepo';

interface Props {
  teacherUid: string;
  profile: TeacherProfile | null;
  assessment: Assessment | null;
  students: Student[];
  submissions: Submission[];
  onRefresh: () => Promise<void>;
  onSeedSampleData: () => Promise<void>;
  seeding: boolean;
}

export const SettingsView: React.FC<Props> = ({
  teacherUid,
  profile,
  assessment,
  students,
  submissions,
  onRefresh,
  onSeedSampleData,
  seeding,
}) => {
  const [displayName, setDisplayName] = useState(profile?.displayName || 'Tifa Wisanti, S.Pd., M.Pd.');
  const [schoolName, setSchoolName] = useState(profile?.schoolName || 'SMP Islam Bustanul Ulum Pakusari');
  const [nip, setNip] = useState(profile?.nip || '');
  const [defaultKktp, setDefaultKktp] = useState(String(assessment?.kktp ?? profile?.defaultKktp ?? 75));
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setSchoolName(profile.schoolName || '');
      setNip(profile.nip || '');
      setDefaultKktp(String(assessment?.kktp ?? profile.defaultKktp ?? 75));
    }
  }, [profile, assessment?.kktp]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback('');
    try {
      const kktpVal = Math.max(0, Math.min(100, Number(defaultKktp) || 75));
      await updateTeacherProfile(teacherUid, {
        displayName: displayName.trim(),
        schoolName: schoolName.trim(),
        nip: nip.trim(),
        defaultKktp: kktpVal,
      });
      if (assessment) {
        await saveAssessment(
          {
            ...assessment,
            teacherName: displayName.trim(),
            schoolName: schoolName.trim(),
            kktp: kktpVal,
          },
          false
        );
      }
      await onRefresh();
      setFeedback('Pengaturan guru, identitas sekolah, dan KKTP berhasil disimpan.');
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadBackupJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      application: 'CERDAS IPS',
      profile,
      assessment,
      students,
      submissions,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Backup_CERDAS_IPS_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">Pengaturan Profil & Asesmen</h2>
          <p className="text-xs text-slate-500 mt-1">
            Kelola identitas guru, nama sekolah untuk kop laporan PDF, dan nilai KKTP yang disetujui guru.
          </p>
        </div>

        {feedback && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg px-4 py-3 text-xs font-medium">
            {feedback}
          </div>
        )}

        <form onSubmit={handleSaveSettings} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Guru Pengampu</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">NIP / NIY</label>
              <input
                type="text"
                value={nip}
                onChange={(e) => setNip(e.target.value)}
                placeholder="Opsional"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Sekolah</label>
              <input
                type="text"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nilai KKTP (Kriteria Ketercapaian Tujuan Pembelajaran)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={defaultKktp}
                onChange={(e) => setDefaultKktp(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#0F294A] hover:bg-[#173B69] disabled:opacity-50 text-white rounded-lg"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
            </button>
          </div>
        </form>
      </div>

      {/* Backup & Sample Data Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3 flex flex-col justify-between">
          <div className="space-y-1.5">
            <h3 className="font-display text-base font-bold text-slate-900">Pencadangan Data (Backup)</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Unduh seluruh data asesmen, daftar peserta didik, dan hasil koreksi dalam format JSON sebagai arsip cadangan guru.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadBackupJson}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold border border-[#0F294A] text-[#0F294A] hover:bg-slate-50 rounded-lg"
          >
            <Download className="w-4 h-4" />
            Unduh Cadangan Data JSON
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3 flex flex-col justify-between">
          <div className="space-y-1.5">
            <h3 className="font-display text-base font-bold text-slate-900">Data Uji Coba Contoh</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Muat data contoh peserta didik kelas IX termasuk contoh pengujian resmi (Skor PG = 32, Skor Uraian = 24, Total = 56, Nilai Akhir = 80,00).
            </p>
          </div>
          <button
            type="button"
            onClick={onSeedSampleData}
            disabled={seeding}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg"
          >
            <Sparkles className="w-4 h-4" />
            {seeding ? 'Memuat Data Contoh...' : 'Muat Data Uji Coba Contoh'}
          </button>
        </div>
      </div>
    </div>
  );
};
