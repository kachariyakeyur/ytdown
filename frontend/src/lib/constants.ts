export const YOUTUBE_REGEX =
  /^(https?:\/\/)?(www\.|m\.|music\.)?(youtube\.com\/(watch\?v=|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;

export const FEATURES = [
  {
    title: "Precision Video & Audio Trim",
    description: "Choose custom start and end points with an interactive timeline. Cut and save just the parts you want as MP4 or MP3.",
    icon: "Scissors",
  },
  {
    title: "All Resolutions Unlocked",
    description: "From 144p to crisp 1080p, 2K, 4K UHD, and 8K 60fps with HDR color precision.",
    icon: "Sparkles",
  },
  {
    title: "Audio Studio Quality",
    description: "Extract pure m4a or convert to high-fidelity 320kbps MP3 with lossless DASH merging.",
    icon: "Music",
  },
  {
    title: "YouTube Shorts Native",
    description: "Vertical Shorts are automatically detected with optimized vertical previews and instant saves.",
    icon: "Smartphone",
  },
  {
    title: "Zero Sign-up & Private",
    description: "No accounts, no trackers, no watermarks. Your links and files are wiped after 15 minutes.",
    icon: "ShieldCheck",
  },
  {
    title: "Subtitles & Covers",
    description: "Download multi-language closed captions (.vtt) and max-resolution official thumbnail art.",
    icon: "FileText",
  },
  {
    title: "Blazing Fast Pipeline",
    description: "Direct stream multiplexing and multi-threaded ffmpeg pipeline delivers downloads in seconds.",
    icon: "Zap",
  },
];

export const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Copy & Paste Link",
    description: "Copy any YouTube video or Shorts link from your browser or mobile app and paste it in the box.",
  },
  {
    step: "02",
    title: "Pick Your Quality or Trim",
    description: "Choose your desired resolution, trim start/end times with interactive slider, and pick MP4 or MP3.",
  },
  {
    step: "03",
    title: "Download Instantly",
    description: "Watch the real-time progress ring and save your media straight to your device with clean file names.",
  },
];

export const FAQS = [
  {
    question: "Is ytdown free to use?",
    answer: "Yes, ytdown is 100% free with no hidden fees, subscriptions, or limits on supported video lengths.",
  },
  {
    question: "How does the Video & Audio Trimming work?",
    answer: "You can drag the timeline or input exact start and end timestamps in the Trim tab. Preview your chosen segment right in the player and export it as an MP4 clip or MP3 audio with zero quality loss.",
  },
  {
    question: "Why do some 1080p and 4K videos show 'Merging'?",
    answer: "YouTube delivers 1080p, 2K, and 4K streams as separate video-only DASH tracks. ytdown's high-speed backend merges the highest resolution video track with the crystal-clear audio track into a single universally compatible MP4 container.",
  },
  {
    question: "Can I download YouTube Shorts?",
    answer: "Absolutely! ytdown automatically detects Shorts links and offers full vertical HD downloads with audio intact.",
  },
  {
    question: "Do you store my downloaded files?",
    answer: "No. All downloaded and processed media files are held in temporary storage and automatically wiped after 15 minutes by our automated cleanup system.",
  },
  {
    question: "Are YouTube playlists supported?",
    answer: "In ytdown v1, we focus on delivering maximum speed and reliability for single videos and Shorts. Playlist parsing is planned for v2.",
  },
];
