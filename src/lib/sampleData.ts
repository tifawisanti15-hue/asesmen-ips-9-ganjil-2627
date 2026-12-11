import type { Assessment, EssayResult, MCOption, Student, Submission } from '../types';
import { calculateMcScore, calculateTotals } from './grading';

export const SAMPLE_STUDENTS_DATA: Array<Omit<Student, 'id' | 'teacherUid' | 'createdAt' | 'updatedAt'>> = [
  { name: 'Andi Pratama', className: 'IX-A', absentNumber: 1, nis: '20260901', nisn: '0091234501' },
  { name: 'Siti Aisyah Rahmawati', className: 'IX-A', absentNumber: 2, nis: '20260902', nisn: '0091234502' },
  { name: 'Budi Santoso', className: 'IX-A', absentNumber: 3, nis: '20260903', nisn: '0091234503' },
  { name: 'Nabila Putri Kusuma', className: 'IX-A', absentNumber: 4, nis: '20260904', nisn: '0091234504' },
  { name: 'Rizky Maulana', className: 'IX-B', absentNumber: 1, nis: '20260905', nisn: '0091234505' },
  { name: 'Dewi Anggraini', className: 'IX-B', absentNumber: 2, nis: '20260906', nisn: '0091234506' },
];

function buildMcArrayWithExactCorrectCount(assessment: Assessment, targetCorrect: number): MCOption[] {
  const options: MCOption[] = ['A', 'B', 'C', 'D'];
  return assessment.mcQuestions.slice(0, 40).map((q, idx) => {
    const key = (q.correctAnswer || 'A') as MCOption;
    if (idx < targetCorrect) return key;
    return options.find((o) => o !== key) || 'A';
  });
}

function buildSampleEssayResults(
  assessment: Assessment,
  scoresPerQuestion: [number, number, number, number, number],
  needsVerifyQuestion?: number
): EssayResult[] {
  const sampleTexts: Record<number, string> = {
    41: 'Literasi finansial penting bagi remaja karena: (1) membantu mengatur uang saku agar tidak habis sebelum akhir bulan, (2) melatih kebiasaan menabung untuk masa depan, dan (3) membantu membedakan antara kebutuhan pokok dengan keinginan sesaat sehingga terhindar dari gaya hidup boros.',
    42: '(1) Perubahan yang direncanakan (planned change), karena program pilah sampah digerakkan secara sengaja oleh pemerintah daerah dan sekolah sebagai agen perubahan. (2) Perubahan yang tidak direncanakan (unplanned change), karena terjadi akibat letusan gunung berapi di luar kehendak warga. (3) Perubahan regress (kemunduran), karena menurunnya kepedulian kebersihan sungai merugikan lingkungan dan masyarakat.',
    43: '(a) Melanggar prinsip Respect karena Raisa menghina bentuk tubuh temannya dan tidak bersikap sopan di media sosial. (b) Melanggar prinsip Protect karena Tono membahayakan keamanan dirinya dengan membagikan alamat lengkap dan kata sandi kepada orang asing. (c) Melanggar prinsip Educate karena Bima meneruskan informasi tanpa memeriksa kebenarannya terlebih dahulu.',
    44: 'a. Globalisasi memudahkan masuknya produk dan gerai luar negeri, sementara modernisasi mendorong remaja memilih gaya hidup modern sehingga memicu konsumerisme demi gengsi. b. Nilai kesederhanaan bergeser menjadi orientasi merek/penampilan dan gotong royong bergeser menjadi sikap individualistis. c. Bersikap selektif dan membeli barang sesuai fungsi serta tetap aktif menjaga gotong royong.',
    45: 'a. Dampak positif: jangkauan pasar meluas hingga luar kota dan pencatatan keuangan lebih rapi melalui dompet elektronik dan mobile banking. b. Risiko: penipuan bukti transfer palsu karena penjual dan pembeli tidak bertemu langsung serta kurangnya ketelitian verifikasi transaksi. c. Ibu Maya perlu mengecek mutasi rekening resmi sebelum mengirim barang (Educate) dan menjaga kerahasiaan PIN/data pribadi (Protect).',
  };

  return assessment.essayQuestions.map((q, idx) => {
    const target = scoresPerQuestion[idx] ?? 0;
    let remaining = target;
    const components = q.rubricComponents.map((comp) => {
      const assigned = Math.min(comp.maxScore, Math.max(0, remaining));
      remaining -= assigned;
      return {
        id: comp.id,
        label: comp.label,
        maxScore: comp.maxScore,
        score: assigned,
        reason:
          assigned >= comp.maxScore
            ? 'Memenuhi seluruh indikator komponen pada rubrik secara tepat dan logis.'
            : assigned > 0
            ? 'Memenuhi sebagian indikator rubrik, penjelasan masih dapat diperdalam.'
            : 'Komponen belum terjawab atau penjelasan belum sesuai tuntutan soal.',
      };
    });

    const isVerify = needsVerifyQuestion === q.number;
    const text = isVerify
      ? 'a. Dapat memperluas pasar ke luar kota. b. Penipuan oleh pembeli [tidak terbaca] karena tidak cek aplikasi.'
      : sampleTexts[q.number] || '';

    return {
      questionNumber: q.number,
      ocrText: text,
      status: isVerify ? 'perlu_verifikasi' : 'otomatis',
      components,
      totalScore: Math.min(q.maxScore, target),
      maxScore: q.maxScore,
      feedback: isVerify
        ? 'Sebagian tulisan tangan pada bagian (b) kurang terbaca. Mohon verifikasi guru sebelum menetapkan skor akhir.'
        : 'Jawaban relevan dan selaras dengan pedoman penskoran resmi.',
      aiFeedback: isVerify
        ? 'Sebagian tulisan tangan pada bagian (b) kurang terbaca.'
        : 'Jawaban relevan dan selaras dengan pedoman penskoran resmi.',
    };
  });
}

