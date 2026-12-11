import React, { useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  ArrowUpDown,
  FileSpreadsheet,
  Pencil,
  Printer,
  Search,
} from 'lucide-react';
import type { AppNavTab, Assessment, Student, Submission } from '../types';
import { formatCleanNumber, formatIndonesianScore } from '../lib/grading';

interface Props {
  assessment: Assessment | null;
  students: Student[];
  submissions: Submission[];
  onNavigate: (tab: AppNavTab, studentId?: string) => void;
}

type SortKey = 'absent' | 'name' | 'grade';

export const RecapView: React.FC<Props> = ({
  assessment,
  students,
  submissions,
  onNavigate,
}) => {
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState<SortKey>('absent');
  const [sortAsc, setSortAsc] = useState(true);

  const kktp = assessment?.kktp ?? 75;

  const submissionByStudent = useMemo(() => {
    const map = new Map<string, Submission>();
    for (const s of submissions) map.set(s.studentId, s);
    return map;
  }, [submissions]);

  const uniqueClasses = useMemo(() => {
    const set = new Set(students.map((s) => s.className).filter(Boolean));
    return Array.from(set).sort();
  }, [students]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const joined = students.map((st) => {
      const sub = submissionByStudent.get(st.id) || null;
      const getEssay = (num: number) =>
        sub?.essayResults.find((e) => e.questionNumber === num)?.totalScore ?? 0;
      return {
        student: st,
        sub,
        pg: sub?.mcScore ?? 0,
        u41: getEssay(41),
        u42: getEssay(42),
        u43: getEssay(43),
        u44: getEssay(44),
        u45: getEssay(45),
        essayTotal: sub?.essayScore ?? 0,
        total: sub?.totalScore ?? 0,
        finalGrade: sub?.finalGrade ?? 0,
      };
    });

    const filtered = joined.filter((r) => {
      if (classFilter !== 'ALL' && r.student.className !== classFilter) return false;
      if (q && !r.student.name.toLowerCase().includes(q)) return false;
      return true;
    });

    filtered.sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'name') {
        cmp = a.student.name.localeCompare(b.student.name);
      } else if (sortBy === 'grade') {
        cmp = a.finalGrade - b.finalGrade;
      } else {
        cmp =
          a.student.className.localeCompare(b.student.className) ||
          a.student.absentNumber - b.student.absentNumber;
      }
      return sortAsc ? cmp : -cmp;
    });

    return filtered;
  }, [students, submissionByStudent, search, classFilter, sortBy, sortAsc]);

  const handleSort = (key: SortKey) => {
    if (sortBy === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortBy(key);
      setSortAsc(key !== 'grade');
    }
  };

  const handleExportExcel = () => {
    const dataRows = rows.map((r, idx) => ({
      Nomor: idx + 1,
      'Nomor Absen': r.student.absentNumber,
      Kelas: r.student.className,
      'Nama Peserta Didik': r.student.name,
      'Skor Pilihan Ganda': r.sub ? r.pg : 0,
      'Skor Uraian 41': r.sub ? r.u41 : 0,
      'Skor Uraian 42': r.sub ? r.u42 : 0,
      'Skor Uraian 43': r.sub ? r.u43 : 0,
      'Skor Uraian 44': r.sub ? r.u44 : 0,
      'Skor Uraian 45': r.sub ? r.u45 : 0,
      'Total Skor Uraian': r.sub ? r.essayTotal : 0,
      'Total Skor': r.sub ? r.total : 0,
      'Nilai Akhir': r.sub ? Number(r.finalGrade.toFixed(2)) : 0,
      Status: !r.sub
        ? 'Belum Dikoreksi'
        : r.finalGrade >= kktp
        ? 'Tuntas'
        : 'Belum Tuntas',
    }));

    const ws = XLSX.utils.json_to_sheet(dataRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Rekap Nilai IPS IX');
    const classSuffix = classFilter === 'ALL' ? 'Semua_Kelas' : classFilter;
    XLSX.writeFile(wb, `Rekap_Nilai_IPS_IX_${classSuffix}.xlsx`);
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls (No Print) */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Rekapitulasi Nilai Seluruh Kelas
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Skor PG (Maks 40) + Uraian 41–45 (Maks 30) = Total (Maks 70) · Nilai Akhir = (Total ÷ 70) × 100
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportExcel}
            disabled={rows.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Unduh Excel (.xlsx)
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            disabled={rows.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#0F294A] hover:bg-[#173B69] disabled:opacity-50 text-white rounded-lg whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            Cetak Rekap PDF
          </button>
        </div>
      </div>

      {/* Filter & Sort Bar (No Print) */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama peserta didik..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F294A]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-white"
          >
            <option value="ALL">Semua Kelas</option>
            {uniqueClasses.map((c) => (
              <option key={c} value={c}>
                Kelas {c}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => handleSort('name')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border rounded-lg whitespace-nowrap ${
              sortBy === 'name'
                ? 'border-[#0F294A] bg-slate-50 text-[#0F294A]'
                : 'border-slate-300 text-slate-700'
            }`}
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            Urut Nama
          </button>
          <button
            type="button"
            onClick={() => handleSort('grade')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border rounded-lg whitespace-nowrap ${
              sortBy === 'grade'
                ? 'border-[#0F294A] bg-slate-50 text-[#0F294A]'
                : 'border-slate-300 text-slate-700'
            }`}
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            Urut Nilai
          </button>
        </div>
      </div>

      {/* Printable Header (Visible only on print) */}
      <div className="hidden print-only border-b-2 border-slate-900 pb-3 mb-4">
        <h2 className="font-display text-lg font-bold">
          REKAPITULASI NILAI ASESMEN SUMATIF AKHIR SEMESTER GANJIL
        </h2>
        <div className="text-xs text-slate-700">
          {assessment?.schoolName || 'SMP Islam Bustanul Ulum Pakusari'} · Mata Pelajaran:{' '}
          {assessment?.subject || 'IPS'} · Kelas: {classFilter === 'ALL' ? 'IX' : classFilter} · Tahun
          Pelajaran {assessment?.academicYear || '2026/2027'} · Guru:{' '}
          {assessment?.teacherName || 'Tifa Wisanti, S.Pd., M.Pd.'}
        </div>
      </div>

      {/* 12-Column Recap Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
                <th className="py-3 px-3 w-12 text-center">No</th>
                <th className="py-3 px-3 w-20 text-center">Absen</th>
                <th className="py-3 px-3 min-w-[180px]">Nama Peserta Didik</th>
                <th className="py-3 px-2.5 text-right whitespace-nowrap">Skor PG</th>
                <th className="py-3 px-2.5 text-right whitespace-nowrap">Uraian 41</th>
                <th className="py-3 px-2.5 text-right whitespace-nowrap">Uraian 42</th>
                <th className="py-3 px-2.5 text-right whitespace-nowrap">Uraian 43</th>
                <th className="py-3 px-2.5 text-right whitespace-nowrap">Uraian 44</th>
                <th className="py-3 px-2.5 text-right whitespace-nowrap">Uraian 45</th>
                <th className="py-3 px-2.5 text-right whitespace-nowrap">Total Uraian</th>
                <th className="py-3 px-2.5 text-right whitespace-nowrap">Total Skor</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Nilai Akhir</th>
                <th className="no-print py-3 px-3 text-right w-24">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={13} className="py-10 text-center text-slate-500 text-sm">
                    Belum ada data peserta didik atau nilai untuk ditampilkan.
                  </td>
                </tr>
              ) : (
                rows.map((r, idx) => (
                  <tr key={r.student.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 px-3 text-center font-mono text-slate-500 tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono font-semibold text-slate-800 tabular-nums">
                      {r.student.absentNumber}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-slate-900">{r.student.name}</div>
                      <div className="text-[11px] text-slate-500">{r.student.className}</div>
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">
                      {r.sub ? r.pg : '-'}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">
                      {r.sub ? formatCleanNumber(r.u41) : '-'}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">
                      {r.sub ? formatCleanNumber(r.u42) : '-'}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">
                      {r.sub ? formatCleanNumber(r.u43) : '-'}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">
                      {r.sub ? formatCleanNumber(r.u44) : '-'}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">
                      {r.sub ? formatCleanNumber(r.u45) : '-'}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono font-semibold text-slate-800 tabular-nums">
                      {r.sub ? formatCleanNumber(r.essayTotal) : '-'}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono font-semibold text-[#0F294A] tabular-nums">
                      {r.sub ? formatCleanNumber(r.total) : '-'}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-mono font-bold tabular-nums ${
                        !r.sub
                          ? 'text-slate-400'
                          : r.finalGrade >= kktp
                          ? 'text-emerald-700'
                          : 'text-red-700'
                      }`}
                    >
                      {r.sub ? formatIndonesianScore(r.finalGrade) : 'Belum'}
                    </td>
                    <td className="no-print py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => onNavigate(r.sub ? 'grading' : 'upload', r.student.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold border border-slate-300 text-slate-700 hover:bg-slate-100 rounded-md whitespace-nowrap"
                      >
                        <Pencil className="w-3 h-3" />
                        {r.sub ? 'Edit' : 'Input'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
