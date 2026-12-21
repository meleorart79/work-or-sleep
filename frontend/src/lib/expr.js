const MAX_LEN = 200;
const FUNCS = {
    sin: [Math.sin, 1], cos: [Math.cos, 1], tan: [Math.tan, 1], exp: [Math.exp, 1],
    ln: [Math.log, 1], log: [Math.log, 1], sqrt: [Math.sqrt, 1], abs: [Math.abs, 1],
    min: [Math.min, 2], max: [Math.max, 2],
};
const CONSTS = { pi: Math.PI, e: Math.E };
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

export class ExprError extends Error { }

function tokenize(src) {
    if (typeof src !== "string" || !src.length || src.length > MAX_LEN) throw new ExprError("expression invalide");
    const out = [];
    let i = 0;
    while (i < src.length) {
        const c = src[i];
        if (c === " ") { i++; continue; }
        let m;
        if ((m = /^\d+(\.\d+)?/.exec(src.slice(i)))) { out.push({ t: "num", v: parseFloat(m[0]) }); i += m[0].length; }
        else if ((m = /^[A-Za-z]+/.exec(src.slice(i)))) { out.push({ t: "id", v: m[0].toLowerCase() }); i += m[0].length; }
        else if ("+-*/^(),".includes(c)) { out.push({ t: c }); i++; }
        else throw new ExprError(`caractère non autorisé : ${c}`);
    }
    return out;
}

export function compileExpr(src, vars = ["x"]) {
    const toks = tokenize(src);
    const used = new Set();
    let p = 0;
    const peek = () => (p < toks.length ? toks[p].t : null);
    const take = (t) => { if (peek() !== t) throw new ExprError(`« ${t} » attendu`); return toks[p++]; };

    function expr() {
        let left = term();
        while (peek() === "+" || peek() === "-") {
            const op = toks[p++].t, a = left, b = term();
            left = op === "+" ? (e) => a(e) + b(e) : (e) => a(e) - b(e);
        }
        return left;
    }
    function term() {
        let left = unary();
        while (peek() === "*" || peek() === "/") {
            const op = toks[p++].t, a = left, b = unary();
            left = op === "*" ? (e) => a(e) * b(e) : (e) => a(e) / b(e);
        }
        return left;
    }
    function unary() {
        if (peek() === "-") { p++; const a = unary(); return (e) => -a(e); }
        if (peek() === "+") { p++; return unary(); }
        return power();
    }
    function power() {
        const base = primary();
        if (peek() === "^") { p++; const ex = unary(); return (e) => Math.pow(base(e), ex(e)); }
        return base;
    }
    function primary() {
        const tok = toks[p];
        if (!tok) throw new ExprError("expression incomplète");
        if (tok.t === "num") { p++; const v = tok.v; return () => v; }
        if (tok.t === "(") { p++; const inner = expr(); take(")"); return inner; }
        if (tok.t === "id") {
            p++;
            if (peek() === "(") {
                if (!has(FUNCS, tok.v)) throw new ExprError(`fonction inconnue : ${tok.v}`);
                const [fn, arity] = FUNCS[tok.v];
                p++;
                const args = [];
                if (peek() !== ")") { args.push(expr()); while (peek() === ",") { p++; args.push(expr()); } }
                take(")");
                if (args.length !== arity) throw new ExprError(`${tok.v} attend ${arity} argument(s)`);
                return (e) => fn(...args.map((g) => g(e)));
            }
            if (has(CONSTS, tok.v)) { const v = CONSTS[tok.v]; return () => v; }
            if (vars.includes(tok.v)) { used.add(tok.v); const name = tok.v; return (e) => e[name]; }
            throw new ExprError(`identifiant inconnu : ${tok.v}`);
        }
        throw new ExprError(`symbole inattendu : ${tok.t}`);
    }

    const root = expr();
    if (p !== toks.length) throw new ExprError("expression invalide");
    return { fn: root, vars: used };
}