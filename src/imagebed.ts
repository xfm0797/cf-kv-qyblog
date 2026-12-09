import type { ImageBedConfig, ImageBedProvider } from './types';

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10MB，免费计划请求体与上游均安全

export interface UploadResult {
  url: string;
  deleteHash?: string;
}

export interface UploadError {
  code: 'not_configured' | 'bad_type' | 'too_large' | 'upstream' | 'parse';
  message: string;
}

const IMAGE_TYPES = /^image\/(jpeg|png|gif|webp|avif|svg\+xml|bmp)$/i;

/** 描述当前图床配置是否可用；返回给后台展示。 */
export function imageBedStatus(config: ImageBedConfig): { ready: boolean; label: string; hint: string } {
  const provider = config.provider || 'none';
  if (provider === 'none') {
    return { ready: false, label: '未启用', hint: '在站点设置中选择图床服务商并填写凭证。' };
  }
  if (provider === 'smms') {
    return {
      ready: Boolean(config.token.trim()),
      label: 'SM.MS',
      hint: config.token.trim() ? '' : '请填写 SM.MS API Token（在 https://sm.ms/home/apitoken 获取）。',
    };
  }
  if (provider === 'telegraph') {
    return { ready: true, label: 'Telegraph', hint: '' };
  }
  return {
    ready: isAllowedUploadApiUrl(config.apiUrl),
    label: '自定义 API',
    hint: isAllowedUploadApiUrl(config.apiUrl)
      ? ''
      : '请填写有效的上传 API 地址（生产环境必须为 HTTPS，本地开发可用 http://localhost）。',
  };
}

function providerLabel(provider: ImageBedProvider): string {
  if (provider === 'smms') return 'SM.MS';
  if (provider === 'telegraph') return 'Telegraph';
  if (provider === 'custom') return '自定义';
  return '未配置';
}

function looksLikeImageUrl(value: string): boolean {
  return /^https?:\/\/\S+$/i.test(value) && /\.(jpe?g|png|gif|webp|avif|svg|bmp)(\?|#|$)/i.test(value);
}

/** 从任意 JSON 结构中启发式提取第一个图片 URL。 */
function extractImageUrl(input: unknown, depth = 0): string | null {
  if (depth > 5 || input == null) return null;
  if (typeof input === 'string') {
    const value = input.trim();
    if (/^https?:\/\/\S+$/i.test(value) && (looksLikeImageUrl(value) || /\/(upload|file|image|img)/i.test(value))) {
      return value;
    }
    return null;
  }
  if (Array.isArray(input)) {
    for (const item of input) {
      const found = extractImageUrl(item, depth + 1);
      if (found) return found;
    }
    return null;
  }
  if (typeof input === 'object') {
    const record = input as Record<string, unknown>;
    // 优先找名为 url/link/src/target 的字段
    for (const key of ['url', 'link', 'src', 'target', 'path']) {
      const value = record[key];
      if (typeof value === 'string') {
        const trimmed = value.trim();
        if (/^https?:\/\/\S+$/i.test(trimmed) && (looksLikeImageUrl(trimmed) || key === 'url' || key === 'link')) {
          return trimmed;
        }
        // Telegraph 风格的相对路径 /file/xxx.png
        if (key === 'src' || key === 'path') {
          if (/^\/\S+\.(jpe?g|png|gif|webp)$/i.test(trimmed)) return `https://telegra.ph${trimmed}`;
        }
      }
    }
    for (const value of Object.values(record)) {
      const found = extractImageUrl(value, depth + 1);
      if (found) return found;
    }
  }
  return null;
}

/** 自定义图床 API 必须走 HTTPS；仅本地开发允许 http://localhost / 127.0.0.1。 */
export function isAllowedUploadApiUrl(value: string): boolean {
  const raw = String(value || '').trim();
  if (!raw) return false;
  try {
    const url = new URL(raw);
    if (url.protocol === 'https:') return true;
    if (url.protocol !== 'http:') return false;
    return ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  } catch {
    return false;
  }
}

async function readLimitedText(response: Response, maxBytes = 1024 * 1024): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) return '';
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new Error('图床响应过大（上限 1MB）。');
    }
    chunks.push(value);
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(merged);
}

