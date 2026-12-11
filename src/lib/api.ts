import { auth } from './firebase';
import {
  cacheUploadedImage,
  compressImageForUpload,
  getCachedUploadedImage,
} from './imageUtils';
import type { EssayQuestion, LjkConfig } from '../types';

async function getAuthHeaders(): Promise<HeadersInit> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Silakan login terlebih dahulu.');
  }
  const token = await user.getIdToken();
  return {
    Authorization: `Bearer ${token}`,
  };
}

export async function extractDocumentsApi(params: {
  examFile?: File | null;
  rubricFile?: File | null;
  useAttachedOfficial?: boolean;
}) {
  const headers = await getAuthHeaders();
  const formData = new FormData();
  if (params.examFile) {
    const prepared = params.examFile.type.startsWith('image/')
      ? await compressImageForUpload(params.examFile)
      : params.examFile;
    formData.append('examFile', prepared);
  }
  if (params.rubricFile) {
    const prepared = params.rubricFile.type.startsWith('image/')
      ? await compressImageForUpload(params.rubricFile)
      : params.rubricFile;
    formData.append('rubricFile', prepared);
  }
  if (params.useAttachedOfficial) formData.append('useAttachedOfficial', 'true');

  const res = await fetch('/api/extract-documents', {
    method: 'POST',
    headers,
    body: formData,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Gagal mengekstrak dokumen asesmen.');
  }
  return data;
}

export async function ocrMcSheetApi(imageFile: File, ljkConfig: LjkConfig) {
  const headers = await getAuthHeaders();
  const compressed = await compressImageForUpload(imageFile);
  const formData = new FormData();
  formData.append('image', compressed);
  formData.append('ljkConfig', JSON.stringify(ljkConfig));

  const res = await fetch('/api/ocr/mc', {
    method: 'POST',
    headers,
    body: formData,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Gagal membaca lembar jawaban pilihan ganda.');
  }
  if (data.imagePath) {
    await cacheUploadedImage(data.imagePath, compressed);
  }
  return data as {
    imagePath: string;
    answers: string[];
    uncertainNumbers: number[];
    notes: string;
  };
}

export async function ocrEssaySheetsApi(imageFiles: File[]) {
  const headers = await getAuthHeaders();
  const compressedList = await Promise.all(
    imageFiles.slice(0, 5).map((f) => compressImageForUpload(f, 1500, 0.8))
  );
  const formData = new FormData();
  compressedList.forEach((f) => formData.append('images', f));

  const res = await fetch('/api/ocr/essay', {
    method: 'POST',
    headers,
    body: formData,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Gagal membaca tulisan tangan jawaban uraian.');
  }
  if (Array.isArray(data.imagePaths)) {
    await Promise.all(
      data.imagePaths.map((p: string, idx: number) =>
        compressedList[idx] ? cacheUploadedImage(p, compressedList[idx]) : Promise.resolve()
      )
    );
  }
  return data as {
    imagePaths: string[];
    items: Array<{
      questionNumber: number;
      ocrText: string;
      needsReview: boolean;
      legibilityNotes: string;
    }>;
  };
}

export async function gradeEssayApi(
  essayAnswers: Array<{ questionNumber: number; ocrText: string }>,
  essayQuestions: EssayQuestion[]
) {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/grade/essay', {
    method: 'POST',
    headers: {
      ...headers,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ essayAnswers, essayQuestions }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Gagal melakukan koreksi uraian otomatis.');
  }
  return data.results;
}

export async function fetchProtectedImageUrl(relativePath: string): Promise<string> {
  if (!relativePath) return '';
  try {
    const headers = await getAuthHeaders();
    const res = await fetch(`/api/uploads/${relativePath}`, { headers });
    if (res.ok) {
      const blob = await res.blob();
      await cacheUploadedImage(relativePath, blob);
      return URL.createObjectURL(blob);
    }
  } catch {
    // Fallback to IndexedDB cache when offline or serverless ephemeral storage rotated
  }
  const cached = await getCachedUploadedImage(relativePath);
  if (cached) {
    return URL.createObjectURL(cached);
  }
  throw new Error('Foto lembar jawaban tidak ditemukan di penyimpanan.');
}
