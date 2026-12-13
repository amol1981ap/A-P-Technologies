/** What every Academy player (web or phone, file or YouTube) lets the screen read once a second. */
export type PlayerHandle = {
  time(): number;
  playing(): boolean;
  duration(): number | null;
  /** Jump to a second and play (chapters, "rewatch 6:10"). */
  seek(seconds: number): void;
};

export type PlayerProps = {
  /** Signed link for an uploaded file, or null for YouTube. */
  url: string | null;
  youtubeId: string | null;
  startAt: number;
  onReady: (h: PlayerHandle) => void;
};
