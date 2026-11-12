export function decodeTGA(bytes)
{
  if (bytes.length < 18)
  {
    return null;
  }

  const idLen = bytes[0];
  const cmapType = bytes[1];
  const type = bytes[2];
  const cmapFirst = bytes[3] | (bytes[4] << 8);
  const cmapLen = bytes[5] | (bytes[6] << 8);
  const cmapBits = bytes[7];
  const width = bytes[12] | (bytes[13] << 8);
  const height = bytes[14] | (bytes[15] << 8);
  const bpp = bytes[16];
  const desc = bytes[17];

  if (!width || !height)
  {
    return null;
  }
  if (type !== 1 && type !== 2 && type !== 9 && type !== 10)
  {
    return null;
  }

  const rle = type === 9 || type === 10;
  const paletted = type === 1 || type === 9;
  if (paletted && cmapType !== 1)
  {
    return null;
  }
  if (!paletted && bpp !== 24 && bpp !== 32)
  {
    return null;
  }
  if (paletted && bpp !== 8 && bpp !== 16)
  {
    return null;
  }

  let p = 18 + idLen;
  let palette = null;
  let palEntry = 0;

  if (paletted)
  {
    palEntry = (cmapBits + 7) >> 3;
    if (p + cmapLen * palEntry > bytes.length)
    {
      return null;
    }
    palette = bytes.subarray(p, p + cmapLen * palEntry);
    p += cmapLen * palEntry;
  }

  const srcBytes = (bpp + 7) >> 3;
  const count = width * height;
  const idx = new Uint8Array(count * srcBytes);

  if (!rle)
  {
    if (p + count * srcBytes > bytes.length)
    {
      return null;
    }
    idx.set(bytes.subarray(p, p + count * srcBytes));
  }
  else
  {
    let o = 0;
    while (o < count)
    {
      if (p >= bytes.length)
      {
        return null;
      }
      const hdr = bytes[p++];
      const n = (hdr & 0x7f) + 1;
      if (hdr & 0x80)
      {
        if (p + srcBytes > bytes.length)
        {
          return null;
        }
        for (let i = 0; i < n && o < count; i++, o++)
        {
          for (let b = 0; b < srcBytes; b++)
          {
            idx[o * srcBytes + b] = bytes[p + b];
          }
        }
        p += srcBytes;
      }
      else
      {
        if (p + n * srcBytes > bytes.length)
        {
          return null;
        }
        for (let i = 0; i < n && o < count; i++, o++)
        {
          for (let b = 0; b < srcBytes; b++)
          {
            idx[o * srcBytes + b] = bytes[p + i * srcBytes + b];
          }
        }
        p += n * srcBytes;
      }
    }
  }

  const flip = (desc & 0x20) === 0;
  const rgba = new Uint8Array(count * 4);

  for (let y = 0; y < height; y++)
  {
    const sy = flip ? height - 1 - y : y;
    let s = sy * width * srcBytes;
    let o = y * width * 4;

    for (let x = 0; x < width; x++, s += srcBytes, o += 4)
    {
      if (paletted)
      {
        let pi = idx[s];
        if (bpp === 16)
        {
          pi |= idx[s + 1] << 8;
        }
        pi -= cmapFirst;

        if (pi < 0 || pi >= cmapLen || (pi + 1) * palEntry > palette.length)
        {
          rgba[o] = 255;
          rgba[o + 1] = 255;
          rgba[o + 2] = 255;
          rgba[o + 3] = 255;
          continue;
        }

        const c = pi * palEntry;
        rgba[o] = palette[c + 2];
        rgba[o + 1] = palette[c + 1];
        rgba[o + 2] = palette[c];
        rgba[o + 3] = palEntry === 4 ? palette[c + 3] : 255;
      }
      else
      {
        rgba[o] = idx[s + 2];
        rgba[o + 1] = idx[s + 1];
        rgba[o + 2] = idx[s];
        rgba[o + 3] = srcBytes === 4 ? idx[s + 3] : 255;
      }
    }
  }

  return { width, height, rgba };
}

export function decodeBMP(bytes)
{
  if (bytes.length < 54 || bytes[0] !== 0x42 || bytes[1] !== 0x4d)
  {
    return null;
  }

  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const off = dv.getInt32(10, true);
  const hdr = dv.getInt32(14, true);
  let width = dv.getInt32(18, true);
  let height = dv.getInt32(22, true);
  const bpp = dv.getInt16(28, true);

  if (hdr < 40 || (bpp !== 24 && bpp !== 32) || width <= 0 || height === 0)
  {
    return null;
  }

  const flip = height > 0;
  if (height < 0)
  {
    height = -height;
  }

  const stride = (((width * bpp) >> 3) + 3) & ~3;
  if (off + stride * height > bytes.length)
  {
    return null;
  }

  const rgba = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++)
  {
    const sy = flip ? height - 1 - y : y;
    let s = off + sy * stride;
    let o = y * width * 4;
    for (let x = 0; x < width; x++, s += bpp >> 3, o += 4)
    {
      rgba[o] = bytes[s + 2];
      rgba[o + 1] = bytes[s + 1];
      rgba[o + 2] = bytes[s];
      rgba[o + 3] = bpp === 32 ? bytes[s + 3] : 255;
    }
  }
  return { width, height, rgba };
}

export function decodeImage(name, bytes)
{
  const lower = name.toLowerCase();
  if (lower.endsWith('.tga'))
  {
    return decodeTGA(bytes);
  }
  if (lower.endsWith('.bmp'))
  {
    return decodeBMP(bytes);
  }
  const t = decodeTGA(bytes);
  if (t)
  {
    return t;
  }
  return decodeBMP(bytes);
}