async function requestUpload(
  url: string,
  init: RequestInit,
): Promise<{ url: string; json: unknown } | UploadError> {
  let response: Response;
  try {
    response = await fetch(url, { ...init, signal: AbortSignal.timeout(15_000) });
  } catch {
    return { code: 'upstream', message: '无法连接图床服务（或请求超时），请稍后重试。' };
  }
  let text: string;
  try {
    text = await readLimitedText(response);
  } catch (error) {
    return { code: 'upstream', message: error instanceof Error ? error.message : '读取图床响应失败。' };
  }
  if (!response.ok) {
    return {
      code: 'upstream',
      message: `图床服务返回 ${response.status}：${text.slice(0, 160) || '无响应内容'}`,
    };
  }
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(text);
  } catch {
    parsed = null;
  }
  const fromJson = extractImageUrl(parsed);
  if (fromJson) return { url: fromJson, json: parsed };
  const trimmed = text.trim();
  if (/^https?:\/\/\S+$/i.test(trimmed)) return { url: trimmed, json: null };
  return { code: 'parse', message: '无法从图床响应中解析图片地址。' };
}

export async function uploadToImageBed(
  config: ImageBedConfig,
  file: File,
): Promise<UploadResult | UploadError> {
  const provider = config.provider || 'none';
  if (provider === 'none') {
    return { code: 'not_configured', message: '尚未配置图床。' };
  }
  const type = (file.type || '').toLowerCase();
  if (!IMAGE_TYPES.test(type)) {
    return { code: 'bad_type', message: '仅支持 jpg / png / gif / webp / avif / svg / bmp 图片。' };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return { code: 'too_large', message: '图片大小超过 10MB 限制。' };
  }

  if (provider === 'smms') {
    const token = config.token.trim();
    if (!token) return { code: 'not_configured', message: '未配置 SM.MS Token。' };
    const form = new FormData();
    form.append('smfile', file, file.name || 'image');
    const result = await requestUpload('https://sm.ms/api/v2/upload', {
      method: 'POST',
      headers: { Authorization: token },
      body: form,
    });
    if ('message' in result) return result;
    // SM.MS 成功响应的 data.hash 是删除凭证
    const data = (result.json as { data?: { hash?: unknown } } | null)?.data;
    const deleteHash = data && typeof data.hash === 'string' ? data.hash : undefined;
    return { url: result.url, deleteHash };
  }

  if (provider === 'telegraph') {
    const form = new FormData();
    form.append('file', file, file.name || 'image');
    const result = await requestUpload('https://telegra.ph/upload', {
      method: 'POST',
      body: form,
    });
    if ('message' in result) return result;
    return { url: result.url };
  }

  // 自定义 API：仅允许 HTTPS（本地开发可用 http://localhost），避免 Token 明文外泄。
  const apiUrl = config.apiUrl.trim();
  if (!isAllowedUploadApiUrl(apiUrl)) {
    return { code: 'not_configured', message: '自定义上传 API 地址无效（生产环境必须为 HTTPS）。' };
  }
  const form = new FormData();
  form.append(config.fileField.trim() || 'file', file, file.name || 'image');
  const headers: Record<string, string> = {};
  if (config.token.trim()) headers.Authorization = `Bearer ${config.token.trim()}`;
  const result = await requestUpload(apiUrl, { method: 'POST', headers, body: form });
  if ('message' in result) return result;
  return { url: result.url };
}

/** 删除上游图片（仅 SM.MS 支持）；失败不阻塞本地记录删除。 */
export async function deleteRemoteImage(
  provider: ImageBedProvider,
  config: ImageBedConfig,
  deleteHash: string,
): Promise<boolean> {
  if (provider !== 'smms' || !deleteHash) return false;
  try {
    const response = await fetch(`https://sm.ms/api/v2/delete/${encodeURIComponent(deleteHash)}`, {
      method: 'GET',
      headers: { Authorization: config.token.trim() },
      signal: AbortSignal.timeout(10_000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export { providerLabel };
