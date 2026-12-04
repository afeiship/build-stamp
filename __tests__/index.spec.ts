import { afterEach, describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { stamp } from '../src/index';

const dirs: string[] = [];

const fixture = (inFiles: Record<string, string> = {}): string => {
  const root = mkdtempSync(path.join(tmpdir(), 'build-stamp-'));
  dirs.push(root);

  const defaults: Record<string, string> = {
    'package.json': JSON.stringify({ name: '@jswork/demo', version: '1.2.3' }),
    'dist/index.html': '<!doctype html>\n<html><body>home</body></html>\n',
    'dist/sub/about.html': '<!doctype html>\n<html><body>about</body></html>\n',
    'dist/assets/app-abcdef12.js': 'console.log(1);\n',
    'dist/assets/style-12345678.css': 'a{color:red}\n',
  };

  for (const [file, content] of Object.entries({ ...defaults, ...inFiles })) {
    const full = path.join(root, file);
    mkdirSync(path.dirname(full), { recursive: true });
    writeFileSync(full, content);
  }

  return root;
};

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('stamp', () => {
  test('给每个 html 顶部注入注释，字段来自 package.json', () => {
    const root = fixture();
    const result = stamp({ dir: 'dist', cwd: root });

    expect(result.htmlFiles).toBe(2);
    expect(result.fields.name).toBe('@jswork/demo');
    expect(result.fields.version).toBe('1.2.3');
    expect(result.buildHash).toMatch(/^[0-9a-f]{8}$/);

    const html = readFileSync(path.join(root, 'dist/index.html'), 'utf8');
    expect(html.startsWith('<!--\n')).toBe(true);
    expect(html).toContain(` * build_hash: ${result.buildHash}`);
    expect(html).toContain(' * name: @jswork/demo');
    expect(html.endsWith('<!doctype html>\n<html><body>home</body></html>\n')).toBe(true);
  });

  test('构建指纹只随产物文件名变化，重复执行稳定', () => {
    const root = fixture();
    const first = stamp({ dir: 'dist', cwd: root });
    const second = stamp({ dir: 'dist', cwd: root });
    expect(second.buildHash).toBe(first.buildHash);

    writeFileSync(path.join(root, 'dist/assets/app-99999999.js'), 'console.log(2);\n');
    const third = stamp({ dir: 'dist', cwd: root });
    expect(third.buildHash).not.toBe(first.buildHash);
  });

  test('重复执行幂等，只留一个戳', () => {
    const root = fixture();
    stamp({ dir: 'dist', cwd: root });
    stamp({ dir: 'dist', cwd: root });
    stamp({ dir: 'dist', cwd: root });

    const html = readFileSync(path.join(root, 'dist/index.html'), 'utf8');
    expect(html.match(/build_hash/g)?.length).toBe(1);
    expect(html.match(/<!--/g)?.length).toBe(1);
  });

  test('fields 白名单生效', () => {
    const root = fixture();
    stamp({ dir: 'dist', cwd: root, fields: ['build_hash'] });
    const html = readFileSync(path.join(root, 'dist/index.html'), 'utf8');
    expect(html).toContain(' * build_hash: ');
    expect(html).not.toContain(' * name: ');
  });

  test('产物目录不存在时报错', () => {
    const root = fixture();
    expect(() => stamp({ dir: 'nope', cwd: root })).toThrow('output dir not found');
  });

  test('没有 package.json 时依然能打戳，只是少字段', () => {
    const root = fixture({ 'package.json': 'not-json' });
    const result = stamp({ dir: 'dist', cwd: root });
    expect(result.fields.name).toBeUndefined();
    expect(result.comment).toContain(' * build_hash: ');
  });
});