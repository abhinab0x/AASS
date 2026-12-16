export function formatRelativeTime(
  dateString: string
): string {
  const timestamp = new Date(dateString).getTime();

  if (!Number.isFinite(timestamp)) {
    return '';
  }

  const seconds = Math.max(
    0,
    Math.floor((Date.now() - timestamp) / 1000)
  );

  if (seconds < 60) {
    return 'Just now';
  }

  const minutes = Math.floor(seconds / 60);

  if (minutes < 60) {
    return `${minutes}m`;
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    return `${hours}h`;
  }

  const days = Math.floor(hours / 24);

  if (days < 7) {
    return `${days}d`;
  }

  if (days < 30) {
    return `${Math.floor(days / 7)}w`;
  }

  return new Date(timestamp).toLocaleDateString(
    'en-US',
    {
      month: 'short',
      day: 'numeric',
      ...(new Date(timestamp).getFullYear() !==
      new Date().getFullYear()
        ? { year: 'numeric' }
        : {}),
    }
  );
}