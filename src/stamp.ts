/** 构建戳里所有可能的字段，顺序即输出顺序。 */
export const FIELD_ORDER = [
  'name',
  'version',
  'build_time',
  'build_hash',
  'git_commit',
  'git_branch',
] as const;

export type FieldName = (typeof FIELD_ORDER)[number];

export type StampFields = Partial<Record<FieldName, string | null | undefined>>;

/** 去掉会破坏 HTML 注释的序列：`--`、`<`、`>`、换行。 */
export function escapeCommentValue(inValue: string): string {
  return String(inValue)
    .replace(/--+/g, '-')
    .replace(/[<>]/g, '')
    .replace(/[\r\n]+/g, '_');
}

/** 8 位 FNV-1a 哈希，十六进制。和 @jswork/vite-plugin-html-build-stamp 同一套算法，两边戳可对齐。 */
export function fnv1a8(inInput: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < inInput.length; i++) {
    hash ^= inInput.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/** 构建时间，固定 Asia/Shanghai；sv-SE 天然是 YYYY-MM-DD HH:mm:ss，省掉手动补零。 */
export function buildTime(inDate: Date = new Date(), inTimeZone = 'Asia/Shanghai'): string {
  return inDate.toLocaleString('sv-SE', { timeZone: inTimeZone });
}

/** 拼多行注释；没有任何字段留下时返回空串。 */
export function buildStampComment(inFields: StampFields): string {
  const lines = FIELD_ORDER.filter((name) => {
    const value = inFields[name];
    return value != null && String(value) !== '';
  }).map((name) => ` * ${name}: ${escapeCommentValue(String(inFields[name]))}`);

  if (!lines.length) return '';
  return ['<!--', ...lines, '-->'].join('\n');
}

/** 按白名单+固定顺序整理字段，空值直接丢掉。 */
export function pickFields(inFields: StampFields, inFieldsWhitelist?: readonly FieldName[]): StampFields {
  const whitelist = inFieldsWhitelist?.length ? inFieldsWhitelist : FIELD_ORDER;
  const result: StampFields = {};
  for (const name of FIELD_ORDER) {
    if (!whitelist.includes(name)) continue;
    const value = inFields[name];
    if (value != null && String(value) !== '') result[name] = String(value);
  }
  return result;
}