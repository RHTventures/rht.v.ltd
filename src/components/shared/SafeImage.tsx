import React, { useEffect, useState } from 'react';
import { Film, Layers } from 'lucide-react';
import { useResolvedMedia } from '../../lib/permanentMedia';

export type MediaLoadStatus = 'empty' | 'loading' | 'loaded' | 'error';

interface SafeImageProps {
  src?: string | null;
  fallbackSrc?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  loading?: 'lazy' | 'eager';
  videoControls?: boolean;
  onStatusChange?: (status: MediaLoadStatus) => void;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  fallbackSrc,
  alt,
  className = '',
  fallbackLabel,
  loading = 'lazy',
  videoControls = false,
  onStatusChange,
}) => {
  const { resolvedUrl, isVideo, loading: resolving, error: resolveError } = useResolvedMedia(src);
  const [renderFailed, setRenderFailed] = useState(false);
  const [fallbackFailed, setFallbackFailed] = useState(false);

  useEffect(() => {
    setRenderFailed(false);
    setFallbackFailed(false);
  }, [resolvedUrl, src, fallbackSrc]);

  const useFallback = Boolean(
    fallbackSrc &&
      !fallbackFailed &&
      (!resolvedUrl || resolveError || renderFailed)
  );
  const effectiveUrl = useFallback ? fallbackSrc : resolvedUrl;

  useEffect(() => {
    if (!onStatusChange) return;
    if (!src || !src.trim()) {
      onStatusChange('empty');
    } else if (resolving) {
      onStatusChange('loading');
    } else if (resolveError || renderFailed || !resolvedUrl) {
      onStatusChange('error');
    }
  }, [onStatusChange, renderFailed, resolveError, resolvedUrl, resolving, src]);

  if (resolving) {
    return (
      <div
        role="status"
        aria-label={`Loading ${alt}`}
        className={`flex flex-col items-center justify-center gap-2 bg-[#0D1017] text-[#7A8291] border border-white/8 animate-pulse ${className}`}
      >
        <Layers className="w-5 h-5 text-[#C8A97E]/50" aria-hidden="true" />
        <span className="text-[11px] font-mono tracking-wide px-3 text-center">Loading media...</span>
      </div>
    );
  }

  if (!effectiveUrl || (!useFallback && (resolveError || renderFailed))) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#111520] via-[#0B0D12] to-[#17130E] text-[#98A0AE] border border-white/8 ${className}`}
      >
        {isVideo ? (
          <Film className="w-6 h-6 text-[#C8A97E]/70" aria-hidden="true" />
        ) : (
          <Layers className="w-6 h-6 text-[#C8A97E]/70" aria-hidden="true" />
        )}
        <span className="text-xs tracking-wide px-4 text-center">{fallbackLabel || alt}</span>
      </div>
    );
  }

  if (isVideo && !useFallback) {
    return (
      <video
        src={effectiveUrl}
        aria-label={alt}
        controls={videoControls}
        autoPlay={!videoControls}
        loop={!videoControls}
        muted={!videoControls}
        playsInline
        preload="metadata"
        onLoadedData={() => onStatusChange?.('loaded')}
        onError={() => {
          setRenderFailed(true);
          onStatusChange?.('error');
        }}
        className={className}
      />
    );
  }

  return (
    <img
      src={effectiveUrl}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onLoad={() => {
        if (!useFallback) onStatusChange?.('loaded');
      }}
      onError={() => {
        if (useFallback) {
          setFallbackFailed(true);
        } else {
          setRenderFailed(true);
          onStatusChange?.('error');
        }
      }}
      className={className}
    />
  );
};
