import { describe, expect, test } from 'bun:test';
import { buildStampComment, escapeCommentValue, fnv1a8, pickFields, FIELD_ORDER } from '../src/stamp';

describe('fnv1a8', () => {
  test('稳定且定长', () => {
    expect(fnv1a8('hello')).toBe(fnv1a8('hello'));
    expect(fnv1a8('hello')).toMatch(/^[0-9a-f]{8}$/);
    expect(fnv1a8('hello')).not.toBe(fnv1a8('hellp'));
  });
});

describe('escapeCommentValue', () => {
  test('剥掉 -- / < > 和换行', () => {
    expect(escapeCommentValue('a--b< c>d\ne')).toBe('a-b cd_e');
  });
});

describe('buildStampComment', () => {
  test('按固定顺序输出，空值跳过', () => {
    const comment = buildStampComment({
      git_branch: 'main',
      name: 'pkg',
      build_hash: 'deadbeef',
      version: null,
    });
    expect(comment.split('\n')[0]).toBe('<!--');
    expect(comment).toContain(' * name: pkg');
    expect(comment).toContain(' * build_hash: deadbeef');
    expect(comment).toContain(' * git_branch: main');
    expect(comment).not.toContain('version');
    expect(comment.trim().endsWith('-->')).toBe(true);
  });

  test('全空返回空串', () => {
    expect(buildStampComment({ name: null, version: undefined })).toBe('');
  });
});

describe('pickFields', () => {
  test('白名单过滤但仍按 FIELD_ORDER 排序', () => {
    const picked = pickFields(
      { git_branch: 'main', name: 'pkg', version: '1.0.0', build_hash: 'abc' },
      ['build_hash', 'name']
    );
    expect(Object.keys(picked)).toEqual(['name', 'build_hash']);
  });

  test('不传白名单就是全量顺序', () => {
    const picked = pickFields({ build_hash: 'abc', name: 'pkg' });
    expect(Object.keys(picked)).toEqual(FIELD_ORDER.filter((key) => key === 'name' || key === 'build_hash'));
  });
});