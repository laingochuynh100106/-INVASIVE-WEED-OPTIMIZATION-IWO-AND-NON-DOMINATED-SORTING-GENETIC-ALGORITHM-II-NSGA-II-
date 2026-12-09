// Bộ phân tích và tính toán biểu thức toán học an toàn (không dùng eval hay new Function)

type TokenType = 'NUMBER' | 'IDENT' | 'OP' | 'LPAREN' | 'RPAREN' | 'COMMA';

interface Token {
  type: TokenType;
  value: string;
  pos: number;
}

type ASTNode =
  | { kind: 'number'; value: number }
  | { kind: 'var'; index: number }
  | { kind: 'const'; value: number }
  | { kind: 'unary'; op: '+' | '-'; arg: ASTNode }
  | { kind: 'binary'; op: '+' | '-' | '*' | '/' | '^'; left: ASTNode; right: ASTNode }
  | { kind: 'call'; fn: string; args: ASTNode[] };

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  e: Math.E,
};

const FUNCTIONS: Record<string, { minArgs: number; maxArgs: number; fn: (...args: number[]) => number }> = {
  sin: { minArgs: 1, maxArgs: 1, fn: (a) => Math.sin(a) },
  cos: { minArgs: 1, maxArgs: 1, fn: (a) => Math.cos(a) },
  tan: { minArgs: 1, maxArgs: 1, fn: (a) => Math.tan(a) },
  sqrt: { minArgs: 1, maxArgs: 1, fn: (a) => (a < 0 ? Number.NaN : Math.sqrt(a)) },
  abs: { minArgs: 1, maxArgs: 1, fn: (a) => Math.abs(a) },
  exp: { minArgs: 1, maxArgs: 1, fn: (a) => Math.exp(a) },
  log: { minArgs: 1, maxArgs: 1, fn: (a) => (a <= 0 ? Number.NaN : Math.log(a)) },
  ln: { minArgs: 1, maxArgs: 1, fn: (a) => (a <= 0 ? Number.NaN : Math.log(a)) },
  log10: { minArgs: 1, maxArgs: 1, fn: (a) => (a <= 0 ? Number.NaN : Math.log10(a)) },
  floor: { minArgs: 1, maxArgs: 1, fn: (a) => Math.floor(a) },
  ceil: { minArgs: 1, maxArgs: 1, fn: (a) => Math.ceil(a) },
  round: { minArgs: 1, maxArgs: 1, fn: (a) => Math.round(a) },
  pow: { minArgs: 2, maxArgs: 2, fn: (a, b) => Math.pow(a, b) },
  min: { minArgs: 2, maxArgs: 8, fn: (...args) => Math.min(...args) },
  max: { minArgs: 2, maxArgs: 8, fn: (...args) => Math.max(...args) },
};

const BANNED_KEYWORDS = new Set([
  'window',
  'document',
  'global',
  'globalthis',
  'function',
  'return',
  'eval',
  'import',
  'require',
  'process',
  'fetch',
  'alert',
  'console',
  'this',
  'new',
  'class',
]);

export interface ParsedExpressionResult {
  valid: boolean;
  error?: string;
  usedVariables: string[];
  evaluate?: (x: number[]) => number;
}

