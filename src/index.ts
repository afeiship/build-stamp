import { existsSync, readFileSync } from 'node:fs';
import * as path from 'node:path';
import { buildStampComment, buildTime, FieldName, pickFields, StampFields } from './stamp';
import { GitInfo, readGitInfo } from './git-info';
import { computeBuildHash, stampHtmlFiles, walk } from './fs';

export interface StampOptions {
  /** 产物目录，相对 cwd 解析，默认 `dist`。 */
  dir?: string;
  /** 读取 package.json / 跑 git 的目录，默认 cwd。 */
  cwd?: string;
  /** 字段白名单，输出顺序固定。默认全部。 */
  fields?: FieldName[];
  /** 构建时间的时区，默认 Asia/Shanghai。 */
  timeZone?: string;
}

export interface StampResult {
  dir: string;
  fields: StampFields;
  buildHash: string;
  buildTime: string;
  git: GitInfo;
  htmlFiles: number;
  comment: string;
}

function readPkg(inCwd: string): { name?: string; version?: string } {
  try {
    const raw = JSON.parse(readFileSync(path.join(inCwd, 'package.json'), 'utf8'));
    return { name: raw.name, version: raw.version };
  } catch {
    return {};
  }
}

/** 给已构建好的静态站点打戳：每个 html 顶部注入一段构建信息注释。 */
export function stamp(inOptions: StampOptions = {}): StampResult {
  const { dir = 'dist', cwd = process.cwd(), fields, timeZone = 'Asia/Shanghai' } = inOptions;

  const outDir = path.resolve(cwd, dir);
  if (!existsSync(outDir)) {
    throw new Error(`[build-stamp] output dir not found: ${outDir}`);
  }

  const pkg = readPkg(cwd);
  const git = readGitInfo(process.env, cwd);
  const files = walk(outDir);
  const time = buildTime(new Date(), timeZone);
  const buildHash = computeBuildHash(files, `${pkg.name}:${pkg.version}:${time}`);

  const selected = pickFields(
    {
      name: pkg.name ?? null,
      version: pkg.version ?? null,
      build_time: time,
      build_hash: buildHash,
      git_commit: git.commit,
      git_branch: git.branch,
    },
    fields
  );

  const comment = buildStampComment(selected);
  const htmlFiles = stampHtmlFiles(files, comment);

  return { dir: outDir, fields: selected, buildHash, buildTime: time, git, htmlFiles, comment };
}

export { FIELD_ORDER } from './stamp';
export type { FieldName, StampFields } from './stamp';
export { buildStampComment, escapeCommentValue, fnv1a8, buildTime } from './stamp';
export { readGitInfo } from './git-info';
export { walk, computeBuildHash, injectHtmlStamp } from './fs';