import express from 'express';
import path from 'path';
import fs from 'fs';
import os from 'os';
import crypto from 'crypto';
import multer from 'multer';
import mammoth from 'mammoth';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import { getApps, getApp, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

function resolveProjectId(): string {
  if (process.env.FIREBASE_PROJECT_ID) {
    return process.env.FIREBASE_PROJECT_ID;
  }
  const candidates = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', 'firebase-applet-config.json'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      const parsed = JSON.parse(fs.readFileSync(candidate, 'utf-8'));
      if (parsed.projectId) return parsed.projectId;
    }
  }
  return '';
}

function resolveStorageRoot(): string {
  const baseDir = process.env.VERCEL
    ? path.join(os.tmpdir(), 'cerdas-ips-uploads')
    : path.resolve(process.cwd(), 'storage', 'uploads');
  try {
    fs.mkdirSync(baseDir, { recursive: true });
    return baseDir;
  } catch {
    const tmpFallback = path.join(os.tmpdir(), 'cerdas-ips-uploads');
    fs.mkdirSync(tmpFallback, { recursive: true });
    return tmpFallback;
  }
}

function resolveOfficialAssetPath(filename: string): string | null {
  const candidates = [
    path.resolve(process.cwd(), 'public', 'assets', 'aistudio', filename),
    path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', 'public', 'assets', 'aistudio', filename),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return null;
}

const GEMINI_MODEL = 'gemini-4-hydrogen';

interface AuthedRequest extends express.Request {
  userUid?: string;
  userEmail?: string;
}

function sanitizeUid(uid: string): string {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(uid)) {
    throw new Error('UID tidak valid');
  }
  return uid;
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
    return {
      status: 500,
      message: 'Kunci API AI tidak valid atau belum dikonfigurasi pada environment variables.',
    };
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    return {
      status: 429,
      message: 'Batas penggunaan layanan AI tercapai sementara. Silakan coba beberapa saat lagi.',
    };
  }
  return {
    status: 500,
    message: `Gagal memproses dengan layanan AI: ${msg}`,
  };
}

