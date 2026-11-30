export interface FormatItem {
  format_id: string;
  raw_format_id?: string;
  type: "video_with_audio" | "video_only" | "audio_only" | "audio_convert";
  ext: string;
  resolution: string;
  height?: number;
  width?: number;
  fps?: number;
  vcodec?: string;
  acodec?: string;
  filesize_approx?: number;
  filesize_formatted: string;
  has_audio: boolean;
  has_video: boolean;
  hdr: boolean;
  abr?: number;
  is_recommended: boolean;
  is_fastest: boolean;
  requires_processing: boolean;
}

export interface SubtitleItem {
  lang: string;
  name: string;
  ext: string;
  url: string;
}

export interface ThumbnailItem {
  url: string;
  width?: number;
  height?: number;
  resolution?: string;
}

export interface VideoInfo {
  id: string;
  url: string;
  title: string;
  thumbnail: string;
  channel: string;
  channel_url?: string;
  duration: number;
  duration_formatted: string;
  view_count?: number;
  view_count_formatted: string;
  upload_date?: string;
  is_short: boolean;
  formats: FormatItem[];
  subtitles: SubtitleItem[];
  thumbnails: ThumbnailItem[];
}

export interface JobResponse {
  job_id: string;
  status: "pending" | "downloading" | "processing" | "completed" | "failed";
  progress: number;
  stage_label: string;
  download_url?: string;
  filename?: string;
  file_size?: number;
  file_size_formatted?: string;
  error?: string;
}

export interface ApiError {
  error_code: string;
  message: string;
  details?: string;
}
