// Reads and writes Valve's KeyValues text, the format of boss configs and .vmt materials.
// A node is { k: "key", v: "value" } or { k: "key", c: [child nodes] }.

export function parseKV(text) {
  let i = text.charCodeAt(0) === 0xfeff ? 1 : 0;
  let line = 1;

  function skip() {
    for (; i < text.length; i++) {
      const ch = text[i];
      if (ch === '\n') line++;
      else if (ch === '/' && text[i + 1] === '/') {
        while (i < text.length && text[i] !== '\n') i++;
        i--;
      } else if (ch === '/' && text[i + 1] === '*') {
        const end = text.indexOf('*/', i + 2);
        const stop = end < 0 ? text.length : end + 1;
        for (; i < stop; i++) if (text[i] === '\n') line++;
      } else if (!/\s/.test(ch)) return;
    }
  }

  function token() {
    if (text[i] === '"') {
      let out = '';
      for (i++; i < text.length && text[i] !== '"'; i++) {
        if (text[i] === '\n') line++;
        // Only \" is unescaped here. \n stays as typed, because the game reads it
        if (text[i] === '\\' && (text[i + 1] === '"' || text[i + 1] === '\\')) {
          if (text[i + 1] === '"') { out += '"'; i++; continue; }
          out += '\\\\'; i++; continue;
        }
        out += text[i];
      }
      i++;
      return out;
    }
    const start = i;
    while (i < text.length && !/[\s"{}]/.test(text[i])) i++;
    return text.slice(start, i);
  }

  function block(depth) {
    const nodes = [];
    for (;;) {
      skip();
      if (i >= text.length) {
        if (depth) throw new Error(`Line ${line}: a closing } is missing`);
        return nodes;
      }
      if (text[i] === '}') {
        if (!depth) throw new Error(`Line ${line}: there is a } too many`);
        i++;
        return nodes;
      }
      if (text[i] === '{') throw new Error(`Line ${line}: a { without a name in front of it`);
      const k = token();
      skip();
      if (text[i] === '{') {
        i++;
        nodes.push({ k, c: block(depth + 1) });
      } else if (i >= text.length || text[i] === '}') {
        throw new Error(`Line ${line}: "${k}" has no value`);
      } else {
        nodes.push({ k, v: token() });
        const cond = /^[ \t]*\[[^\]\n]*\]/.exec(text.slice(i, i + 80)); // [$WIN32] and the like
        if (cond) i += cond[0].length;
      }
    }
  }
  return block(0);
}

// SourceMod takes every \" for a quote inside the text, also after \\. So a text can't end with a \, and one before a quote becomes \\
const quote = s => '"' + String(s).replace(/\\+$/, '').replace(/(\\*)"/g, (_, slashes) => slashes + (slashes.length % 2 ? '\\' : '') + '\\"').replace(/\r?\n/g, ' ') + '"';

// A node may also be { comment: "text" } or { blank: true }, and may carry `note`, a comment behind the line.
export function writeKV(nodes, depth = 0) {
  const tab = '\t'.repeat(depth);
  const width = Math.max(0, ...nodes.filter(n => 'v' in n).map(n => quote(n.k).length));
  const tabs = Math.floor(width / 4) + 1;
  let out = '';
  for (const n of nodes) {
    if (n.blank) out += tab + '\n';
    else if (n.comment != null) out += `${tab}// ${n.comment}\n`;
    else {
      const note = n.note ? `\t// ${n.note}` : '';
      if (n.c) out += `${tab}${quote(n.k)}${note}\n${tab}{\n${writeKV(n.c, depth + 1)}${tab}}\n`;
      else out += tab + quote(n.k) + '\t'.repeat(Math.max(1, tabs - Math.floor(quote(n.k).length / 4))) + quote(n.v) + note + '\n';
    }
  }
  return out;
}

export const find = (nodes, key) => nodes?.find(n => n.k?.toLowerCase() === key.toLowerCase());
export const get = (nodes, key, fallback) => find(nodes, key)?.v ?? fallback;
