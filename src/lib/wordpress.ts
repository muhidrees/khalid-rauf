// Base WordPress REST API configuration
export const WP_API_URL = import.meta.env.WP_API_URL || 'https://khalidrauf.com/wp-json';
export const WP_SITE_URL = import.meta.env.WP_SITE_URL || 'https://khalidrauf.com';

interface FetchOptions {
  params?: Record<string, string | number | boolean | undefined>;
}

async function parseJsonResponse<T>(res: Response, endpoint: string): Promise<T> {
  const contentType = res.headers.get('content-type') ?? '';

  if (!res.ok) {
    throw new Error(`WordPress API error (${res.status}) at ${endpoint}`);
  }

  if (!contentType.includes('application/json')) {
    const body = (await res.text()).trim().slice(0, 160);
    throw new Error(
      `WordPress API returned non-JSON content (${contentType || 'unknown content type'}) at ${endpoint}${body ? `: ${body}` : ''}`,
    );
  }

  return res.json() as Promise<T>;
}

/**
 * Generic fetch wrapper for WordPress REST API endpoints.
 * Handles query param building, error handling, and JSON parsing.
 */
export async function wpFetch<T>(endpoint: string, options: FetchOptions = {}): Promise<T> {
  const url = new URL(`${WP_API_URL}${endpoint}`);

  if (options.params) {
    Object.entries(options.params).forEach(([key, value]) => {
      if (value !== undefined) url.searchParams.set(key, String(value));
    });
  }

  const res = await fetch(url.toString(), {
    headers: { Accept: 'application/json' },
  });

  return parseJsonResponse<T>(res, endpoint);
}

/** Extracts total pages from WP's X-WP-TotalPages header, useful for pagination */
export async function wpFetchWithPagination<T>(
  endpoint: string,
  options: FetchOptions = {}
): Promise<{ data: T; totalPages: number; total: number }> {
  const url = new URL(`${WP_API_URL}${endpoint}`);
  if (options.params) {
    Object.entries(options.params).forEach(([key, value]) => {
      if (value !== undefined) url.searchParams.set(key, String(value));
    });
  }

  const res = await fetch(url.toString(), {
    headers: { Accept: 'application/json' },
  });
  const data = await parseJsonResponse<T>(res, endpoint);
  const totalPages = Number(res.headers.get('X-WP-TotalPages')) || 1;
  const total = Number(res.headers.get('X-WP-Total')) || 0;

  return { data, totalPages, total };
}