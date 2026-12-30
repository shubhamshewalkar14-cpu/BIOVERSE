import type { Level, Reply } from './knowledge';
const configured = import.meta.env.VITE_API_BASE_URL as string | undefined;
export const api = configured === 'same-origin' ? location.origin : configured?.replace(/\/$/, '') ?? '';
const available = new Set([
  'heart',
  'aorta',
  'lung_l',
  'lung_r',
  'brain',
  'liver',
  'kidney_l',
  'stomach',
  'diaphragm',
]);
export const hasAI = (key: string) => !!api && available.has(key);
export async function compose(
  base: string,
  key: string,
  level: Level,
  prompt: string,
  local: Reply,
  signal: AbortSignal,
  onText: (s: string) => void,
): Promise<Reply> {
  if (!base || !available.has(key) || local.blocked) return local;
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (signal.aborted) return local;
  signal.addEventListener('abort', cancel);
  const timer = setTimeout(cancel, 10000);
  try {
    const res = await fetch(base + '/api/bioguide/ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/x-ndjson' },
      credentials: 'omit',
      redirect: 'error',
      signal: controller.signal,
      body: JSON.stringify({ question: prompt, structure_key: key, level }),
    });
    if (!res.ok || !res.body || !res.headers.get('content-type')?.includes('application/x-ndjson'))
      return local;
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
    const lines: string[] = [];
    let pending = '',
      reference = '';
    while (!controller.signal.aborted) {
      const { done, value } = await reader.read();
      if (done) break;
      pending += value;
      if (pending.length > 8192) return local;
      while (pending.includes('\n')) {
        const pos = pending.indexOf('\n');
        const item = JSON.parse(pending.slice(0, pos));
        pending = pending.slice(pos + 1);
        if (item.done === true)
          return lines.length >= 2
            ? {
                title: local.title,
                text: lines.join('\n'),
                reference,
                source: 'Gemini · AI-arranged curated text',
              }
            : local;
        if (
          item.source !== 'gemini' ||
          typeof item.answer !== 'string' ||
          item.answer.length > 600 ||
          typeof item.reference !== 'string' ||
          item.reference.length > 200 ||
          lines.length >= 6 ||
          item.action ||
          item.actions
        )
          return local;
        lines.push(item.answer);
        reference = item.reference;
        onText(lines.join('\n'));
      }
    }
  } catch {
    /* Offline, timeout, malformed and truncated streams use the local evidence. */
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', cancel);
    cancel();
  }
  return local;
}
