export interface CspOptions {
  nonce: string;
  isHttps?: boolean;
}

/**
 * Generate a cryptographically random base64 nonce per request (Web Crypto compatible).
 */
export function generateNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * Build Neurovia's strict nonce-based Content-Security-Policy header.
 * - No 'unsafe-inline' or 'unsafe-eval' in script-src.
 * - 'wasm-unsafe-eval' stays permitted solely for optional local Whisper/SLM ONNX WebAssembly workers.
 * - unpkg.com and server-only www.fast2sms.com are excluded from all directives.
 */
export function buildCspHeader({ nonce, isHttps = false }: CspOptions): string {
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' 'wasm-unsafe-eval' https://checkout.razorpay.com https://challenges.cloudflare.com https://cdn.jsdelivr.net`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "img-src 'self' data: blob: https://*.tile.openstreetmap.org https://*.supabase.co https://checkout.razorpay.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.razorpay.com https://lumberjack.razorpay.com https://checkout.razorpay.com https://challenges.cloudflare.com https://api.callmebot.com https://api.telegram.org https://nominatim.openstreetmap.org https://cdn.jsdelivr.net https://huggingface.co https://*.hf.co",
    "frame-src 'self' https://api.razorpay.com https://checkout.razorpay.com https://challenges.cloudflare.com https://meet.jit.si",
    "worker-src 'self' blob:",
    "media-src 'self' blob: data:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' https://wa.me",
    "frame-ancestors 'none'",
  ];

  if (isHttps) {
    directives.push("upgrade-insecure-requests");
  }

  return `${directives.join("; ")};`;
}
