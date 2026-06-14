import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../shared/auth-store';

interface DigitalDownloadsProps {
  accentColor?: string;
  cardColor?: string;
  borderRadius?: number;
}

interface DownloadFile {
  id: string;
  name: string;
  type: string;
  size: string;
  productName: string;
  downloadUrl: string;
}

const logger = {
  debug: (...args: any[]) => process.env.NODE_ENV !== 'production' && console.log('[DigitalDownloads]', ...args),
  error: (...args: any[]) => console.error('[DigitalDownloads]', ...args)
};

export default function DigitalDownloads({
  accentColor = '#7B61FF',
  cardColor = '#1a1a1a',
  borderRadius = 16
}: DigitalDownloadsProps) {
  const [files, setFiles] = useState<DownloadFile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [downloading, setDownloading] = useState<string | null>(null);
  const { accessToken } = useAuthStore();

  useEffect(() => {
    if (accessToken) {
      fetchDownloads();
    }
  }, [accessToken]);

  const fetchDownloads = async () => {
    try {
      const res = await fetch('/api/portal/downloads', {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      if (res.ok) {
        const data = await res.json();
        setFiles(data.files || []);
      }
    } catch (err) {
      logger.error('Error fetching downloads:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const getFileIcon = (type: string) => {
    if (type.includes('pdf')) return '📄';
    if (type.includes('zip') || type.includes('rar')) return '📦';
    if (type.includes('video') || type.includes('mp4')) return '🎥';
    if (type.includes('image')) return '🖼️';
    return '📁';
  };

  const handleDownload = async (file: DownloadFile) => {
    setDownloading(file.id);
    try {
      const link = document.createElement('a');
      link.href = file.downloadUrl;
      link.download = file.name;
      link.target = '_blank';
      link.click();
    } catch (err) {
      logger.error('Error downloading file:', err);
    } finally {
      setDownloading(null);
    }
  };

  return (
    <section 
      className="p-6 transition-all duration-300"
      style={{ backgroundColor: cardColor, borderRadius: `${borderRadius}px` }}
    >
      <h2 className="text-xl font-bold text-white mb-4">Digital Downloads</h2>
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-40 rounded-xl bg-gray-800 animate-pulse"></div>
          ))}
        </div>
      ) : files.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <div className="text-4xl mb-4">📥</div>
          <p>No downloads available yet</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {files.map((file) => (
            <div 
              key={file.id}
              className="p-5 border border-gray-800 rounded-xl hover:translate-y-[-2px] hover:shadow-lg transition-all duration-300"
            >
              <div className="text-4xl mb-3">{getFileIcon(file.type)}</div>
              <h3 className="font-semibold text-white mb-1">{file.name}</h3>
              <p className="text-sm text-gray-500 mb-1">{file.productName}</p>
              <p className="text-sm text-gray-500 mb-4">{file.size}</p>
              <button
                onClick={() => handleDownload(file)}
                disabled={downloading === file.id}
                className="w-full py-2 font-medium text-sm rounded-lg transition-opacity hover:opacity-90 disabled:opacity-50"
                style={{ backgroundColor: accentColor, color: 'white' }}
              >
                {downloading === file.id ? (
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    Downloading...
                  </div>
                ) : 'Download'}
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
