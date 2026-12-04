# build-stamp
> Stamp built static sites with version, time and git info.

[![version][version-image]][version-url]
[![license][license-image]][license-url]
[![size][size-image]][size-url]
[![download][download-image]][download-url]

构建完成后跑一次，给产物里每个 `.html` 顶部注入一段构建信息注释。不绑 bundler、不写插件、不碰构建流程——只吃一个已经建好的目录。

## installation
```shell
npm install @jswork/build-stamp
```

## usage
```js
// scripts/build-stamp.mjs
import { stamp } from '@jswork/build-stamp';

stamp({ dir: 'doc_build' });
```

`package.json` 里串到构建之后：

```json
{
  "scripts": {
    "doc:build": "rspress build && node scripts/build-stamp.mjs"
  }
}
```

注入结果（HTML 顶部）：

```
<!--
 * name: @jswork/react-phone-frame
 * version: 1.2.3
 * build_time: 2026-12-05 05:47:59
 * build_hash: 5babd82b
 * git_commit: 93de538
 * git_branch: main
-->
<!doctype html>
```

## options

| option | type | default | description |
|---|---|---|---|
| `dir` | `string` | `dist` | 产物目录，相对 `cwd` 解析 |
| `cwd` | `string` | `process.cwd()` | 读 `package.json`、跑 `git` 的目录 |
| `fields` | `string[]` | 全部 6 个 | 字段白名单，输出顺序仍然固定 |
| `timeZone` | `string` | `Asia/Shanghai` | `build_time` 使用的时区 |

返回值：

```ts
{
  dir: string;          // 解析后的绝对路径
  fields: StampFields;  // 实际写进注释的字段
  buildHash: string;    // 8 位构建指纹
  buildTime: string;    // YYYY-MM-DD HH:mm:ss
  git: { commit, branch };
  htmlFiles: number;    // 改写过的 html 数量
  comment: string;      // 注入的注释原文
}
```

## field sources

- `name` / `version`：`cwd/package.json`
- `build_time`：本地时间，`YYYY-MM-DD HH:mm:ss`
- `build_hash`：产物文件名里的 hash 段排序后聚合（8 位 FNV-1a）；没有带 hash 的文件时退回字段内容 hash
- `git_commit` / `git_branch`：CI env 优先（GitHub Actions / GitLab CI / 通用 `GIT_*`），否则本地 `git`；拿不到就不输出该行

`build_hash` 和 [`@jswork/vite-plugin-html-build-stamp`](https://github.com/afeiship/vite-plugin-html-build-stamp) 用的是同一套 FNV-1a 算法，同样的输入两边算出来一致。

## notes

- **幂等**：重复执行会先剥掉上一次的戳再写，不会叠加，可以安全地放进 watch / 重跑流程。
- **只改 html**：静态资源一个字节都不动，所以 `build_hash` 不会被自己的注入带偏。
- **字段缺失即省略**：没 git、没 `package.json` 都能跑，只是少几行。

## license
Code released under [the MIT license](https://github.com/afeiship/build-stamp/blob/main/LICENSE.txt).

[version-image]: https://img.shields.io/npm/v/@jswork/build-stamp
[version-url]: https://npmjs.org/package/@jswork/build-stamp
[license-image]: https://img.shields.io/npm/l/@jswork/build-stamp
[license-url]: https://github.com/afeiship/build-stamp/blob/main/LICENSE.txt
[size-image]: https://img.shields.io/bundlephobia/minzip/@jswork/build-stamp
[size-url]: https://bundlephobia.com/result?p=@jswork/build-stamp
[download-image]: https://img.shields.io/npm/dm/@jswork/build-stamp
[download-url]: https://npmjs.org/package/@jswork/build-stamp