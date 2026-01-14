export function formatDuration(duration) {
  const match = duration.match(/PT(\d+H)?(\d+M)?(\d+S)?/);

  if (!match) return '00:00';

  const hours = (match[1] || '').replace('H', '');
  const minutes = (match[2] || '').replace('M', '');
  const seconds = (match[3] || '').replace('S', '');

  let formatted = '';

  if (hours) {
    formatted += hours.padStart(2, '0') + ':';
  }

  if (minutes) {
    formatted += (hours ? minutes.padStart(2, '0') : minutes) + ':';
  } else if (hours) {
    formatted += '00:';
  }

  formatted += (seconds || '0').padStart(2, '0');

  return formatted;
}

export function formatViewCount(count) {
  if (count >= 1000000) {
    return (count / 1000000).toFixed(1) + 'M';
  } else if (count >= 1000) {
    return (count / 1000).toFixed(1) + 'K';
  }
  return count.toString();
}

export function getBestThumbnail(thumbnails) {
  return thumbnails.maxres || thumbnails.standard || thumbnails.high || thumbnails.medium || thumbnails.default;
}

export function timeSince(publishedAt) {
  const date = new Date(publishedAt);
  const now = new Date();
  const seconds = Math.floor((now - date) / 1000);

  let interval = Math.floor(seconds / 31536000);
  if (interval >= 1) return interval + ' year' + (interval > 1 ? 's' : '') + ' ago';

  interval = Math.floor(seconds / 2592000);
  if (interval >= 1) return interval + ' month' + (interval > 1 ? 's' : '') + ' ago';

  interval = Math.floor(seconds / 86400);
  if (interval >= 1) return interval + ' day' + (interval > 1 ? 's' : '') + ' ago';

  interval = Math.floor(seconds / 3600);
  if (interval >= 1) return interval + ' hour' + (interval > 1 ? 's' : '') + ' ago';

  interval = Math.floor(seconds / 60);
  if (interval >= 1) return interval + ' minute' + (interval > 1 ? 's' : '') + ' ago';

  return Math.floor(seconds) + ' second' + (seconds > 1 ? 's' : '') + ' ago';
}

// Validate YouTube URL
export function isValidYouTubeUrl(url) {
  const patterns = [
    /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\/.+$/,
    /^https?:\/\/(www\.)?youtube\.com\/watch\?v=[\w-]{11}$/,
    /^https?:\/\/(www\.)?youtu\.be\/[\w-]{11}$/,
    /^https?:\/\/(www\.)?youtube\.com\/embed\/[\w-]{11}$/,
    /^https?:\/\/(www\.)?youtube\.com\/shorts\/[\w-]{11}$/,
    /^https?:\/\/(www\.)?youtube\.com\/playlist\?list=[\w-]{34}$/,
    /^https?:\/\/(www\.)?youtube\.com\/channel\/[\w-]{24}$/
  ];

  return patterns.some(pattern => pattern.test(url));
}

// Extract all video IDs from text
export function extractVideoIdsFromText(text) {
  const pattern = /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/v\/|youtube\.com\/shorts\/)([\w-]{11})/g;
  const matches = text.match(pattern);

  if (!matches) return [];

  return matches.map(match => {
    const idMatch = match.match(/[\w-]{11}$/);
    return idMatch ? idMatch[0] : null;
  }).filter(id => id !== null);
}