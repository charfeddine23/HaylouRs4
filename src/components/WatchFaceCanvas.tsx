import { useEffect, useRef } from 'react';
import type { WatchFaceConfig, WatchFaceTemplate } from '../types/studio';
import { WATCH_HEIGHT, WATCH_WIDTH } from '../data/watchFaceCatalog';
import { renderWatchFace } from '../engine/watchFaceRenderer';

interface WatchFaceCanvasProps {
  template: WatchFaceTemplate;
  config: WatchFaceConfig;
  nowDate: Date;
  className?: string;
  canvasRefExternal?: React.RefObject<HTMLCanvasElement | null>;
}

export function WatchFaceCanvas({
  template,
  config,
  nowDate,
  className = '',
  canvasRefExternal,
}: WatchFaceCanvasProps) {
  const internalRef = useRef<HTMLCanvasElement | null>(null);
  const ref = canvasRefExternal ?? internalRef;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderWatchFace(ctx, template, config, nowDate);
  }, [template, config, nowDate, ref]);

  return (
    <canvas
      ref={ref}
      width={WATCH_WIDTH}
      height={WATCH_HEIGHT}
      aria-label={`${template.name} watch face preview`}
      className={`block h-full w-full select-none ${className}`}
    />
  );
}
