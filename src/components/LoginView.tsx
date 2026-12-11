import React, { useState } from 'react';
import { GoogleAuthProvider, signInWithPopup, signInWithRedirect } from 'firebase/auth';
import {
  BookOpenCheck,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileSpreadsheet,
  ScanLine,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { auth } from '../lib/firebase';
import firebaseConfig from '../../firebase-applet-config.json';

export const LoginView: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [unauthorizedHost, setUnauthorizedHost] = useState('');
  const [copiedHost, setCopiedHost] = useState(false);
  const [showRedirectFallback, setShowRedirectFallback] = useState(false);

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError('');
    setUnauthorizedHost('');
    setShowRedirectFallback(false);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal masuk dengan akun Google.';
      if (msg.includes('popup-blocked') || msg.includes('operation-not-supported-in-this-environment')) {
        setError('Browser HP memblokir jendela pop-up. Gunakan tombol Login Mode HP (Redirect) di bawah.');
        setShowRedirectFallback(true);
      } else if (msg.includes('unauthorized-domain')) {
        const host = window.location.hostname;
        setUnauthorizedHost(host);
        setError(
          `Domain (${host}) belum terdaftar di Firebase Authentication > Settings > Authorized domains.`
        );
      } else if (msg.includes('popup-closed-by-user')) {
        setError('Jendela login ditutup sebelum selesai. Silakan coba lagi.');
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCopyHost = async () => {
    if (!unauthorizedHost) return;
    try {
      await navigator.clipboard.writeText(unauthorizedHost);
      setCopiedHost(true);
      setTimeout(() => setCopiedHost(false), 2000);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  const handleRedirectLogin = async () => {
    setLoading(true);
    setError('');
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithRedirect(auth, provider);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengalihkan ke halaman login Google.');
      setLoading(false);
    }
  };

  const firebaseAuthSettingsUrl = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/settings`;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-6 sm:py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 bg-white border border-slate-200 rounded-xl overflow-hidden">
        {/* Left Brand Panel */}
        <div className="lg:col-span-7 bg-[#0F294A] text-white p-6 sm:p-10 lg:p-12 flex flex-col justify-between">
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-400 shrink-0">
                <BookOpenCheck className="w-6 h-6" />
              </div>
              <div>
                <span className="font-display text-xl font-bold tracking-tight block">CERDAS IPS</span>
                <span className="text-xs text-slate-300">Cek, Evaluasi, dan Rekapitulasi Asesmen IPS</span>
              </div>
            </div>

            <div className="space-y-3 pt-1">
              <h1 className="font-display text-2xl sm:text-3xl font-bold leading-tight text-balance">
                Sistem Koreksi Otomatis Asesmen Sumatif IPS Kelas IX
              </h1>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
                Dirancang khusus untuk membantu guru IPS SMP memeriksa 40 soal Pilihan Ganda dan 5 soal Uraian berbasis rubrik resmi secara akurat, transparan, dan tersimpan permanen.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
              <div className="border border-white/15 rounded-lg p-3.5 bg-white/5">
                <div className="flex items-center gap-2 text-emerald-400 text-sm font-semibold mb-1">
                  <ScanLine className="w-4 h-4 shrink-0" />
                  <span>OCR & AI Vision</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Membaca lembar jawaban PG dan tulisan tangan uraian siswa langsung dari kamera HP atau laptop.
                </p>
              </div>
              <div className="border border-white/15 rounded-lg p-3.5 bg-white/5">
                <div className="flex items-center gap-2 text-emerald-400 text-sm font-semibold mb-1">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Koreksi Berbasis Rubrik</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Penilaian per komponen indikator sesuai pedoman penskoran guru dengan kendali verifikasi penuh.
                </p>
              </div>
              <div className="border border-white/15 rounded-lg p-3.5 bg-white/5">
                <div className="flex items-center gap-2 text-emerald-400 text-sm font-semibold mb-1">
                  <FileSpreadsheet className="w-4 h-4 shrink-0" />
                  <span>Rekap Excel & Cetak PDF</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Rekapitulasi nilai kelas otomatis skala 0–100 (2 desimal), analisis KKTP, dan laporan per siswa.
                </p>
              </div>
              <div className="border border-white/15 rounded-lg p-3.5 bg-white/5">
                <div className="flex items-center gap-2 text-emerald-400 text-sm font-semibold mb-1">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Penyimpanan Permanen</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Seluruh data peserta didik, foto lembar jawaban, dan nilai tersimpan aman di database guru.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-6 mt-6 border-t border-white/15 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300">
            <span>Ilmu Pengetahuan Sosial (IPS)</span>
            <span aria-hidden="true">·</span>
            <span>Kelas IX SMP</span>
            <span aria-hidden="true">·</span>
            <span>Tahun Pelajaran 2026/2027</span>
            <span aria-hidden="true">·</span>
            <span>Alokasi 120 Menit</span>
          </div>
        </div>

        {/* Right Sign-in Panel */}
        <div className="lg:col-span-5 p-6 sm:p-10 lg:p-12 flex flex-col justify-center bg-white">
          <div className="space-y-5">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-emerald-700 tracking-wide">Portal Guru Pengampu</p>
              <h2 className="font-display text-2xl font-bold text-slate-900">Masuk ke Workspace Guru</h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Gunakan akun Google resmi guru untuk mengakses daftar peserta didik, mengunggah dokumen asesmen, dan menyimpan hasil koreksi.
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-1.5 text-xs text-slate-600">
              <div className="font-semibold text-slate-900">Identitas Asesmen Bawaan</div>
              <div>Guru: Tifa Wisanti, S.Pd., M.Pd.</div>
              <div>Mata Pelajaran: IPS · Kelas IX · 40 PG + 5 Uraian (Maks 70)</div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-3.5 text-xs leading-relaxed space-y-2.5">
                <div className="font-medium">{error}</div>
                {unauthorizedHost && (
                  <div className="pt-2 border-t border-red-200 space-y-2 text-red-900">
                    <div className="font-semibold">Cara Mengaktifkan Domain Vercel Ini:</div>
                    <ol className="list-decimal list-inside space-y-1">
                      <li>Salin nama domain di bawah ini (atau gunakan domain utama Production Vercel agar tidak berubah-ubah).</li>
                      <li>
                        Buka Firebase Console &gt; <strong>Authentication</strong> &gt; <strong>Settings</strong> &gt;{' '}
                        <strong>Authorized domains</strong> &gt; <strong>Add domain</strong>.
                      </li>
                      <li>Tempel domain tersebut, simpan, lalu muat ulang halaman ini.</li>
                    </ol>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={handleCopyHost}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-white border border-red-300 text-red-800 hover:bg-red-100 rounded-md font-semibold whitespace-nowrap"
                      >
                        {copiedHost ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedHost ? 'Domain Disalin' : 'Salin Domain'}
                      </button>
                      <a
                        href={firebaseAuthSettingsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-red-700 hover:bg-red-800 text-white rounded-md font-semibold whitespace-nowrap"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Buka Firebase Console
                      </a>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={loading}
                className="w-full min-h-[44px] flex items-center justify-center gap-2.5 px-4 py-3 bg-[#0F294A] hover:bg-[#173B69] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
              >
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#ffffff"
                    d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
                  />
                </svg>
                <span>{loading ? 'Menghubungkan Akun...' : 'Masuk dengan Akun Google Guru'}</span>
              </button>

              {showRedirectFallback && (
                <button
                  type="button"
                  onClick={handleRedirectLogin}
                  disabled={loading}
                  className="w-full min-h-[44px] flex items-center justify-center gap-2 px-4 py-2.5 border border-[#0F294A] text-[#0F294A] hover:bg-slate-50 text-xs font-semibold rounded-lg transition-colors"
                >
                  <Smartphone className="w-4 h-4 shrink-0" />
                  <span>Login Mode HP (Alihkan Halaman)</span>
                </button>
              )}
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              Setiap data siswa dan hasil koreksi terisolasi per akun guru terverifikasi dan responsif dibuka di HP maupun laptop.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
