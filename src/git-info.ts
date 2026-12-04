import { spawnSync } from 'node:child_process';

export type GitInfo = { commit: string | null; branch: string | null };

export interface GitLikeEnv {
  GITLAB_CI?: string;
  CI_COMMIT_SHORT_SHA?: string;
  CI_COMMIT_REF_NAME?: string;
  GITHUB_ACTIONS?: string;
  GITHUB_SHA?: string;
  GITHUB_REF_NAME?: string;
  GIT_COMMIT?: string;
  GIT_BRANCH?: string;
}

const short7 = (inValue?: string | null) => (inValue ? inValue.slice(0, 7) : null);

/** CI env 优先（GitLab / GitHub / 通用），否则退回本地 git。都拿不到就返回 null 字段。 */
export function readGitInfo(
  inEnv: GitLikeEnv = process.env as GitLikeEnv,
  inCwd: string = process.cwd()
): GitInfo {
  const inCi = Boolean(inEnv.GITLAB_CI || inEnv.GITHUB_ACTIONS);
  const ciCommit = inEnv.CI_COMMIT_SHORT_SHA || inEnv.GITHUB_SHA || inEnv.GIT_COMMIT;
  const ciBranch = inEnv.CI_COMMIT_REF_NAME || inEnv.GITHUB_REF_NAME || inEnv.GIT_BRANCH;

  if (inCi || ciCommit || ciBranch) {
    return {
      commit: short7(ciCommit),
      branch: ciBranch || null,
    };
  }

  return {
    commit: short7(runGit(['rev-parse', '--short=7', 'HEAD'], inCwd)),
    branch: runGit(['rev-parse', '--abbrev-ref', 'HEAD'], inCwd),
  };
}

function runGit(inArgs: string[], inCwd: string): string | null {
  try {
    const res = spawnSync('git', inArgs, { cwd: inCwd, encoding: 'utf8' });
    if (res.status !== 0 || !res.stdout) return null;
    return res.stdout.trim() || null;
  } catch {
    return null;
  }
}