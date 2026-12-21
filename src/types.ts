export interface TrackMetadata {
  cover: string | null;
  artistImage: string | null;
  duration: number | null;
}

export interface Search {
  artist: string;
  song: string;
  cover?: string | null;
  artistImage?: string | null;
  duration?: number | null;
}

export interface LyricsResponse {
  lyrics: string;
}

export interface Suggestion extends TrackMetadata {
  artist: string;
  title: string;
  preview: string | null;
}
