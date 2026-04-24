const DEFRAME_WS_PATH = '/updates';

export function getDeframeWebSocketUrl() {
  const explicitUrl = process.env.NEXT_PUBLIC_DEFRAME_WEBSOCKET_URL?.trim();

  if (explicitUrl) {
    return normalizeDeframeWebSocketUrl(explicitUrl);
  }

  return resolveDeframeWebSocketUrl(
    process.env.NEXT_PUBLIC_DEFRAME_API_URL?.trim() ?? 'https://api.deframe.io',
  );
}

function resolveDeframeWebSocketUrl(apiUrl: string) {
  try {
    const url = new URL(apiUrl);
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    url.pathname = DEFRAME_WS_PATH;
    url.search = '';
    return url.toString();
  } catch {
    return `wss://api.deframe.io${DEFRAME_WS_PATH}`;
  }
}

function normalizeDeframeWebSocketUrl(rawUrl: string) {
  try {
    const url = new URL(rawUrl);

    if (url.protocol === 'https:') {
      url.protocol = 'wss:';
    } else if (url.protocol === 'http:') {
      url.protocol = 'ws:';
    }

    const normalizedPath = url.pathname.replace(/\/$/, '') || '/';

    if (normalizedPath === '/') {
      url.pathname = DEFRAME_WS_PATH;
      url.search = '';
    }

    return url.toString();
  } catch {
    return rawUrl;
  }
}
