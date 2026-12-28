"use client";

import { useMemo } from "react";
import { formatEth } from "@/lib/format";

type Color = "primary" | "secondary";

type Props = {
  /** Threshold in wei, drawn as the "100%" point of the curve. */
  thresholdWei: bigint;
  /** Current accumulated in wei. */
  accumulatedWei: bigint;
  /** "small" = many sawtooth cycles; "large" = single sigmoid cycle. */
  shape: "small" | "large";
  color: Color;
  /** Number of past cycles to plot before the current one (small only). */
  pastCycles?: number;
  /** Number of recent BNB distributions per past cycle (small only). */
  pastCycleAmounts?: number[];
  /** Tick labels for the X-axis. */
  xTicks?: string[];
  className?: string;
};

/**
 * SVG accumulation chart inspired by sat0.org-style supply curves.
 *
 * Two shapes:
 *  - "small": a sawtooth — accumulation rises smoothly to the threshold,
 *    drops to zero on distribution, repeats. Past cycles are dim, the
 *    current (rightmost) cycle is highlighted with a marker at the present.
 *  - "large": a single sigmoid from 0 to threshold over a long window,
 *    with a marker at the present position. Recent rounds are shown as
 *    discrete column markers below the curve.
 */
export function CurveChart({
  thresholdWei,
  accumulatedWei,
  shape,
  color,
  pastCycles = 4,
  pastCycleAmounts,
  xTicks,
  className = "",
}: Props) {
  // Geometry
  const W = 760;
  const H = 220;
  const PAD_L = 38;
  const PAD_R = 12;
  const PAD_T = 18;
  const PAD_B = 28;

  const innerW = W - PAD_L - PAD_R;
  const innerH = H - PAD_T - PAD_B;

  // SmallCurve = light BNB yellow (#F7D24B); LargeCurve = BNB Yellow (#F0B90B)
  const stroke = color === "primary" ? "#F7D24B" : "#F0B90B";
  const strokeFaint = color === "primary" ? "rgba(247,210,75,0.35)" : "rgba(240,185,11,0.35)";
  const fillGrad = color === "primary" ? "fillSmallYellow" : "fillLargeYellow";
  const fillGradStops =
    color === "primary"
      ? ["rgba(247,210,75,0.24)", "rgba(247,210,75,0)"]
      : ["rgba(240,185,11,0.30)", "rgba(240,185,11,0)"];

  // Convert wei → 0..1 normalized
  const accF = Number(accumulatedWei) / Number(thresholdWei);
  const accClamped = Math.max(0, Math.min(1, accF));

  // ── Build path for each shape ───────────────────────────────────────────
  const { mainPath, fillPath, ghostPaths, markerX, markerY } = useMemo(() => {
    if (shape === "small") {
      // Sawtooth: pastCycles + 1 cycles. Each cycle width = innerW / (pastCycles + 1).
      const cycles = pastCycles + 1;
      const cellW = innerW / cycles;
      // Build per-cycle curve: gentle exponential rise from 0 to threshold
      const samples = 24;

      const buildCycle = (originX: number, peakAt = 1): Array<[number, number]> => {
        const pts: Array<[number, number]> = [];
        for (let i = 0; i <= samples; i++) {
          const t = i / samples;
          // ease-out: faster early, plateau near top — mirrors realistic accumulation
          const y = 1 - Math.pow(1 - t, 2.4);
          const xRel = t;
          pts.push([originX + xRel * cellW, (1 - y * peakAt) * innerH]);
        }
        return pts;
      };

      const allCyclePoints: Array<Array<[number, number]>> = [];
      for (let c = 0; c < cycles; c++) {
        const originX = PAD_L + c * cellW;
        const peak = c === cycles - 1 ? accClamped : 1;
        allCyclePoints.push(buildCycle(originX, peak));
      }

      // Main path = full set, with cycles connected by a vertical drop on distribution
      let mainPath = "";
      const lastIdx = cycles - 1;
      const lastPts = allCyclePoints[lastIdx]!;
      const main = lastPts.map((p, i) => (i === 0 ? `M ${p[0]} ${PAD_T + p[1]}` : `L ${p[0]} ${PAD_T + p[1]}`)).join(" ");
      mainPath = main;

      // Fill below the current cycle curve
      const curStart = lastPts[0]!;
      const curEnd = lastPts[lastPts.length - 1]!;
      const fillPath =
        `M ${curStart[0]} ${PAD_T + innerH} ` +
        lastPts.map((p) => `L ${p[0]} ${PAD_T + p[1]}`).join(" ") +
        ` L ${curEnd[0]} ${PAD_T + innerH} Z`;

      // Ghost paths for past cycles
      const ghostPaths = allCyclePoints.slice(0, -1).map((pts) => {
        const d = pts.map((p, i) => (i === 0 ? `M ${p[0]} ${PAD_T + p[1]}` : `L ${p[0]} ${PAD_T + p[1]}`)).join(" ");
        return d;
      });

      // Marker at the end of the current cycle
      const markerX = curEnd[0];
      const markerY = PAD_T + curEnd[1];

      return { mainPath, fillPath, ghostPaths, markerX, markerY };
    } else {
      // Large: single smooth sigmoid from 0 to threshold over the full window.
      const samples = 60;
      const pts: Array<[number, number]> = [];
      const peak = accClamped;
      const cellW = innerW;
      for (let i = 0; i <= samples; i++) {
        const t = i / samples;
        // Smooth-step / sigmoid: 1 / (1 + e^-(k(t-0.5)))
        const k = 8;
        const s = 1 / (1 + Math.exp(-k * (t - 0.55)));
        const y = s * peak;
        pts.push([PAD_L + t * cellW, PAD_T + (1 - y) * innerH]);
      }
      const mainPath = pts.map((p, i) => (i === 0 ? `M ${p[0]} ${p[1]}` : `L ${p[0]} ${p[1]}`)).join(" ");
      const fillPath =
        `M ${pts[0]![0]} ${PAD_T + innerH} ` +
        pts.map((p) => `L ${p[0]} ${p[1]}`).join(" ") +
        ` L ${pts[pts.length - 1]![0]} ${PAD_T + innerH} Z`;

      return {
        mainPath,
        fillPath,
        ghostPaths: [],
        markerX: pts[pts.length - 1]![0],
        markerY: pts[pts.length - 1]![1],
      };
    }
  }, [shape, accClamped, innerW, innerH, pastCycles]);

  // ── Y axis ticks ────────────────────────────────────────────────────────
  const yTicks = [0, 0.5, 1];

  // X tick labels for small = cycle numbers; for large = generic time markers
  const xLabels = useMemo(() => {
    if (xTicks) return xTicks;
    if (shape === "small") {
      const labels: string[] = [];
      for (let c = 0; c < pastCycles + 1; c++) {
        const cycleNum = pastCycles - c;
        labels.push(cycleNum === 0 ? "now" : `−${cycleNum}`);
      }
      return labels;
    }
    return ["start", "25%", "50%", "75%", "now"];
  }, [shape, pastCycles, xTicks]);

  // X positions for labels
  const xLabelXs = useMemo(() => {
    if (shape === "small") {
      const cycles = pastCycles + 1;
      const cellW = innerW / cycles;
      return xLabels.map((_, i) => PAD_L + i * cellW + cellW / 2);
    }
    const N = xLabels.length;
    return xLabels.map((_, i) => PAD_L + (i / (N - 1)) * innerW);
  }, [shape, pastCycles, xLabels, innerW]);

  return (
    <div className={className}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto"
        role="img"
        aria-label="curve accumulation chart"
      >
        <defs>
          <linearGradient id={fillGrad} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={fillGradStops[0]} />
            <stop offset="100%" stopColor={fillGradStops[1]} />
          </linearGradient>
        </defs>

        {/* baseline */}
        <line
          x1={PAD_L}
          y1={PAD_T + innerH}
          x2={W - PAD_R}
          y2={PAD_T + innerH}
          stroke="#1b1b25"
          strokeWidth="1"
        />

        {/* y gridlines + labels */}
        {yTicks.map((t) => {
          const y = PAD_T + (1 - t) * innerH;
          return (
            <g key={`y${t}`}>
              <line x1={PAD_L} y1={y} x2={W - PAD_R} y2={y} stroke="#13131a" strokeWidth="1" strokeDasharray="2 3" />
              <text x={PAD_L - 6} y={y + 3} textAnchor="end" className="fill-text-muted" fontSize="9" fontFamily="ui-monospace, monospace">
                {t === 0 ? "0" : t === 1 ? formatEth(thresholdWei) : formatEth((thresholdWei * BigInt(Math.round(t * 100))) / 100n)}
              </text>
            </g>
          );
        })}
        {/* y axis label */}
        <text x={6} y={PAD_T + 4} className="fill-text-muted" fontSize="8" fontFamily="ui-monospace, monospace" textAnchor="start" style={{ letterSpacing: 0.06 }}>
          BNB
        </text>

        {/* Threshold dashed line at y=1 */}
        <line
          x1={PAD_L}
          y1={PAD_T}
          x2={W - PAD_R}
          y2={PAD_T}
          stroke={strokeFaint}
          strokeWidth="1"
          strokeDasharray="3 3"
        />
        <text
          x={W - PAD_R - 4}
          y={PAD_T - 4}
          textAnchor="end"
          className="fill-text-secondary"
          fontSize="9"
          fontFamily="ui-monospace, monospace"
        >
          threshold · {formatEth(thresholdWei)} BNB
        </text>

        {/* Ghost paths (past cycles) */}
        {ghostPaths.map((d, i) => (
          <path key={`g${i}`} d={d} stroke={strokeFaint} strokeWidth="1" fill="none" />
        ))}

        {/* Fill under current */}
        <path d={fillPath} fill={`url(#${fillGrad})`} />

        {/* Main path */}
        <path d={mainPath} stroke={stroke} strokeWidth="1.5" fill="none" />

        {/* Drop lines at cycle boundaries for small */}
        {shape === "small" &&
          Array.from({ length: pastCycles }).map((_, c) => {
            const cellW = innerW / (pastCycles + 1);
            const x = PAD_L + (c + 1) * cellW;
            return (
              <line
                key={`drop${c}`}
                x1={x}
                y1={PAD_T}
                x2={x}
                y2={PAD_T + innerH}
                stroke="#13131a"
                strokeWidth="1"
                strokeDasharray="1 2"
              />
            );
          })}

        {/* Current position marker */}
        <g>
          <line x1={markerX} y1={PAD_T} x2={markerX} y2={PAD_T + innerH} stroke={stroke} strokeWidth="1" strokeDasharray="2 2" />
          <circle cx={markerX} cy={markerY} r="3.5" fill={stroke} />
          <circle cx={markerX} cy={markerY} r="6" fill="none" stroke={stroke} strokeOpacity="0.4" />
          <text
            x={markerX - 6}
            y={Math.max(markerY - 8, PAD_T + 10)}
            textAnchor="end"
            className="fill-text"
            fontSize="10"
            fontFamily="ui-monospace, monospace"
          >
            {formatEth(accumulatedWei, 2)} BNB
          </text>
        </g>

        {/* X tick labels */}
        {xLabelXs.map((x, i) => (
          <text
            key={`xl${i}`}
            x={x}
            y={H - 8}
            textAnchor="middle"
            className="fill-text-muted"
            fontSize="9"
            fontFamily="ui-monospace, monospace"
          >
            {xLabels[i]}
          </text>
        ))}

        {/* Per-cycle amount markers (small only) */}
        {shape === "small" && pastCycleAmounts ? (
          pastCycleAmounts.map((amt, i) => {
            const cellW = innerW / (pastCycles + 1);
            const x = PAD_L + i * cellW + cellW / 2;
            return (
              <text
                key={`ca${i}`}
                x={x}
                y={PAD_T + innerH + 14}
                textAnchor="middle"
                className="fill-text-secondary"
                fontSize="9"
                fontFamily="ui-monospace, monospace"
              >
                {amt.toFixed(2)} BNB
              </text>
            );
          })
        ) : null}
      </svg>
    </div>
  );
}
