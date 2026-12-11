import React, { useEffect, useRef, useState } from 'react';
import { Camera, RotateCcw, X } from 'lucide-react';

interface Props {
  title: string;
  onCapture: (file: File) => void;
  onClose: () => void;
}

export const CameraCaptureModal: React.FC<Props> = ({ title, onCapture, onClose }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);

  const startCamera = async () => {
    setError('');
    setReady(false);
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setReady(true);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? `Kamera tidak dapat diakses (${err.message}). Gunakan tombol Unggah Foto sebagai alternatif.`
          : 'Kamera tidak dapat diakses. Gunakan tombol Unggah Foto.'
      );
    }
  };

  useEffect(() => {
    startCamera();
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const handleSnap = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `kamera_${Date.now()}.jpg`, { type: 'image/jpeg' });
        onCapture(file);
        onClose();
      },
      'image/jpeg',
      0.92
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-display text-base font-bold text-slate-900">{title}</h3>
          <button type="button" onClick={onClose} className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {error ? (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 text-xs">
              {error}
            </div>
          ) : (
            <div className="relative bg-slate-900 rounded-lg overflow-hidden aspect-video flex items-center justify-center">
              <video ref={videoRef} playsInline muted className="w-full h-full object-contain" />
              {!ready && (
                <div className="absolute inset-0 flex items-center justify-center text-xs text-slate-300">
                  Menyiapkan kamera...
                </div>
              )}
            </div>
          )}
          <canvas ref={canvasRef} className="hidden" />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={startCamera}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              Muat Ulang Kamera
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 whitespace-nowrap"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSnap}
                disabled={!ready}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg whitespace-nowrap"
              >
                <Camera className="w-4 h-4" />
                Ambil Foto Lembar
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
