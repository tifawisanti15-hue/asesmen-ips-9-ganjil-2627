import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Save, TrendingDown, TrendingUp } from 'lucide-react';
import type { Assessment, Submission } from '../types';
import { formatIndonesianScore } from '../lib/grading';
import { saveAssessment } from '../lib/firestoreRepo';

interface Props {
  assessment: Assessment | null;
  submissions: Submission[];
  onRefresh: () => Promise<void>;
}

export const AnalysisView: React.FC<Props> = ({ assessment, submissions, onRefresh }) => {
  const [kktpInput, setKktpInput] = useState(String(assessment?.kktp ?? 75));
  const [savingKktp, setSavingKktp] = useState(false);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (assessment) {
      setKktpInput(String(assessment.kktp));
    }
  }, [assessment?.kktp]);

  const activeKktp = assessment?.kktp ?? 75;

  const gradedSubs = useMemo(
    () => submissions.filter((s) => s.gradingStatus === 'selesai' || s.gradingStatus === 'perlu_verifikasi'),
    [submissions]
  );

  const stats = useMemo(() => {
    const grades = gradedSubs.map((s) => s.finalGrade);
    const count = grades.length;
    const avg = count ? grades.reduce((a, b) => a + b, 0) / count : 0;
    const max = count ? Math.max(...grades) : 0;
    const min = count ? Math.min(...grades) : 0;
    const passed = gradedSubs.filter((s) => s.finalGrade >= activeKktp).length;
    const notPassed = count - passed;
    return { count, avg, max, min, passed, notPassed };
  }, [gradedSubs, activeKktp]);

  // Item analysis for 40 MC questions
  const mcAnalysis = useMemo(() => {
    if (!assessment) return [];
    return assessment.mcQuestions.map((q, idx) => {
      let correct = 0;
      for (const sub of gradedSubs) {
        if ((sub.mcAnswers[idx] || '') === q.correctAnswer && q.correctAnswer !== '') {
          correct += 1;
        }
      }
      const accuracy = gradedSubs.length > 0 ? (correct / gradedSubs.length) * 100 : 0;
      return {
        number: q.number,
        topic: q.topic,
        cognitiveLevel: q.cognitiveLevel,
        correct,
        total: gradedSubs.length,
        accuracy,
      };
    });
  }, [assessment, gradedSubs]);

  // Essay achievement analysis 41-45
  const essayAnalysis = useMemo(() => {
    if (!assessment) return [];
    return assessment.essayQuestions.map((q) => {
      let sum = 0;
      for (const sub of gradedSubs) {
        const found = sub.essayResults.find((e) => e.questionNumber === q.number);
        sum += found?.totalScore ?? 0;
      }
      const avgScore = gradedSubs.length > 0 ? sum / gradedSubs.length : 0;
      const pct = q.maxScore > 0 ? (avgScore / q.maxScore) * 100 : 0;
      return {
        number: q.number,
        topic: q.topic,
        maxScore: q.maxScore,
        avgScore,
        pct,
      };
    });
  }, [assessment, gradedSubs]);

  // Topic mastery summary combining MC and Essay
  const topicMastery = useMemo(() => {
    const map = new Map<string, { sumPct: number; count: number }>();
    for (const item of mcAnalysis) {
      const prev = map.get(item.topic) || { sumPct: 0, count: 0 };
      map.set(item.topic, { sumPct: prev.sumPct + item.accuracy, count: prev.count + 1 });
    }
    for (const item of essayAnalysis) {
      const prev = map.get(item.topic) || { sumPct: 0, count: 0 };
      map.set(item.topic, { sumPct: prev.sumPct + item.pct, count: prev.count + 1 });
    }
    const entries = Array.from(map.entries()).map(([topic, val]) => ({
      topic,
      masteryPct: val.count > 0 ? val.sumPct / val.count : 0,
    }));
    return {
      mastered: entries.filter((e) => e.masteryPct >= 75).sort((a, b) => b.masteryPct - a.masteryPct),
      needsWork: entries.filter((e) => e.masteryPct < 75).sort((a, b) => a.masteryPct - b.masteryPct),
    };
  }, [mcAnalysis, essayAnalysis]);

  const handleSaveKktp = async () => {
    if (!assessment) return;
    const val = Math.max(0, Math.min(100, Number(kktpInput) || 0));
    setSavingKktp(true);
    setFeedback('');
    try {
      await saveAssessment({ ...assessment, kktp: val }, false);
      await onRefresh();
      setFeedback(`KKTP resmi berhasil diperbarui oleh guru menjadi ${val}.`);
    } finally {
      setSavingKktp(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Teacher-Approved KKTP Control */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">Analisis Hasil Asesmen</h2>
          <p className="text-xs text-slate-500 mt-1">
            Analisis ketuntasan KKTP, ketepatan butir soal PG 1–40, capaian uraian 41–45, dan pemetaan penguasaan materi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2">
          <label className="text-xs font-semibold text-slate-700 whitespace-nowrap">
            Atur KKTP Guru:
          </label>
          <input
            type="number"
            min={0}
            max={100}
            value={kktpInput}
            onChange={(e) => setKktpInput(e.target.value)}
            className="w-16 px-2 py-1 text-xs font-mono font-bold border border-slate-300 rounded bg-white text-center tabular-nums"
          />
          <button
            type="button"
            onClick={handleSaveKktp}
            disabled={savingKktp || !assessment}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#0F294A] hover:bg-[#173B69] disabled:opacity-50 text-white rounded-md whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            {savingKktp ? 'Menyimpan...' : 'Tetapkan KKTP'}
          </button>
        </div>
      </div>

      {feedback && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl px-4 py-3 text-xs font-medium">
          {feedback}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Rata-rata Kelas</div>
          <div className="font-mono text-2xl font-bold text-[#0F294A] mt-1 tabular-nums">
            {formatIndonesianScore(stats.avg)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Nilai Tertinggi</div>
          <div className="font-mono text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
            {formatIndonesianScore(stats.max)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Nilai Terendah</div>
          <div className="font-mono text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {formatIndonesianScore(stats.min)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Mencapai KKTP ({activeKktp})</div>
          <div className="font-mono text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
            {stats.passed} <span className="text-xs font-normal text-slate-500">siswa</span>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Belum Mencapai KKTP</div>
          <div className="font-mono text-2xl font-bold text-amber-700 mt-1 tabular-nums">
            {stats.notPassed} <span className="text-xs font-normal text-slate-500">siswa</span>
          </div>
        </div>
      </div>

      {/* Topic Mastery Identification */}
      {gradedSubs.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-emerald-700 font-display text-base font-bold">
              <TrendingUp className="w-5 h-5" />
              <span>Materi yang Sudah Dikuasai (≥ 75%)</span>
            </div>
            {topicMastery.mastered.length === 0 ? (
              <p className="text-xs text-slate-500">Belum ada materi dengan penguasaan di atas 75%.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {topicMastery.mastered.slice(0, 8).map((t) => (
                  <div key={t.topic} className="py-2 flex items-center justify-between gap-3 text-xs">
                    <span className="text-slate-800 font-medium">{t.topic}</span>
                    <span className="font-mono font-bold text-emerald-700 tabular-nums">
                      {formatIndonesianScore(t.masteryPct, 1)}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-amber-700 font-display text-base font-bold">
              <TrendingDown className="w-5 h-5" />
              <span>Materi yang Perlu Diperkuat (&lt; 75%)</span>
            </div>
            {topicMastery.needsWork.length === 0 ? (
              <div className="flex items-center gap-2 text-xs text-emerald-700">
                <CheckCircle2 className="w-4 h-4" />
                <span>Seluruh topik materi telah mencapai tingkat penguasaan ≥ 75%.</span>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {topicMastery.needsWork.slice(0, 8).map((t) => (
                  <div key={t.topic} className="py-2 flex items-center justify-between gap-3 text-xs">
                    <span className="text-slate-800 font-medium">{t.topic}</span>
                    <span className="font-mono font-bold text-amber-700 tabular-nums">
                      {formatIndonesianScore(t.masteryPct, 1)}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Essay Achievement Breakdown 41-45 */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h3 className="font-display text-base font-bold text-slate-900">
          Capaian Soal Uraian (Nomor 41–45)
        </h3>
        <div className="space-y-3">
          {essayAnalysis.map((e) => (
            <div key={e.number} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-800">
                  No. {e.number} · {e.topic}
                </span>
                <span className="font-mono text-slate-700 tabular-nums">
                  Rata-rata {formatIndonesianScore(e.avgScore, 2)} / {e.maxScore} ({formatIndonesianScore(e.pct, 1)}%)
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${e.pct >= 75 ? 'bg-emerald-600' : 'bg-[#0F294A]'}`}
                  style={{ width: `${Math.min(100, Math.round(e.pct))}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* MC Item Accuracy Table 1-40 */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200">
          <h3 className="font-display text-base font-bold text-slate-900">
            Analisis Ketepatan Butir Soal Pilihan Ganda (Nomor 1–40)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <th className="py-2.5 px-4 w-16">No</th>
                <th className="py-2.5 px-4">Materi</th>
                <th className="py-2.5 px-4 w-24">Level</th>
                <th className="py-2.5 px-4 w-32 text-right">Siswa Benar</th>
                <th className="py-2.5 px-4 w-48">Ketepatan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {mcAnalysis.map((item) => (
                <tr key={item.number} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-4 font-mono font-bold tabular-nums">{item.number}</td>
                  <td className="py-2.5 px-4 text-slate-800">{item.topic}</td>
                  <td className="py-2.5 px-4 font-mono text-slate-600">{item.cognitiveLevel}</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                    {item.correct} / {item.total}
                  </td>
                  <td className="py-2.5 px-4">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            item.accuracy >= 75
                              ? 'bg-emerald-600'
                              : item.accuracy >= 50
                              ? 'bg-[#0F294A]'
                              : 'bg-amber-600'
                          }`}
                          style={{ width: `${Math.round(item.accuracy)}%` }}
                        />
                      </div>
                      <span className="font-mono w-12 text-right tabular-nums">
                        {formatIndonesianScore(item.accuracy, 0)}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
