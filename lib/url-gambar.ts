/** URL gambar valid: http(s):// atau path lokal "/uploads/..." (hasil /api/upload). Menolak "//host" dan "javascript:". */
export function isUrlGambar(v: unknown): v is string {
  return typeof v === "string" && /^(https?:\/\/|\/(?!\/))/.test(v.trim());
}
