// Works out formulas such as "((760.8 + n) * (n - 1)) ^ 1.0341" the way FF2R does. n is the number of enemy players.
const functions = { sin: Math.sin, cos: Math.cos, tan: Math.tan, log: Math.log10, floor: Math.floor, round: Math.round, ceil: Math.ceil };

export function evaluate(text, n) {
  const tokens = String(text).toLowerCase().match(/\d*\.?\d+|[a-z]+|\S/g) ?? [];
  let i = 0;
  const chain = (next, ops) => () => {
    let v = next();
    while (tokens[i] in ops) v = ops[tokens[i++]](v, next());
    return v;
  };
  const factor = () => {
    const t = tokens[i++];
    if (t === '-') return -factor();
    if (t === '+') return Math.abs(factor());
    if (t === '(' || t === '[') {
      const v = add();
      if (tokens[i++] !== (t === '(' ? ')' : ']')) throw new Error('A bracket is missing');
      return v;
    }
    if (functions[t]) return functions[t](factor());
    if (t === 'pi') return Math.PI;
    if (t === 'e') return Math.E;
    if (/^[nx]$/.test(t)) return n;
    if (/^[\d.]/.test(t ?? '')) return parseFloat(t);
    throw new Error(t ? `"${t}" is not understood` : 'The formula is not finished');
  };
  const pow = chain(factor, { '^': Math.pow });
  const mul = chain(pow, { '*': (a, b) => a * b, '/': (a, b) => a / b });
  const add = chain(mul, { '+': (a, b) => a + b, '-': (a, b) => a - b });
  const v = add();
  if (i < tokens.length) throw new Error(`"${tokens[i]}" is in the wrong place`);
  return v;
}