function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      const start = i;
      let numStr = '';
      let dotCount = 0;
      while (i < input.length && /[0-9.]/.test(input[i])) {
        if (input[i] === '.') dotCount++;
        numStr += input[i];
        i++;
      }
      if (dotCount > 1 || numStr === '.') {
        throw new Error(`Số không hợp lệ "${numStr}" tại vị trí ${start + 1}.`);
      }
      // Hỗ trợ ký hiệu khoa học như 1e-3 hoặc 2.5e4
      if (i < input.length && (input[i] === 'e' || input[i] === 'E')) {
        const nextCh = input[i + 1];
        if (nextCh && (/[0-9]/.test(nextCh) || ((nextCh === '+' || nextCh === '-') && /[0-9]/.test(input[i + 2] || '')))) {
          numStr += input[i++];
          if (input[i] === '+' || input[i] === '-') numStr += input[i++];
          while (i < input.length && /[0-9]/.test(input[i])) {
            numStr += input[i++];
          }
        }
      }
      tokens.push({ type: 'NUMBER', value: numStr, pos: start });
      continue;
    }

    if (/[a-zA-Z_]/.test(ch)) {
      const start = i;
      let ident = '';
      while (i < input.length && /[a-zA-Z0-9_]/.test(input[i])) {
        ident += input[i];
        i++;
      }
      tokens.push({ type: 'IDENT', value: ident.toLowerCase(), pos: start });
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      tokens.push({ type: 'OP', value: ch, pos: i });
      i++;
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'LPAREN', value: '(', pos: i });
      i++;
      continue;
    }

    if (ch === ')') {
      tokens.push({ type: 'RPAREN', value: ')', pos: i });
      i++;
      continue;
    }

    if (ch === ',') {
      tokens.push({ type: 'COMMA', value: ',', pos: i });
      i++;
      continue;
    }

    throw new Error(`Ký tự không được phép "${ch}" tại vị trí ${i + 1}.`);
  }

  return tokens;
}

class Parser {
  private pos = 0;
  public usedVars = new Set<string>();

  constructor(private tokens: Token[], private numVariables: number) {}

  private peek(): Token | undefined {
    return this.tokens[this.pos];
  }

  private consume(): Token {
    const tok = this.tokens[this.pos];
    this.pos++;
    return tok;
  }

  parse(): ASTNode {
    const node = this.parseAddSub();
    if (this.pos < this.tokens.length) {
      const extra = this.tokens[this.pos];
      throw new Error(`Cú pháp dư thừa "${extra.value}" tại vị trí ${extra.pos + 1}.`);
    }
    return node;
  }

  private parseAddSub(): ASTNode {
    let left = this.parseMulDiv();
    while (this.peek()?.type === 'OP' && (this.peek()?.value === '+' || this.peek()?.value === '-')) {
      const op = this.consume().value as '+' | '-';
      const right = this.parseMulDiv();
      left = { kind: 'binary', op, left, right };
    }
    return left;
  }

  private parseMulDiv(): ASTNode {
    let left = this.parseUnary();
    while (this.peek()?.type === 'OP' && (this.peek()?.value === '*' || this.peek()?.value === '/')) {
      const op = this.consume().value as '*' | '/';
      const right = this.parseUnary();
      left = { kind: 'binary', op, left, right };
    }
    return left;
  }

  private parseUnary(): ASTNode {
    if (this.peek()?.type === 'OP' && (this.peek()?.value === '+' || this.peek()?.value === '-')) {
      const op = this.consume().value as '+' | '-';
      const arg = this.parseUnary();
      return { kind: 'unary', op, arg };
    }
    return this.parsePower();
  }

  private parsePower(): ASTNode {
    const base = this.parsePrimary();
    if (this.peek()?.type === 'OP' && this.peek()?.value === '^') {
      this.consume();
      const exp = this.parseUnary();
      return { kind: 'binary', op: '^', left: base, right: exp };
    }
    return base;
  }

