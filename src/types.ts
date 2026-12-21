export interface Search {
  artist: string;
  song: string;
  cover?: string | null;
}

export interface LyricsResponse {
  lyrics: string;
}

export interface Suggestion {
  artist: string;
  title: string;
  cover: string | null;
  duration: number | null;
  preview: string | null;
}
