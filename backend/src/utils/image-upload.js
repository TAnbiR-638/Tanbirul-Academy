'use strict';

const fs = require('node:fs/promises');

/**
 * Storage limits for uploaded images.
 *
 * MAX_UPLOAD_BYTES is enforced by the body parser (config/middlewares.js), so
 * an oversized file is cut off while it streams in, before any controller runs.
 * The frontend mirrors these values in src/lib/cover.ts for instant feedback.
 */
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;

const IMAGE_TYPES = [
  {
    ext: 'png',
    mime: 'image/png',
    matches: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  },
  {
    ext: 'jpg',
    mime: 'image/jpeg',
    matches: (b) => b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])),
  },
  {
    ext: 'webp',
    mime: 'image/webp',
    matches: (b) => b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP',
  },
];

/**
 * The image type according to the file's own first bytes, or null. The name and
 * Content-Type come from the client, so neither can be trusted.
 */
const detectImageType = async (filepath) => {
  const handle = await fs.open(filepath, 'r');
  try {
    const { buffer, bytesRead } = await handle.read(Buffer.alloc(12), 0, 12, 0);
    const head = buffer.subarray(0, bytesRead);
    return IMAGE_TYPES.find((type) => type.matches(head)) ?? null;
  } finally {
    await handle.close();
  }
};

module.exports = { MAX_UPLOAD_BYTES, detectImageType };
