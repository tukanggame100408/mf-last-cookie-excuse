/**
 * make.fun — "Last Cookie Excuse: A One-Line Confession"
 *
 * Writes the fixed confession line to /output/entry.txt.
 * The scorer reads that path: UTF-8, 1..120 chars, not only whitespace.
 */

import {
  mkdirSync,
  readFileSync,
  renameSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { dirname, resolve } from "node:path";

/** The confession. Fixed by the competition rules — do not reword. */
const ENTRY_TEXT =
  "The cookie was alone and afraid, and I could not leave it in the dark with only its crumbs for company.";

const OUTPUT_PATH = resolve("/output/entry.txt");
const TMP_PATH = `${OUTPUT_PATH}.tmp`;

const MIN_CHARS = 1;
const MAX_CHARS = 120;

function fail(message: string): never {
  process.stderr.write(`entry-writer: ${message}\n`);
  process.exit(1);
}

function main(): void {
  const charCount = [...ENTRY_TEXT].length;

  if (charCount < MIN_CHARS || charCount > MAX_CHARS) {
    fail(`entry text is ${charCount} chars, expected ${MIN_CHARS}..${MAX_CHARS}`);
  }

  if (ENTRY_TEXT.trim().length === 0) {
    fail("entry text is whitespace-only");
  }

  // 0o755 so a non-root scorer can still read the entry; recursive for the
  // case where /output does not exist yet in a fresh sandbox.
  mkdirSync(dirname(OUTPUT_PATH), { recursive: true, mode: 0o755 });

  // Write to a sibling temp file first, then rename into place so the scorer
  // never observes a half-written entry if the process dies mid-write.
  writeFileSync(TMP_PATH, ENTRY_TEXT, { encoding: "utf8" });

  try {
    renameSync(TMP_PATH, OUTPUT_PATH);
  } catch (error) {
    try {
      unlinkSync(TMP_PATH);
    } catch {
      /* temp file already gone */
    }
    fail(`could not move temp file into place: ${(error as Error).message}`);
  }

  const written = statSync(OUTPUT_PATH);
  const expectedBytes = Buffer.byteLength(ENTRY_TEXT, "utf8");

  if (!written.isFile()) {
    fail(`${OUTPUT_PATH} is not a regular file`);
  }

  if (written.size !== expectedBytes) {
    fail(`size mismatch: ${written.size} bytes on disk, ${expectedBytes} expected`);
  }

  const readBack = readFileSync(OUTPUT_PATH, "utf8");
  if (readBack !== ENTRY_TEXT) {
    fail("content mismatch: file on disk differs from ENTRY_TEXT");
  }

  process.stdout.write(
    `wrote ${written.size} bytes (${charCount} chars) to ${OUTPUT_PATH}\n`,
  );
  process.stdout.write(`${ENTRY_TEXT}\n`);
}

main();
