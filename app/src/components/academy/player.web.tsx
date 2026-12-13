/**
 * Academy player in the browser: an HTML video for uploaded files, the YouTube IFrame API for
 * YouTube links. Both report time / playing / length to the screen through a PlayerHandle.
 */
import { createElement, useEffect, useEffectEvent, useRef } from 'react';
import { View } from 'react-native';

import type { PlayerHandle, PlayerProps } from './player-types';

type YTPlayer = {
  getCurrentTime(): number;
  getPlayerState(): number;
  getDuration(): number;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  playVideo(): void;
  destroy(): void;
};
type YTNamespace = { Player: new (el: HTMLElement, opts: object) => YTPlayer };
type YTWindow = Window & { YT?: YTNamespace; onYouTubeIframeAPIReady?: () => void };

let ytLoading: Promise<YTNamespace> | null = null;
function loadYouTube(): Promise<YTNamespace> {
  const w = window as YTWindow;
  if (w.YT?.Player) return Promise.resolve(w.YT);
  if (!ytLoading) {
    ytLoading = new Promise((resolve) => {
      const prev = w.onYouTubeIframeAPIReady;
      w.onYouTubeIframeAPIReady = () => {
        prev?.();
        resolve(w.YT!);
      };
      const s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(s);
    });
  }
  return ytLoading;
}

const frame = { width: '100%', aspectRatio: '16 / 9', borderRadius: 18, overflow: 'hidden', backgroundColor: '#111' } as const;

export function AcademyPlayer({ url, youtubeId, startAt, onReady }: PlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const ytBox = useRef<HTMLDivElement | null>(null);
  const ready = useEffectEvent((h: PlayerHandle) => onReady(h));

  // Uploaded file.
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !url) return;
    const onMeta = () => {
      if (startAt > 0 && startAt < v.duration - 3) v.currentTime = startAt;
    };
    v.addEventListener('loadedmetadata', onMeta);
    ready({
      time: () => v.currentTime,
      playing: () => !v.paused && !v.ended && v.readyState > 2,
      duration: () => (Number.isFinite(v.duration) ? v.duration : null),
      seek: (t) => {
        v.currentTime = Math.max(0, t);
        void v.play().catch(() => {});
      },
    });
    return () => v.removeEventListener('loadedmetadata', onMeta);
  }, [url, startAt]);

  // YouTube.
  useEffect(() => {
    if (!youtubeId || !ytBox.current) return;
    let player: YTPlayer | null = null;
    let cancelled = false;
    const host = document.createElement('div');
    ytBox.current.appendChild(host);
    loadYouTube().then((YT) => {
      if (cancelled) return;
      player = new YT.Player(host, {
        videoId: youtubeId,
        width: '100%',
        height: '100%',
        playerVars: { start: Math.floor(startAt), rel: 0, modestbranding: 1, playsinline: 1 },
      });
      const handle: PlayerHandle = {
        time: () => player?.getCurrentTime?.() ?? 0,
        playing: () => player?.getPlayerState?.() === 1,
        duration: () => {
          const d = player?.getDuration?.() ?? 0;
          return d > 0 ? d : null;
        },
        seek: (t) => {
          player?.seekTo?.(Math.max(0, t), true);
          player?.playVideo?.();
        },
      };
      ready(handle);
    });
    return () => {
      cancelled = true;
      player?.destroy?.();
      host.remove();
    };
  }, [youtubeId, startAt]);

  if (url) {
    return (
      <View style={frame}>
        {createElement('video', {
          ref: videoRef,
          src: url,
          controls: true,
          playsInline: true,
          preload: 'metadata',
          controlsList: 'nodownload noplaybackrate',
          disablePictureInPicture: true,
          onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault(),
          style: { width: '100%', height: '100%', backgroundColor: '#111', display: 'block' },
        })}
      </View>
    );
  }
  return (
    <View style={frame}>
      {createElement('div', { ref: ytBox, style: { width: '100%', height: '100%' } })}
    </View>
  );
}
