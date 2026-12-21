import { compileExpr, ExprError } from "./expr";
const ev = (s, env = {}) => compileExpr(s, ["x", "n", "a"]).fn(env);

test("precedence", () => expect(ev("1+2*3")).toBe(7));
test("unary minus binds below ^", () => expect(ev("-x^2", { x: 3 })).toBe(-9));
test("^ is right-associative", () => expect(ev("2^3^2")).toBe(512));
test("exp(x) is not mangled", () => expect(ev("exp(x)", { x: 0 })).toBe(1));
test("sin(n)", () => expect(ev("sin(n)", { n: 0 })).toBe(0));
test("min/max", () => { expect(ev("max(x,0)", { x: -2 })).toBe(0); expect(ev("min(x,0)", { x: -2 })).toBe(-2); });
test("division by zero is non-finite, not an error", () => expect(Number.isFinite(ev("1/x", { x: 0 }))).toBe(false));
test.each(["alert(1)", "Math.sin(x)", "x.constructor", "foo", "constructor(1)", "x; 1", "sin(1,2)", "max(1)", "x".repeat(201)])(
    "rejects %s", (s) => expect(() => compileExpr(s)).toThrow(ExprError));