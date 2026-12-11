import React, { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  Download,
  FileSpreadsheet,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import type { Student } from '../types';
import { generateSafeId, removeStudent, saveStudent } from '../lib/firestoreRepo';

interface Props {
  teacherUid: string;
  students: Student[];
  onRefresh: () => Promise<void>;
}

export const StudentsView: React.FC<Props> = ({ teacherUid, students, onRefresh }) => {
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState('');
  const [className, setClassName] = useState('IX-A');
  const [absentNumber, setAbsentNumber] = useState('1');
  const [nis, setNis] = useState('');
  const [nisn, setNisn] = useState('');

  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const uniqueClasses = useMemo(() => {
    const set = new Set(students.map((s) => s.className).filter(Boolean));
    return Array.from(set).sort();
  }, [students]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (classFilter !== 'ALL' && s.className !== classFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        (s.nis || '').toLowerCase().includes(q) ||
        (s.nisn || '').toLowerCase().includes(q) ||
        String(s.absentNumber).includes(q)
      );
    });
  }, [students, search, classFilter]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setClassName('IX-A');
    setAbsentNumber(String(students.length + 1));
    setNis('');
    setNisn('');
    setShowForm(false);
  };

  const openEdit = (st: Student) => {
    setEditingId(st.id);
    setName(st.name);
    setClassName(st.className);
    setAbsentNumber(String(st.absentNumber));
    setNis(st.nis || '');
    setNisn(st.nisn || '');
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !className.trim()) {
      setFeedback({ type: 'error', text: 'Nama peserta didik dan kelas wajib diisi.' });
      return;
    }
    const abs = Math.max(1, Math.round(Number(absentNumber) || 1));
    setSaving(true);
    setFeedback(null);
    try {
      const isNew = !editingId;
      await saveStudent(
        {
          id: editingId || generateSafeId('stu'),
          teacherUid,
          name: name.trim(),
          className: className.trim(),
          absentNumber: abs,
          nis: nis.trim(),
          nisn: nisn.trim(),
        },
        isNew
      );
      await onRefresh();
      setFeedback({
        type: 'success',
        text: isNew ? 'Peserta didik berhasil ditambahkan.' : 'Data peserta didik berhasil diperbarui.',
      });
      resetForm();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menyimpan data peserta didik.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setSaving(true);
    setFeedback(null);
    try {
      await removeStudent(id);
      await onRefresh();
      setConfirmDeleteId(null);
      setFeedback({ type: 'success', text: 'Data peserta didik dihapus.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menghapus data peserta didik.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadTemplate = () => {
    const rows = [
      { 'No Absen': 1, Nama: 'Andi Pratama', Kelas: 'IX-A', NIS: '20260901', NISN: '0091234501' },
      { 'No Absen': 2, Nama: 'Siti Aisyah', Kelas: 'IX-A', NIS: '20260902', NISN: '0091234502' },
    ];
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Peserta Didik');
    XLSX.writeFile(wb, 'Template_Peserta_Didik_IPS_IX.xlsx');
  };

  const handleExcelImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    setFeedback(null);
    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);

      if (rawRows.length === 0) {
        throw new Error('File Excel kosong atau tidak memiliki baris data.');
      }

      let importedCount = 0;
      for (const row of rawRows) {
        const keys = Object.keys(row);
        const findVal = (candidates: string[]) => {
          const matchKey = keys.find((k) => candidates.some((c) => k.toLowerCase().includes(c)));
          return matchKey ? String(row[matchKey] ?? '').trim() : '';
        };

        const rowName = findVal(['nama', 'name', 'peserta']);
        const rowClass = findVal(['kelas', 'class', 'rombel']) || 'IX-A';
        const rowAbs = Number(findVal(['absen', 'urut', 'no'])) || importedCount + 1;
        const rowNis = findVal(['nis']);
        const rowNisn = findVal(['nisn']);

        if (!rowName) continue;

        await saveStudent(
          {
            id: generateSafeId('stu'),
            teacherUid,
            name: rowName,
            className: rowClass,
            absentNumber: Math.max(1, Math.round(rowAbs)),
            nis: rowNis,
            nisn: rowNisn,
          },
          true
        );
        importedCount += 1;
      }

      await onRefresh();
      setFeedback({
        type: 'success',
        text: `${importedCount} peserta didik berhasil diimpor dari Excel ke database.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal membaca file Excel peserta didik.',
      });
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Action Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">Data Peserta Didik Kelas IX</h2>
          <p className="text-xs text-slate-500 mt-1">
            Kelola identitas peserta didik agar hasil koreksi pilihan ganda dan uraian tidak tertukar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Template Excel
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleExcelImport}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={importing}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold border border-emerald-600 text-emerald-700 hover:bg-emerald-50 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4" />
            {importing ? 'Mengimpor...' : 'Impor Excel'}
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setName('');
              setAbsentNumber(String(students.length + 1));
              setNis('');
              setNisn('');
              setShowForm(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#0F294A] hover:bg-[#173B69] text-white rounded-lg transition-colors whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4" />
            Tambah Siswa
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`border rounded-xl px-4 py-3 text-xs font-medium flex items-center justify-between gap-3 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} className="p-1 hover:opacity-70">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Inline Add / Edit Student Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-slate-900">
              {editingId ? 'Edit Identitas Peserta Didik' : 'Tambah Peserta Didik Baru'}
            </h3>
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-slate-500 hover:text-slate-900"
            >
              Tutup
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Lengkap <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Andi Pratama"
                required
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F294A]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kelas <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                placeholder="IX-A"
                required
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F294A]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                No. Absen <span className="text-red-600">*</span>
              </label>
              <input
                type="number"
                min={1}
                max={999}
                value={absentNumber}
                onChange={(e) => setAbsentNumber(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F294A]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">NIS / NISN</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={nis}
                  onChange={(e) => setNis(e.target.value)}
                  placeholder="NIS"
                  className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-[#0F294A]"
                />
                <input
                  type="text"
                  value={nisn}
                  onChange={(e) => setNisn(e.target.value)}
                  placeholder="NISN"
                  className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-[#0F294A]"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2 text-xs font-semibold border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-lg"
            >
              <Plus className="w-4 h-4" />
              {saving ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Simpan Peserta Didik'}
            </button>
          </div>
        </form>
      )}

      {/* Filter & Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, NIS, NISN, atau nomor absen..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F294A]"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-600 whitespace-nowrap">Filter Kelas:</label>
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0F294A]"
            >
              <option value="ALL">Semua Kelas ({students.length})</option>
              {uniqueClasses.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4 w-14">No</th>
                <th className="py-3 px-4 w-24">No. Absen</th>
                <th className="py-3 px-4">Nama Peserta Didik</th>
                <th className="py-3 px-4 w-28">Kelas</th>
                <th className="py-3 px-4 w-32">NIS</th>
                <th className="py-3 px-4 w-36">NISN</th>
                <th className="py-3 px-4 w-40 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500 text-sm">
                    Belum ada data peserta didik yang sesuai. Tambahkan siswa atau impor dari file Excel.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((st, idx) => (
                  <tr key={st.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 text-xs text-slate-500 font-mono tabular-nums">{idx + 1}</td>
                    <td className="py-3 px-4 font-mono font-semibold text-slate-900 tabular-nums">
                      {st.absentNumber}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900">{st.name}</td>
                    <td className="py-3 px-4 text-slate-700">{st.className}</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums">
                      {st.nis || '-'}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums">
                      {st.nisn || '-'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {confirmDeleteId === st.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDelete(st.id)}
                            disabled={saving}
                            className="px-2.5 py-1 text-xs font-semibold bg-red-600 text-white rounded hover:bg-red-700"
                          >
                            Hapus
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-1 text-xs font-semibold border border-slate-300 text-slate-700 rounded hover:bg-slate-50"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(st)}
                            className="p-1.5 text-slate-600 hover:text-[#0F294A] hover:bg-slate-100 rounded-md transition-colors"
                            title="Edit Peserta Didik"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(st.id)}
                            className="p-1.5 text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                            title="Hapus Peserta Didik"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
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
