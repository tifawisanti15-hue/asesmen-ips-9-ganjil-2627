import React, { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { fetchProtectedImageUrl } from '../lib/api';

interface Props {
  relativePath: string;
  alt: string;
  className?: string;
}

export const ProtectedImage: React.FC<Props> = ({ relativePath, alt, className }) => {
  const [url, setUrl] = useState<string>('');
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    let objectUrl = '';
    if (!relativePath) {
      setUrl('');
      return;
    }
    setError(false);
    fetchProtectedImageUrl(relativePath)
      .then((resUrl) => {
        objectUrl = resUrl;
        if (active) setUrl(resUrl);
      })
      .catch(() => {
        if (active) setError(true);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [relativePath]);

  if (!relativePath) return null;

  if (error) {
    return (
      <div className="border border-slate-200 bg-slate-50 rounded-lg p-6 flex flex-col items-center justify-center text-slate-500 text-xs gap-2 text-center">
        <ImageOff className="w-5 h-5" />
        <span>Pratinjau foto tersimpan di perangkat asal saat pengunggahan.</span>
      </div>
    );
  }

  if (!url) {
    return (
      <div className="border border-slate-200 bg-slate-50 rounded-lg p-6 text-center text-xs text-slate-500">
        Memuat foto lembar jawaban...
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={alt}
      referrerPolicy="no-referrer"
      className={className || 'w-full rounded-lg border border-slate-200 object-contain max-h-96 bg-slate-100'}
    />
  );
};
