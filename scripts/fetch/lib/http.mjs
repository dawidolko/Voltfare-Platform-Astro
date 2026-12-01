/*
 * Shared HTTP helpers for the data jobs.
 *
 * Every request names the project in its User-Agent so a source can see who is
 * calling and how to reach the maintainer. Requests time out instead of hanging
 * a scheduled run, and a non-2xx answer becomes an error with the status code.
 * Secrets are passed in headers by the caller and are never echoed here.
 */

export const USER_AGENT = 'Voltfare/1.0 (+https://github.com/dawidolko/Voltfare-Platform-Astro)';

export async function request(url, { headers = {}, timeout = 90_000 } = {}) {
  const response = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, ...headers },
    signal: AbortSignal.timeout(timeout),
  });
  if (!response.ok) {
    throw new Error(`${new URL(url).host} answered ${response.status} ${response.statusText}`);
  }
  return response;
}

export async function getJson(url, options) {
  const response = await request(url, options);
  return response.json();
}

export async function getBuffer(url, options) {
  const response = await request(url, options);
  return Buffer.from(await response.arrayBuffer());
}