export function createApiApp(): express.Express {
  const app = express();

  const projectId = resolveProjectId();
  const adminApp = getApps().length
    ? getApp()
    : initializeApp(projectId ? { projectId } : undefined);
  const adminAuth = getAuth(adminApp);

  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const STORAGE_ROOT = resolveStorageRoot();

  app.use(express.json({ limit: '15mb' }));

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: 15 * 1024 * 1024,
      files: 6,
    },
  });

  async function requireAuth(
    req: AuthedRequest,
    res: express.Response,
    next: express.NextFunction
  ) {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        res.status(401).json({ error: 'Sesi guru tidak ditemukan. Silakan login terlebih dahulu.' });
        return;
      }
      const token = authHeader.slice(7).trim();
      if (!token) {
        res.status(401).json({ error: 'Token autentikasi kosong.' });
        return;
      }
      const decoded = await adminAuth.verifyIdToken(token);
      if (!decoded.email_verified) {
        res.status(403).json({ error: 'Email akun belum terverifikasi.' });
        return;
      }
      req.userUid = decoded.uid;
      req.userEmail = decoded.email;
      next();
    } catch (err) {
      console.error('Auth verification error:', err);
      res.status(401).json({ error: 'Token autentikasi tidak valid atau telah kedaluwarsa.' });
    }
  }

  function saveImageToStorage(uid: string, file: Express.Multer.File, prefix: string): string {
    const safeUid = sanitizeUid(uid);
    const userDir = path.resolve(STORAGE_ROOT, safeUid);
    fs.mkdirSync(userDir, { recursive: true });

    const extMap: Record<string, string> = {
      'image/jpeg': '.jpg',
      'image/jpg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
    };
    const ext = extMap[file.mimetype] || '.jpg';
    const filename = `${prefix}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}${ext}`;
    const targetPath = path.resolve(userDir, filename);
    if (!targetPath.startsWith(userDir + path.sep)) {
      throw new Error('Path file tidak valid');
    }
    fs.writeFileSync(targetPath, file.buffer);
    return `${safeUid}/${filename}`;
  }

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'cerdas-ips', env: process.env.VERCEL ? 'vercel' : 'node' });
  });

  app.get('/api/uploads/:uid/:filename', requireAuth, (req: AuthedRequest, res) => {
    try {
      const uid = sanitizeUid(String(req.params.uid || ''));
      const filename = String(req.params.filename || '');
      if (req.userUid !== uid) {
        res.status(403).json({ error: 'Anda tidak memiliki akses ke berkas peserta didik ini.' });
        return;
      }
      if (!/^[a-zA-Z0-9_.-]{1,150}$/.test(filename)) {
        res.status(400).json({ error: 'Nama berkas tidak valid.' });
        return;
      }
      const userDir = path.resolve(STORAGE_ROOT, uid);
      const resolved = path.resolve(userDir, filename);
      if (!resolved.startsWith(userDir + path.sep) || !fs.existsSync(resolved)) {
        res.status(404).json({ error: 'Foto lembar jawaban tidak ditemukan.' });
        return;
      }
      res.sendFile(resolved);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Gagal memuat berkas.' });
    }
  });

  app.post(
    '/api/extract-documents',
    requireAuth,
    upload.fields([
      { name: 'examFile', maxCount: 1 },
      { name: 'rubricFile', maxCount: 1 },
    ]),
    async (req: AuthedRequest, res) => {
      try {
        const files = req.files as { [fieldname: string]: Express.Multer.File[] } | undefined;
        const examFile = files?.examFile?.[0];
        const rubricFile = files?.rubricFile?.[0];
        const useAttachedOfficial = req.body?.useAttachedOfficial === 'true';

        if (!examFile && !rubricFile && !useAttachedOfficial) {
          res.status(400).json({
            error: 'Harap unggah minimal satu dokumen (File Soal atau File Kisi-kisi/Kunci Jawaban).',
          });
          return;
        }

        if (!process.env.GEMINI_API_KEY) {
          res.status(500).json({
            error: 'GEMINI_API_KEY belum tersedia di environment server.',
          });
          return;
        }

        const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
        let sourceExamFileName = examFile?.originalname || '';
        let sourceRubricFileName = rubricFile?.originalname || '';

        const appendDocumentPart = async (
          fileBuffer: Buffer,
          mimeType: string,
          originalName: string,
          label: string
        ) => {
          const lower = originalName.toLowerCase();
          if (
            mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
            lower.endsWith('.docx')
          ) {
            const result = await mammoth.extractRawText({ buffer: fileBuffer });
            parts.push({
              text: `=== ${label} (DOCX: ${originalName}) ===\n${result.value}`,
            });
          } else if (mimeType === 'application/pdf' || lower.endsWith('.pdf')) {
            parts.push({ text: `=== ${label} (PDF: ${originalName}) ===` });
            parts.push({
              inlineData: {
                mimeType: 'application/pdf',
                data: fileBuffer.toString('base64'),
              },
            });
          } else if (mimeType.startsWith('image/')) {
            parts.push({ text: `=== ${label} (Gambar: ${originalName}) ===` });
            parts.push({
              inlineData: {
                mimeType,
                data: fileBuffer.toString('base64'),
              },
            });
          } else {
            parts.push({
              text: `=== ${label} (${originalName}) ===\n${fileBuffer.toString('utf-8')}`,
            });
          }
        };

        if (useAttachedOfficial) {
          const officialExamPath = resolveOfficialAssetPath('IPS_9_a94aaf96.pdf');
          const officialRubricPath = resolveOfficialAssetPath('Kisi-kisi_IPS_IX_5382856d.pdf');
          if (officialExamPath) {
            await appendDocumentPart(
              fs.readFileSync(officialExamPath),
              'application/pdf',
              'IPS_9_a94aaf96.pdf',
              'DOKUMEN SOAL RESMI'
            );
            sourceExamFileName = 'IPS_9_a94aaf96.pdf';
          }
          if (officialRubricPath) {
            await appendDocumentPart(
              fs.readFileSync(officialRubricPath),
              'application/pdf',
              'Kisi-kisi_IPS_IX_5382856d.pdf',
              'DOKUMEN KISI-KISI, KUNCI JAWABAN & PEDOMAN PENSKORAN'
            );
            sourceRubricFileName = 'Kisi-kisi_IPS_IX_5382856d.pdf';
          }
        } else {
          if (examFile) {
            await appendDocumentPart(examFile.buffer, examFile.mimetype, examFile.originalname, 'DOKUMEN SOAL');
          }
          if (rubricFile) {
            await appendDocumentPart(
              rubricFile.buffer,
              rubricFile.mimetype,
              rubricFile.originalname,
              'DOKUMEN KISI-KISI, KUNCI JAWABAN & PEDOMAN PENSKORAN'
            );
          }
        }

        parts.push({
          text: `Ekstrak seluruh informasi asesmen secara akurat sesuai dokumen di atas.
ATURAN KETAT:
1. JANGAN PERNAH mengarang atau menebak kunci jawaban apabila tidak tertulis di dokumen sumber. Jika kunci jawaban sebuah nomor tidak ditemukan atau tidak terbaca, isi correctAnswer dengan "" (string kosong) dan tuliskan peringatan jelas di array warnings!
2. Ekstrak soal Pilihan Ganda nomor 1 sampai 40 lengkap dengan teks soal, opsi a/b/c/d, materi, indikator, level kognitif, dan kunci jawaban resmi (huruf kapital A, B, C, atau D).
3. Ekstrak soal Uraian nomor 41 sampai 45 lengkap dengan teks soal, kunci jawaban resmi, serta komponen rubrik penskoran (rubricComponents) yang total maxScore-nya sesuai dokumen (total uraian = 30 poin: No 41=4, No 42=6, No 43=6, No 44=7, No 45=7).
4. Jika ada ketidakcocokan antara file soal dan file kisi-kisi, atau bagian yang terpotong/buram/tidak lengkap, catat semuanya di array warnings dalam Bahasa Indonesia.`,
        });

        const response = await ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: { parts },
          config: {
            systemInstruction:
              'Anda adalah asisten ekstraksi dokumen asesmen pendidikan SMP Indonesia yang sangat teliti. Patuhi sumber dokumen secara mutlak tanpa mengarang kunci jawaban.',
            thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                subject: { type: Type.STRING },
                gradeLevel: { type: Type.STRING },
                academicYear: { type: Type.STRING },
                teacherName: { type: Type.STRING },
                schoolName: { type: Type.STRING },
                durationMinutes: { type: Type.INTEGER },
                warnings: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                mcQuestions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      number: { type: Type.INTEGER },
                      questionText: { type: Type.STRING },
                      options: {
                        type: Type.OBJECT,
                        properties: {
                          a: { type: Type.STRING },
                          b: { type: Type.STRING },
                          c: { type: Type.STRING },
                          d: { type: Type.STRING },
                        },
                      },
                      correctAnswer: { type: Type.STRING },
                      topic: { type: Type.STRING },
                      indicator: { type: Type.STRING },
                      cognitiveLevel: { type: Type.STRING },
                    },
                  },
                },
                essayQuestions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      number: { type: Type.INTEGER },
                      questionText: { type: Type.STRING },
                      topic: { type: Type.STRING },
                      indicator: { type: Type.STRING },
                      cognitiveLevel: { type: Type.STRING },
                      maxScore: { type: Type.INTEGER },
                      answerKey: { type: Type.STRING },
                      rubricComponents: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          properties: {
                            id: { type: Type.STRING },
                            label: { type: Type.STRING },
                            maxScore: { type: Type.INTEGER },
                            description: { type: Type.STRING },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        });

        const parsed = JSON.parse((response.text ?? '{}').trim());
        const warnings: string[] = Array.isArray(parsed.warnings) ? parsed.warnings : [];

        const mcList = Array.isArray(parsed.mcQuestions) ? parsed.mcQuestions : [];
        const missingKeys = mcList
          .filter((q: { correctAnswer?: string }) => !['A', 'B', 'C', 'D'].includes((q.correctAnswer || '').toUpperCase()))
          .map((q: { number: number }) => q.number);
        if (mcList.length < 40) {
          warnings.push(`Jumlah soal pilihan ganda yang terbaca baru ${mcList.length} dari 40 soal.`);
        }
        if (missingKeys.length > 0) {
          warnings.push(`Kunci jawaban belum lengkap atau tidak terbaca untuk nomor: ${missingKeys.join(', ')}.`);
        }

        const essayList = Array.isArray(parsed.essayQuestions) ? parsed.essayQuestions : [];
        if (essayList.length < 5) {
          warnings.push(`Jumlah soal uraian yang terbaca baru ${essayList.length} dari 5 soal (nomor 41–45).`);
        }

        res.json({
          ...parsed,
          sourceExamFileName,
          sourceRubricFileName,
          warnings: Array.from(new Set(warnings)),
        });
      } catch (err) {
        console.error('Document extraction error:', err);
        const formatted = formatGeminiError(err);
        res.status(formatted.status).json({ error: formatted.message });
      }
    }
  );

  app.post('/api/ocr/mc', requireAuth, upload.single('image'), async (req: AuthedRequest, res) => {
    try {
      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'Foto lembar jawaban pilihan ganda wajib diunggah.' });
        return;
      }
      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({ error: 'GEMINI_API_KEY belum tersedia di server.' });
        return;
      }

      const imagePath = saveImageToStorage(req.userUid!, file, 'pg');
      const ljkConfigRaw = req.body?.ljkConfig ? String(req.body.ljkConfig) : '{}';

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: file.mimetype || 'image/jpeg',
                data: file.buffer.toString('base64'),
              },
            },
            {
              text: `Baca jawaban Pilihan Ganda nomor 1 sampai 40 pada foto lembar jawaban siswa ini.
Pengaturan format lembar jawaban dari guru: ${ljkConfigRaw}

ATURAN KETAT:
1. Kembalikan tepat 40 item untuk nomor 1 sampai 40.
2. Untuk setiap nomor, isi "answer" dengan "A", "B", "C", atau "D" jika pilihan siswa jelas terlihat (tanda silang, bulatan dihitamkan, dilingkari, atau huruf tertulis tangan).
3. Jika jawaban kosong, dihapus/dicoret ganda tanpa pilihan jelas, atau tidak terbaca, isi "answer" dengan "" dan masukkan nomor tersebut ke array "uncertainNumbers".
4. Jangan menebak jawaban yang ragu-ragu. Catat ringkasan kondisi lembar jawaban pada "notes".`,
            },
          ],
        },
        config: {
          systemInstruction:
            'Anda adalah sistem OCR & AI Vision spesialis pembacaan lembar jawaban ujian sekolah Indonesia (LJK dan lembar jawaban tulis tangan). Jangan menebak jawaban yang meragukan.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              answers: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    number: { type: Type.INTEGER },
                    answer: { type: Type.STRING },
                    confidence: { type: Type.STRING },
                  },
                },
              },
              uncertainNumbers: {
                type: Type.ARRAY,
                items: { type: Type.INTEGER },
              },
              notes: { type: Type.STRING },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      const normalizedAnswers: string[] = Array(40).fill('');
      if (Array.isArray(parsed.answers)) {
        for (const item of parsed.answers) {
          const idx = Number(item.number) - 1;
          if (idx >= 0 && idx < 40) {
            const val = String(item.answer || '').trim().toUpperCase();
            normalizedAnswers[idx] = ['A', 'B', 'C', 'D'].includes(val) ? val : '';
          }
        }
      }

      res.json({
        imagePath,
        answers: normalizedAnswers,
        uncertainNumbers: Array.isArray(parsed.uncertainNumbers) ? parsed.uncertainNumbers : [],
        notes: parsed.notes || 'Pembacaan lembar jawaban PG selesai. Mohon periksa kembali sebelum disimpan.',
      });
    } catch (err) {
      console.error('OCR PG error:', err);
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/ocr/essay', requireAuth, upload.array('images', 5), async (req: AuthedRequest, res) => {
    try {
      const files = (req.files as Express.Multer.File[]) || [];
      if (files.length === 0) {
        res.status(400).json({ error: 'Minimal satu foto lembar jawaban uraian harus diunggah.' });
        return;
      }
      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({ error: 'GEMINI_API_KEY belum tersedia di server.' });
        return;
      }

      const imagePaths = files.map((file, i) => saveImageToStorage(req.userUid!, file, `uraian_${i + 1}`));

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = files.map((file) => ({
        inlineData: {
          mimeType: file.mimetype || 'image/jpeg',
          data: file.buffer.toString('base64'),
        },
      }));

      parts.push({
        text: `Transkripsikan tulisan tangan jawaban uraian siswa dari foto lembar jawaban di atas, lalu kelompokkan ke dalam nomor 41, 42, 43, 44, dan 45.
ATURAN KETAT:
1. Transkripsikan apa adanya sesuai tulisan siswa dalam Bahasa Indonesia (termasuk sub-poin a, b, c atau 1, 2, 3 jika ada).
2. JANGAN mengarang atau memperbaiki substansi kalimat yang tidak ditulis siswa.
3. Jika ada kata/kalimat yang buram atau tidak dapat dibaca, tulis "[tidak terbaca]" pada bagian tersebut dan set "needsReview": true.
4. Jika suatu nomor tidak dijawab di lembar jawaban, isi "ocrText" dengan "" dan jelaskan pada "legibilityNotes".`,
      });

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: { parts },
        config: {
          systemInstruction:
            'Anda adalah ahli OCR tulisan tangan Bahasa Indonesia untuk lembar jawaban ujian siswa SMP. Utamakan akurasi transkripsi dan kejujuran bila tulisan tidak terbaca.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    questionNumber: { type: Type.INTEGER },
                    ocrText: { type: Type.STRING },
                    needsReview: { type: Type.BOOLEAN },
                    legibilityNotes: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      const items = [41, 42, 43, 44, 45].map((num) => {
        const found = Array.isArray(parsed.items)
          ? parsed.items.find((it: { questionNumber: number }) => Number(it.questionNumber) === num)
          : null;
        return {
          questionNumber: num,
          ocrText: found?.ocrText ? String(found.ocrText) : '',
          needsReview: Boolean(found?.needsReview ?? !found?.ocrText),
          legibilityNotes: found?.legibilityNotes ? String(found.legibilityNotes) : '',
        };
      });

      res.json({
        imagePaths,
        items,
      });
    } catch (err) {
      console.error('OCR Essay error:', err);
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/grade/essay', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const { essayAnswers, essayQuestions } = req.body as {
        essayAnswers: Array<{ questionNumber: number; ocrText: string }>;
        essayQuestions: Array<{
          number: number;
          questionText: string;
          maxScore: number;
          answerKey: string;
          rubricComponents: Array<{ id: string; label: string; maxScore: number; description: string }>;
        }>;
      };

      if (!Array.isArray(essayAnswers) || !Array.isArray(essayQuestions) || essayQuestions.length === 0) {
        res.status(400).json({ error: 'Data jawaban uraian dan pedoman rubrik tidak lengkap.' });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({ error: 'GEMINI_API_KEY belum tersedia di server.' });
        return;
      }

      const promptPayload = essayQuestions.map((q) => {
        const ans = essayAnswers.find((a) => Number(a.questionNumber) === Number(q.number));
        return {
          questionNumber: q.number,
          questionText: q.questionText,
          maxScore: q.maxScore,
          officialAnswerKey: q.answerKey,
          rubricComponents: q.rubricComponents,
          studentAnswerText: ans?.ocrText || '',
        };
      });

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: `Koreksi jawaban uraian siswa SMP kelas IX berikut berdasarkan KUNCI JAWABAN RESMI dan KOMPONEN RUBRIK PENSKORAN guru.

DATA SOAL, RUBRIK, DAN JAWABAN SISWA:
${JSON.stringify(promptPayload, null, 2)}

KETENTUAN PENILAIAN WAJIB:
1. Gunakan kunci jawaban dan rubrik guru sebagai satu-satunya pedoman penilaian.
2. Terima variasi susunan kalimat atau sinonim siswa selama maknanya tepat, relevan, dan menjawab indikator pada rubrik.
3. JANGAN memberikan nilai penuh hanya karena terdapat kata kunci. Periksa hubungan logis antara jawaban, penjelasan/alasan, dan tuntutan pertanyaan.
4. Berikan skor TERPISAH untuk setiap komponen pada "rubricComponents". Skor tiap komponen HARUS >= 0 dan <= maxScore komponen tersebut. Jika hanya memenuhi sebagian indikator, berikan skor parsial (misal 0.5 jika relevan sebagian) atau 0 jika tidak terpenuhi.
5. Dilarang melebihi skor maksimal soal maupun komponen.
6. Jika jawaban kosong, mengandung "[tidak terbaca]", di luar topik, atau ambigu sehingga tidak dapat dipastikan kebenarannya, set "status": "perlu_verifikasi" (jangan menebak maksud siswa). Jika cukup jelas dan dapat dinilai sesuai rubrik, set "status": "otomatis".
7. Tuliskan alasan pemberian skor yang spesifik per komponen serta umpan balik singkat yang konstruktif dalam Bahasa Indonesia.`,
        config: {
          systemInstruction:
            'Anda adalah guru dan penilai profesional mata pelajaran IPS SMP yang mengoreksi jawaban uraian secara objektif, adil, dan patuh pada rubrik penskoran.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              results: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    questionNumber: { type: Type.INTEGER },
                    status: { type: Type.STRING },
                    components: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          id: { type: Type.STRING },
                          label: { type: Type.STRING },
                          maxScore: { type: Type.NUMBER },
                          score: { type: Type.NUMBER },
                          reason: { type: Type.STRING },
                        },
                      },
                    },
                    feedback: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      const aiResults = Array.isArray(parsed.results) ? parsed.results : [];

      const sanitizedResults = essayQuestions.map((q) => {
        const ansText = (essayAnswers.find((a) => Number(a.questionNumber) === Number(q.number))?.ocrText || '').trim();
        const aiItem = aiResults.find((r: { questionNumber: number }) => Number(r.questionNumber) === Number(q.number));
        const hasUnreadable = ansText.toLowerCase().includes('[tidak terbaca]') || ansText.length === 0;

        const components = q.rubricComponents.map((comp) => {
          const aiComp = Array.isArray(aiItem?.components)
            ? aiItem.components.find((c: { id: string; label: string }) => c.id === comp.id || c.label === comp.label)
            : null;
          const rawScore = Number(aiComp?.score ?? 0);
          const clampedScore = Number.isFinite(rawScore)
            ? Math.max(0, Math.min(comp.maxScore, Math.round(rawScore * 2) / 2))
            : 0;
          return {
            id: comp.id,
            label: comp.label,
            maxScore: comp.maxScore,
            score: ansText.length === 0 ? 0 : clampedScore,
            reason:
              ansText.length === 0
                ? 'Siswa tidak menuliskan jawaban untuk nomor ini.'
                : String(aiComp?.reason || 'Dinilai berdasarkan kesesuaian indikator rubrik.'),
          };
        });

        const rawTotal = components.reduce((acc, c) => acc + c.score, 0);
        const totalScore = Math.min(q.maxScore, rawTotal);
        const status: 'otomatis' | 'perlu_verifikasi' =
          hasUnreadable || aiItem?.status === 'perlu_verifikasi' ? 'perlu_verifikasi' : 'otomatis';
        const feedback =
          ansText.length === 0
            ? 'Jawaban kosong. Perlu konfirmasi guru apakah siswa tidak menjawab atau halaman belum terfoto.'
            : String(aiItem?.feedback || 'Koreksi selesai berdasarkan rubrik resmi.');

        return {
          questionNumber: q.number,
          ocrText: ansText,
          status,
          components,
          totalScore,
          maxScore: q.maxScore,
          feedback,
          aiFeedback: feedback,
        };
      });

      res.json({ results: sanitizedResults });
    } catch (err) {
      console.error('Essay grading error:', err);
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.use(
    (
      err: Error & { status?: number; code?: string },
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      console.error('API Error:', err);
      if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(413).json({
          error: 'Ukuran berkas terlalu besar. Gunakan foto yang lebih kecil atau kompres ulang.',
        });
        return;
      }
      res.status(err.status || 500).json({
        error: err.message || 'Terjadi kesalahan pada server API.',
      });
    }
  );

  return app;
}