export function buildSampleSubmissions(
  teacherUid: string,
  assessment: Assessment,
  students: Student[]
): Array<Omit<Submission, 'createdAt' | 'updatedAt'>> {
  // Include exact benchmark case: Andi Pratama -> PG 32, Essay 24 (4+5+5+5+5=24), Total 56, Nilai 80,00
  const configs: Array<{
    pgTarget: number;
    essayTargets: [number, number, number, number, number];
    needsVerifyQ?: number;
    notes: string;
  }> = [
    {
      pgTarget: 32,
      essayTargets: [4, 5, 5, 5, 5], // sum = 24 -> 32 + 24 = 56 -> (56/70)*100 = 80.00
      notes: 'Pemahaman materi sangat baik; perkuat analisis keterkaitan contoh kasus nomor 42–45.',
    },
    {
      pgTarget: 36,
      essayTargets: [4, 6, 6, 6, 6], // sum = 28 -> 64/70 = 91.43
      notes: 'Sangat baik, mampu mengaitkan prinsip REP dan literasi keuangan dengan tepat.',
    },
    {
      pgTarget: 26,
      essayTargets: [3, 4, 4, 4, 4], // sum = 19 -> 45/70 = 64.29 (below KKTP 75)
      notes: 'Perlu penguatan pada materi modernisasi, bentuk perubahan sosial, dan literasi keuangan digital.',
    },
    {
      pgTarget: 34,
      essayTargets: [4, 5, 6, 5, 5], // sum = 25 -> 59/70 = 84.29
      needsVerifyQ: 45,
      notes: 'Sebagian tulisan nomor 45 perlu diverifikasi guru.',
    },
    {
      pgTarget: 29,
      essayTargets: [3, 5, 4, 5, 5], // sum = 22 -> 51/70 = 72.86
      notes: 'Sedikit di bawah KKTP, lakukan remedial terarah pada soal analisis kasus ekonomi digital.',
    },
  ];

  return students.slice(0, 5).map((student, idx) => {
    const cfg = configs[idx];
    const mcAnswers = buildMcArrayWithExactCorrectCount(assessment, cfg.pgTarget);
    const { correctCount, score: mcScore } = calculateMcScore(mcAnswers, assessment.mcQuestions);
    const essayResults = buildSampleEssayResults(assessment, cfg.essayTargets, cfg.needsVerifyQ);
    const essayScore = essayResults.reduce((s, r) => s + r.totalScore, 0);
    const { totalScore, finalGrade } = calculateTotals(mcScore, essayScore);
    return {
      id: `sub_${assessment.id}_${student.id}`,
      teacherUid,
      assessmentId: assessment.id,
      studentId: student.id,
      studentName: student.name,
      className: student.className,
      absentNumber: student.absentNumber,
      nis: student.nis || '',
      mcAnswers,
      mcCorrectCount: correctCount,
      mcScore,
      essayResults,
      essayScore,
      totalScore,
      finalGrade,
      teacherNotes: cfg.notes,
      gradingStatus: cfg.needsVerifyQ ? 'perlu_verifikasi' : 'selesai',
    };
  });
}
