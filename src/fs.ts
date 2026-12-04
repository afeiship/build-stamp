import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import * as path from 'node:path';
import { fnv1a8 } from './stamp';

/** 递归列出目录下所有文件。 */
export function walk(inDir: string): string[] {
  const result: string[] = [];
  for (const entry of readdirSync(inDir)) {
    const full = path.join(inDir, entry);
    if (statSync(full).isDirectory()) result.push(...walk(full));
    else result.push(full);
  }
  return result;
}

/** 从产物文件名里的 hash 段聚合构建指纹；没有带 hash 的文件时退回 fallback 内容 hash。 */
export function computeBuildHash(inFiles: string[], inFallback?: string): string {
  const segments = inFiles
    .map((file) => path.basename(file).match(/-([0-9a-f]{8,})\./)?.[1])
    .filter((segment): segment is string => Boolean(segment));

  if (segments.length) return fnv1a8(segments.sort().join('|'));
  return fnv1a8(inFallback || String(inFiles.length));
}

const STAMP_COMMENT_RE = /^<!--\n(?: \* .*\n)+-->\n/;

/** 幂等注入：先剥掉上一个构建戳，再写新的。 */
export function injectHtmlStamp(inHtml: string, inComment: string): string {
  const stripped = inHtml.replace(STAMP_COMMENT_RE, '');
  if (!inComment) return stripped;
  return `${inComment}\n${stripped}`;
}

/** 给所有 html 文件写戳，返回写入的文件数。 */
export function stampHtmlFiles(inFiles: string[], inComment: string): number {
  let count = 0;
  for (const file of inFiles) {
    if (!file.endsWith('.html')) continue;
    writeFileSync(file, injectHtmlStamp(readFileSync(file, 'utf8'), inComment));
    count += 1;
  }
  return count;
}