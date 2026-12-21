import React, { useState, useMemo } from "react";
import { Slider } from "../components/ui/slider";
import { compileExpr } from "../lib/expr";

const AXIS = "#64748B";
const LINE = "#3B82F6";
const ACCENT = "#F59E0B";

function Unrenderable({ expr, reason }) {
    return (
        <div className="text-sm text-[#F59E0B]" data-testid="viz-unrenderable">
            Formule non affichable : <span className="font-mono">{expr}</span> ({reason})
        </div>
    );
}

export function FunctionPlot({ expr = "x^2", tangent = false }) {
    const [a, setA] = useState(1);
    const [tan, setTan] = useState(1);
    const compiled = useMemo(() => {
        try { return compileExpr(expr, ["x", "a"]); } catch (e) { return { error: e.message }; }
    }, [expr]);
    if (compiled.error) return <Unrenderable expr={expr} reason={compiled.error} />;

    const W = 480, H = 300, R = 5;
    const f = (x) => compiled.fn({ x, a });
    const sx = (x) => (x + R) * (W / (2 * R));
    const sy = (y) => H / 2 - y * (H / (2 * R));
    const pts = [];
    for (let x = -R; x <= R; x += 0.1) {
        const y = f(x);
        if (isFinite(y) && Math.abs(y) < 50) pts.push(`${sx(x)},${sy(y)}`);
    }
    const tanEls = [];
    if (tangent) {
        const h = 0.001;
        const slope = (f(tan + h) - f(tan - h)) / (2 * h);
        const y0 = f(tan);
        const tanY = (x) => y0 + slope * (x - tan);
        tanEls.push(
            <line key="t" x1={sx(-R)} y1={sy(tanY(-R))} x2={sx(R)} y2={sy(tanY(R))} stroke={ACCENT} strokeWidth="2" strokeDasharray="5 3" />,
            <circle key="p" cx={sx(tan)} cy={sy(y0)} r="5" fill={ACCENT} />
        );
    }
    return (
        <div className="space-y-4">
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full rounded-md math-grid bg-[#0B0F19]">
                <line x1="0" y1={H / 2} x2={W} y2={H / 2} stroke={AXIS} strokeWidth="1" />
                <line x1={W / 2} y1="0" x2={W / 2} y2={H} stroke={AXIS} strokeWidth="1" />
                <polyline points={pts.join(" ")} fill="none" stroke={LINE} strokeWidth="2.5" />
                {tanEls}
            </svg>
            <div className="text-sm text-[#94A3B8] font-mono">f(x) = {expr}</div>
            {compiled.vars.has("a") && (
                <div className="flex items-center gap-4">
                    <span className="text-sm text-[#94A3B8]">paramètre a = {a.toFixed(1)}</span>
                    <Slider data-testid="viz-param-slider" value={[a]} min={-3} max={3} step={0.1} onValueChange={(v) => setA(v[0])} className="w-48" />
                </div>
            )}
            {tangent && (
                <div className="flex items-center gap-4">
                    <span className="text-sm text-[#94A3B8]">point tangent x = {tan.toFixed(1)}</span>
                    <Slider data-testid="viz-tangent-slider" value={[tan]} min={-4} max={4} step={0.1} onValueChange={(v) => setTan(v[0])} className="w-48" />
                </div>
            )}
        </div>
    );
}

export function SequencePlot({ expr = "1/n" }) {
    const W = 480, H = 300;
    const compiled = useMemo(() => {
        try { return compileExpr(expr, ["n"]); } catch (e) { return { error: e.message }; }
    }, [expr]);
    if (compiled.error) return <Unrenderable expr={expr} reason={compiled.error} />;
    const N = 20;
    const vals = Array.from({ length: N }, (_, i) => compiled.fn({ n: i + 1 })).filter(isFinite);
    const maxV = Math.max(...vals.map(Math.abs), 1);
    const sx = (n) => 40 + (n / N) * (W - 60);
    const sy = (y) => H / 2 - (y / maxV) * (H / 2 - 20);
    return (
        <div className="space-y-3">
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full rounded-md math-grid bg-[#0B0F19]">
                <line x1="40" y1={H / 2} x2={W - 20} y2={H / 2} stroke={AXIS} />
                <line x1="40" y1="10" x2="40" y2={H - 10} stroke={AXIS} />
                {vals.map((y, i) => (
                    <g key={i}>
                        <line x1={sx(i + 1)} y1={H / 2} x2={sx(i + 1)} y2={sy(y)} stroke="rgba(59,130,246,0.3)" />
                        <circle cx={sx(i + 1)} cy={sy(y)} r="4" fill={LINE} />
                    </g>
                ))}
            </svg>
            <div className="text-sm text-[#94A3B8] font-mono">uₙ = {expr}</div>
        </div>
    );
}

export function LinearTransform() {
  const [m, setM] = useState([1, 0.5, 0, 1]);
  const W = 340, H = 340, R = 4;
  const sx = (x) => W / 2 + x * (W / (2 * R));
  const sy = (y) => H / 2 - y * (H / (2 * R));
  const T = (x, y) => [m[0] * x + m[1] * y, m[2] * x + m[3] * y];
  const grid = [];
  for (let i = -R; i <= R; i++) {
    const [ax, ay] = T(i, -R), [bx, by] = T(i, R);
    const [cx, cy] = T(-R, i), [dx, dy] = T(R, i);
    grid.push(<line key={`v${i}`} x1={sx(ax)} y1={sy(ay)} x2={sx(bx)} y2={sy(by)} stroke="rgba(59,130,246,0.25)" />);
    grid.push(<line key={`h${i}`} x1={sx(cx)} y1={sy(cy)} x2={sx(dx)} y2={sy(dy)} stroke="rgba(59,130,246,0.25)" />);
  }
  const e1 = T(1, 0), e2 = T(0, 1);
  const labels = ["a", "b", "c", "d"];
  return (
    <div className="space-y-4">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-sm rounded-md bg-[#0B0F19]">
        {grid}
        <line x1={sx(0)} y1={sy(0)} x2={sx(e1[0])} y2={sy(e1[1])} stroke={ACCENT} strokeWidth="3" markerEnd="url(#ar)" />
        <line x1={sx(0)} y1={sy(0)} x2={sx(e2[0])} y2={sy(e2[1])} stroke="#10B981" strokeWidth="3" markerEnd="url(#ar)" />
        <defs><marker id="ar" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#fff" /></marker></defs>
      </svg>
      <div className="grid grid-cols-2 gap-3 max-w-xs">
        {m.map((v, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="text-sm text-[#94A3B8] font-mono w-4">{labels[i]}</span>
            <Slider data-testid={`matrix-${labels[i]}`} value={[v]} min={-2} max={2} step={0.1} onValueChange={(nv) => { const c = [...m]; c[i] = nv[0]; setM(c); }} />
            <span className="text-xs font-mono w-8">{v.toFixed(1)}</span>
          </div>
        ))}
      </div>
      <div className="text-sm text-[#94A3B8] font-mono">M = [[{m[0].toFixed(1)}, {m[1].toFixed(1)}], [{m[2].toFixed(1)}, {m[3].toFixed(1)}]]</div>
    </div>
  );
}

export function SetsViz() {
  return (
    <svg viewBox="0 0 400 240" className="w-full max-w-md rounded-md bg-[#0B0F19]">
      <defs>
        <clipPath id="cA"><circle cx="160" cy="120" r="80" /></clipPath>
      </defs>
      <circle cx="240" cy="120" r="80" fill="rgba(16,185,129,0.15)" stroke="#10B981" />
      <circle cx="160" cy="120" r="80" fill="rgba(59,130,246,0.15)" stroke="#3B82F6" />
      <g clipPath="url(#cA)"><circle cx="240" cy="120" r="80" fill="rgba(245,158,11,0.35)" /></g>
      <text x="110" y="125" fill="#3B82F6" className="font-mono" fontSize="20">A</text>
      <text x="285" y="125" fill="#10B981" className="font-mono" fontSize="20">B</text>
      <text x="185" y="125" fill="#F59E0B" className="font-mono" fontSize="14">A∩B</text>
    </svg>
  );
}

export function TruthTable() {
  const rows = [
    ["V", "V", "V"], ["V", "F", "F"], ["F", "V", "V"], ["F", "F", "V"],
  ];
  return (
    <table className="w-full max-w-sm text-center font-mono text-sm border border-white/10 rounded-md overflow-hidden">
      <thead className="bg-[#1E293B]">
        <tr>{["P", "Q", "P ⟹ Q"].map((h) => <th key={h} className="p-3 border border-white/10">{h}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>
            {r.map((c, j) => (
              <td key={j} className={`p-3 border border-white/10 ${j === 2 ? (c === "V" ? "text-[#10B981]" : "text-[#EF4444]") : "text-[#94A3B8]"}`}>{c}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function MathViz({ viz }) {
  if (!viz || viz.type === "none") return null;
  const map = {
    function: <FunctionPlot expr={viz.default || "x^2"} tangent={!!viz.tangent} />,
    sequence: <SequencePlot expr={viz.default || "1/n"} />,
    "linear-transform": <LinearTransform />,
    sets: <SetsViz />,
    "truth-table": <TruthTable />,
  };
  return (
    <div className="card-surface p-6" data-testid="math-viz">
      {viz.title && <h4 className="text-lg mb-4 text-[#F8FAFC]">{viz.title}</h4>}
      {map[viz.type] || null}
    </div>
  );
}
