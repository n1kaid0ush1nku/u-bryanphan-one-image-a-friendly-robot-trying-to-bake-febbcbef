// Proud of the Loaf — entrypoint.
//
// The competition asks for one image: a friendly robot trying to bake.
// That picture lives next to this file as entry.png. This script is the
// gatekeeper: it checks the picture really is a whole PNG or JPEG, no
// larger than 1 MiB, exactly 1024x1024, and then copies it byte for byte
// into the output directory the harness points us at. Nothing is
// re-encoded or resized, so every run emits identical bytes.

import { copyFileSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const EXPECTED_WIDTH = 1024;
const EXPECTED_HEIGHT = 1024;
const MAX_BYTES = 1024 * 1024; // 1 MiB hard cap from the brief.
const SOURCE_NAME = "entry.png";
const OUTPUT_NAME = "entry.png";

type ImageKind = "png" | "jpeg";

interface ImageInfo {
  kind: ImageKind;
  width: number;
  height: number;
  bytes: number;
}

// Every failure path funnels through here so the harness log always shows
// one clear sentence instead of a stack trace.
function fail(message: string): never {
  console.error(`entry check failed: ${message}`);
  process.exit(1);
}

// The picture sits beside this script in the repo. Resolving relative to
// the script (not the caller's cwd) keeps the run deterministic no matter
// where `node main.ts` is invoked from.
function sourcePath(): string {
  const scriptDir = dirname(fileURLToPath(import.meta.url));
  return join(scriptDir, SOURCE_NAME);
}

// PNG layout: an 8-byte signature, then chunks of
// [length:4][type:4][data:length][crc:4]. The first chunk must be IHDR,
// whose data starts with width and height as big-endian uint32s.
function readPngInfo(buf: Buffer): ImageInfo {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (let i = 0; i < signature.length; i++) {
    if (buf[i] !== signature[i]) {
      fail("file starts like a PNG but the signature is damaged");
    }
  }
  if (buf.length < 33) {
    fail("PNG is truncated before the end of its header chunk");
  }
  const ihdrLength = buf.readUInt32BE(8);
  const ihdrType = buf.toString("ascii", 12, 16);
  if (ihdrType !== "IHDR" || ihdrLength < 13) {
    fail(`first PNG chunk is ${ihdrType}, expected a proper IHDR`);
  }
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  // A whole PNG ends with the empty IEND chunk; its type bytes sit 8
  // bytes before EOF (4 type + 4 crc). Missing IEND means the file was
  // cut short somewhere in the middle.
  const tailType = buf.toString("ascii", buf.length - 8, buf.length - 4);
  if (tailType !== "IEND") {
    fail("PNG has no IEND chunk at the end, so it is incomplete");
  }
  return { kind: "png", width, height, bytes: buf.length };
}

// JPEG layout: a stream of marker segments. Each starts with 0xFF and a
// marker byte; most carry a big-endian length that includes its own two
// bytes. The frame header (SOF0/SOF1/SOF2) holds precision, height, width.
// We walk segments until we find it, and require the EOI marker at the
// very end so a half-downloaded file cannot sneak through.
function readJpegInfo(buf: Buffer): ImageInfo {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) {
    fail("file is neither a PNG nor a JPEG");
  }
  if (buf[buf.length - 2] !== 0xff || buf[buf.length - 1] !== 0xd9) {
    fail("JPEG has no end-of-image marker, so it is incomplete");
  }
  const frameMarkers = new Set([0xc0, 0xc1, 0xc2]);
  let offset = 2;
  while (offset + 4 <= buf.length) {
    if (buf[offset] !== 0xff) {
      fail(`JPEG segment at byte ${offset} does not start with a marker`);
    }
    const marker = buf[offset + 1];
    // Standalone markers (restart codes, TEM) carry no length field.
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd9)) {
      offset += 2;
      continue;
    }
    const segmentLength = buf.readUInt16BE(offset + 2);
    if (segmentLength < 2 || offset + 2 + segmentLength > buf.length) {
      fail(`JPEG segment 0x${marker.toString(16)} overruns the file`);
    }
    if (frameMarkers.has(marker)) {
      const height = buf.readUInt16BE(offset + 5);
      const width = buf.readUInt16BE(offset + 7);
      return { kind: "jpeg", width, height, bytes: buf.length };
    }
    offset += 2 + segmentLength;
  }
  fail("JPEG contains no frame header, so its size is unknowable");
}

// Sniff the format from the leading bytes, then apply the brief's rules:
// whole file, at most 1 MiB, exactly 1024x1024.
function inspect(buf: Buffer): ImageInfo {
  if (buf.length === 0) {
    fail(`${SOURCE_NAME} is empty`);
  }
  if (buf.length > MAX_BYTES) {
    fail(
      `${SOURCE_NAME} is ${buf.length} bytes, over the ${MAX_BYTES}-byte cap`,
    );
  }
  const info = buf[0] === 0x89 ? readPngInfo(buf) : readJpegInfo(buf);
  if (info.width !== EXPECTED_WIDTH || info.height !== EXPECTED_HEIGHT) {
    fail(
      `image is ${info.width}x${info.height}, ` +
        `expected ${EXPECTED_WIDTH}x${EXPECTED_HEIGHT}`,
    );
  }
  return info;
}

function main(): void {
  const source = sourcePath();
  let size: number;
  try {
    size = statSync(source).size;
  } catch {
    fail(`cannot find ${SOURCE_NAME} next to main.ts`);
  }
  if (size > MAX_BYTES) {
    fail(`${SOURCE_NAME} is ${size} bytes, over the ${MAX_BYTES}-byte cap`);
  }

  const info = inspect(readFileSync(source));

  const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? "out");
  mkdirSync(outDir, { recursive: true });
  const destination = join(outDir, OUTPUT_NAME);
  copyFileSync(source, destination);

  console.log(
    `ok: ${info.kind} ${info.width}x${info.height}, ${info.bytes} bytes ` +
      `-> ${destination}`,
  );
}

main();