  private parsePrimary(): ASTNode {
    const tok = this.peek();
    if (!tok) {
      throw new Error('Biểu thức bị thiếu toán hạng ở cuối công thức.');
    }

    if (tok.type === 'NUMBER') {
      this.consume();
      return { kind: 'number', value: Number(tok.value) };
    }

    if (tok.type === 'LPAREN') {
      this.consume();
      const inner = this.parseAddSub();
      const close = this.peek();
      if (!close || close.type !== 'RPAREN') {
        throw new Error('Thiếu dấu ngoặc đóng ")".');
      }
      this.consume();
      return inner;
    }

    if (tok.type === 'IDENT') {
      this.consume();
      const name = tok.value;

      if (BANNED_KEYWORDS.has(name)) {
        throw new Error(`Không cho phép sử dụng từ khóa "${name}" trong công thức toán học.`);
      }

      // Kiểm tra lời gọi hàm
      if (this.peek()?.type === 'LPAREN') {
        const fnMeta = FUNCTIONS[name];
        if (!fnMeta) {
          throw new Error(`Hàm "${name}" không được hỗ trợ.`);
        }
        this.consume(); // '('
        const args: ASTNode[] = [];
        if (this.peek()?.type !== 'RPAREN') {
          args.push(this.parseAddSub());
          while (this.peek()?.type === 'COMMA') {
            this.consume();
            args.push(this.parseAddSub());
          }
        }
        const close = this.peek();
        if (!close || close.type !== 'RPAREN') {
          throw new Error(`Thiếu dấu ngoặc đóng ")" cho hàm ${name}.`);
        }
        this.consume();

        if (args.length < fnMeta.minArgs || args.length > fnMeta.maxArgs) {
          throw new Error(
            `Hàm ${name} yêu cầu ${fnMeta.minArgs === fnMeta.maxArgs ? fnMeta.minArgs : `${fnMeta.minArgs}-${fnMeta.maxArgs}`} tham số.`
          );
        }
        return { kind: 'call', fn: name, args };
      }

      // Kiểm tra hằng số pi, e
      if (name in CONSTANTS) {
        return { kind: 'const', value: CONSTANTS[name] };
      }

      // Kiểm tra biến quyết định dạng x1, x2, ...
      const varMatch = /^x([1-9][0-9]*)$/.exec(name);
      if (varMatch) {
        const idx = Number(varMatch[1]);
        if (idx < 1 || idx > this.numVariables) {
          throw new Error(`Biến "${name}" vượt quá số biến quyết định đã cấu hình (${this.numVariables}).`);
        }
        this.usedVars.add(name);
        return { kind: 'var', index: idx - 1 };
      }

      throw new Error(`Ký hiệu không xác định "${name}". Hãy dùng biến dạng x1, x2,... hoặc các hàm toán học chuẩn.`);
    }

    throw new Error(`Không mong đợi "${tok.value}" tại vị trí ${tok.pos + 1}.`);
  }
}

function evalAST(node: ASTNode, x: number[]): number {
  switch (node.kind) {
    case 'number':
    case 'const':
      return node.value;
    case 'var':
      return x[node.index] ?? 0;
    case 'unary': {
      const val = evalAST(node.arg, x);
      return node.op === '-' ? -val : val;
    }
    case 'binary': {
      const l = evalAST(node.left, x);
      const r = evalAST(node.right, x);
      switch (node.op) {
        case '+':
          return l + r;
        case '-':
          return l - r;
        case '*':
          return l * r;
        case '/':
          return r === 0 ? (l >= 0 ? 1e9 : -1e9) : l / r;
        case '^':
          return Math.pow(l, r);
      }
    }
    case 'call': {
      const fnMeta = FUNCTIONS[node.fn];
      const evaluatedArgs = node.args.map((a) => evalAST(a, x));
      return fnMeta.fn(...evaluatedArgs);
    }
  }
}

/**
 * Phân tích và biên dịch công thức toán học một cách an toàn
 */
export function parseSafeMathExpression(formula: string, numVariables: number): ParsedExpressionResult {
  const trimmed = formula.trim();
  if (!trimmed) {
    return { valid: false, error: 'Công thức hàm mục tiêu không được để trống.', usedVariables: [] };
  }

  try {
    const tokens = tokenize(trimmed);
    if (tokens.length === 0) {
      return { valid: false, error: 'Công thức không chứa biểu thức hợp lệ.', usedVariables: [] };
    }
    const parser = new Parser(tokens, numVariables);
    const ast = parser.parse();

    const evaluate = (x: number[]): number => {
      const val = evalAST(ast, x);
      if (!Number.isFinite(val)) {
        return 1e9;
      }
      return val;
    };

    return {
      valid: true,
      usedVariables: Array.from(parser.usedVars),
      evaluate,
    };
  } catch (err) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : 'Công thức không hợp lệ.',
      usedVariables: [],
    };
  }
}
