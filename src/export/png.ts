const encoder = new TextEncoder();

function crc32(bytes: Uint8Array): number { let c = 0xffffffff; for (const byte of bytes) { c ^= byte; for (let i = 0; i < 8; i += 1) c = (c & 1) ? 0xedb88320 ^ (c >>> 1) : c >>> 1; } return (c ^ 0xffffffff) >>> 0; }
function chunk(name: string, data: Uint8Array): Uint8Array { const out = new Uint8Array(12 + data.length), view = new DataView(out.buffer); view.setUint32(0, data.length); out.set(encoder.encode(name), 4); out.set(data, 8); view.setUint32(8 + data.length, crc32(out.slice(4, 8 + data.length))); return out; }

export function encodePng(width: number, height: number, rgba: Uint8Array): Uint8Array {
  const scan = new Uint8Array(height * (width * 4 + 1));
  for (let y = 0; y < height; y += 1) { const row = y * (width * 4 + 1); scan.set(rgba.slice(y * width * 4, (y + 1) * width * 4), row + 1); }
  const deflate: number[] = [0x78, 0x01]; let offset = 0;
  while (offset < scan.length) { const size = Math.min(65535, scan.length - offset); const final = offset + size >= scan.length; deflate.push(final ? 1 : 0, size & 255, size >>> 8, (~size) & 255, (~size >>> 8) & 255); for (let index = offset; index < offset + size; index += 1) deflate.push(scan[index]); offset += size; }
  let a = 1, b = 0; for (const byte of scan) { a = (a + byte) % 65521; b = (b + a) % 65521; } deflate.push((b >>> 8) & 255, b & 255, (a >>> 8) & 255, a & 255);
  const signature = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]); const header = new Uint8Array(13); const hv = new DataView(header.buffer); hv.setUint32(0, width); hv.setUint32(4, height); header[8] = 8; header[9] = 6;
  const idat = new Uint8Array(deflate); const result = new Uint8Array(signature.length + 25 + 12 + idat.length + 12); let cursor = 0; result.set(signature, cursor); cursor += signature.length; result.set(chunk('IHDR', header), cursor); cursor += 25; result.set(chunk('IDAT', idat), cursor); cursor += 12 + idat.length; result.set(chunk('IEND', new Uint8Array()), cursor); return result;
}

export function tintRgba(rgba: Uint8Array, color: readonly [number, number, number]): Uint8Array {
  const tinted = new Uint8Array(rgba);
  const toLinear = (value: number) => { const normalized = value / 255; return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4; };
  const toSrgb = (value: number) => { const normalized = Math.max(0, Math.min(1, value)); return normalized <= 0.0031308 ? normalized * 12.92 : 1.055 * normalized ** (1 / 2.4) - 0.055; };
  for (let i = 0; i < tinted.length; i += 4) { tinted[i] = Math.round(toSrgb(toLinear(tinted[i]) * color[0]) * 255); tinted[i + 1] = Math.round(toSrgb(toLinear(tinted[i + 1]) * color[1]) * 255); tinted[i + 2] = Math.round(toSrgb(toLinear(tinted[i + 2]) * color[2]) * 255); }
  return tinted;
}
