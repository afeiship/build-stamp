import { describe, expect, test } from 'bun:test';
import { readGitInfo } from '../src/git-info';

describe('readGitInfo', () => {
  test('GitHub Actions env 优先，commit 截 7 位', () => {
    const info = readGitInfo(
      { GITHUB_ACTIONS: 'true', GITHUB_SHA: 'abcdef1234567890', GITHUB_REF_NAME: 'main' },
      '/nonexistent'
    );
    expect(info).toEqual({ commit: 'abcdef1', branch: 'main' });
  });

  test('GitLab CI env', () => {
    const info = readGitInfo(
      { GITLAB_CI: 'true', CI_COMMIT_SHORT_SHA: '1234567', CI_COMMIT_REF_NAME: 'feat/x' },
      '/nonexistent'
    );
    expect(info).toEqual({ commit: '1234567', branch: 'feat/x' });
  });

  test('通用 env 也能用', () => {
    const info = readGitInfo({ GIT_COMMIT: 'fedcba9876', GIT_BRANCH: 'dev' }, '/nonexistent');
    expect(info).toEqual({ commit: 'fedcba9', branch: 'dev' });
  });

  test('什么都没有时返回 null 字段，不抛错', () => {
    const info = readGitInfo({}, '/nonexistent');
    expect(info).toEqual({ commit: null, branch: null });
  });
});