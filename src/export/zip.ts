const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) { let c = n; for (let k = 0; k < 8; k += 1) c = (c & 1) ? 0xedb88320 ^ (c >>> 1) : c >>> 1; table[n] = c >>> 0; }
  return table;
})();
const crc32 = (bytes: Uint8Array) => { let c = 0xffffffff; for (const byte of bytes) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
export function zipStore(entries: Array<{ name: string; bytes: Uint8Array }>): Uint8Array {
  const locals: Uint8Array[] = [], central: Uint8Array[] = []; let offset = 0;
  const put16 = (v: DataView, o: number, n: number) => v.setUint16(o, n, true); const put32 = (v: DataView, o: number, n: number) => v.setUint32(o, n, true);
  for (const entry of entries) { const name = new TextEncoder().encode(entry.name), crc = crc32(entry.bytes), local = new Uint8Array(30 + name.length + entry.bytes.length), lv = new DataView(local.buffer); put32(lv, 0, 0x04034b50); put16(lv, 6, 10); put16(lv, 8, 0); put16(lv, 18, 0); put32(lv, 14, crc); put32(lv, 18, entry.bytes.length); put32(lv, 22, entry.bytes.length); put16(lv, 26, name.length); local.set(name, 30); local.set(entry.bytes, 30 + name.length); locals.push(local);
    const record = new Uint8Array(46 + name.length), rv = new DataView(record.buffer); put32(rv, 0, 0x02014b50); put16(rv, 4, 20); put16(rv, 6, 10); put16(rv, 8, 0); put16(rv, 10, 0); put16(rv, 12, 0); put32(rv, 16, crc); put32(rv, 20, entry.bytes.length); put32(rv, 24, entry.bytes.length); put16(rv, 28, name.length); put16(rv, 30, 0); put16(rv, 32, 0); put16(rv, 34, 0); put32(rv, 38, 0); put32(rv, 42, offset); record.set(name, 46); central.push(record); offset += local.length; }
  const centralSize = central.reduce((n, x) => n + x.length, 0), out = new Uint8Array(offset + centralSize + 22), view = new DataView(out.buffer); let cursor = 0; for (const local of locals) { out.set(local, cursor); cursor += local.length; } const centralOffset = cursor; for (const record of central) { out.set(record, cursor); cursor += record.length; } put32(view, cursor, 0x06054b50); put16(view, cursor + 8, entries.length); put16(view, cursor + 10, entries.length); put32(view, cursor + 12, centralSize); put32(view, cursor + 16, centralOffset); return out;
}
