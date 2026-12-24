// Gráfica del % de victorias en el tiempo, dibujada a mano en SVG (sin librerías de gráficas).

import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import {
  formatPercent,
  LOW_SAMPLE,
  WIN_RATE_WINDOW,
  winRateOverTime,
  type WinRatePoint,
} from '@pokehub/domain/stats';
import type { Game } from '@pokehub/domain/types';
import { useT } from '../i18n';
import { formatDay } from './ui';

const HEIGHT = 220;
const PAD = { top: 12, right: 12, bottom: 28, left: 40 };
const Y_TICKS = [0, 0.25, 0.5, 0.75, 1];
/** Con más partidas que esto no se dibuja cada punto, solo las líneas. */
const MAX_DOTS = 60;

/** Ancho real del contenedor, para que el texto de la gráfica no se encoja en el móvil. */
function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(Math.max(240, Math.round(entry.contentRect.width)));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/**
 * % de victorias acumulado y en las últimas partidas, partida a partida. Con `deckKey` (la clave de
 * deckKeyOf) solo cuenta un mazo mío. Con pocas partidas avisa en lugar de dibujar.
 */
export function WinRateChart({ games, deckKey }: { games: Game[]; deckKey?: string }) {
  const t = useT();
  const points = winRateOverTime(games, { deckKey });
  const [ref, width] = useWidth();
  const [selected, setSelected] = useState<number | null>(null);

  if (points.length < LOW_SAMPLE) {
    return <p className="muted">{t.winRateChart.lowSample(points.length, LOW_SAMPLE)}</p>;
  }

  const last = points[points.length - 1] as WinRatePoint;
  const plotWidth = width - PAD.left - PAD.right;
  const plotHeight = HEIGHT - PAD.top - PAD.bottom;
  const x = (index: number) =>
    PAD.left +
    (points.length === 1 ? plotWidth / 2 : ((index - 1) / (points.length - 1)) * plotWidth);
  const y = (rate: number) => PAD.top + (1 - rate) * plotHeight;
  const path = (valueOf: (p: WinRatePoint) => number) =>
    points
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${x(p.index).toFixed(1)},${y(valueOf(p)).toFixed(1)}`)
      .join(' ');

  const current = selected === null ? null : (points[selected - 1] ?? null);
  const describe = (p: WinRatePoint) =>
    t.winRateChart.point(
      p.index,
      formatDay(p.playedAt),
      t.results[p.result],
      formatPercent(p.cumulative),
      formatPercent(p.rolling),
      WIN_RATE_WINDOW,
    );

  const pick = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - box.left - PAD.left) / plotWidth;
    const index = Math.round(ratio * (points.length - 1)) + 1;
    setSelected(Math.min(points.length, Math.max(1, index)));
  };
  const onKey = (event: KeyboardEvent<SVGSVGElement>) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, Home: -points.length, End: points.length }[
      event.key
    ];
    if (step === undefined) return;
    event.preventDefault();
    const from = selected ?? (step > 0 ? 0 : points.length + 1);
    setSelected(Math.min(points.length, Math.max(1, from + step)));
  };

  const summary = t.winRateChart.summary(
    t.common.games(points.length),
    formatPercent(last.cumulative),
    formatPercent(last.rolling),
    WIN_RATE_WINDOW,
  );
  const dots = points.length <= MAX_DOTS;

  return (
    <div className="win-chart" ref={ref}>
      <ul className="win-chart-legend">
        <li>
          <span className="swatch cumulative" aria-hidden="true" />
          {t.winRateChart.cumulative}: <strong>{formatPercent(last.cumulative)}</strong>
        </li>
        <li>
          <span className="swatch rolling" aria-hidden="true" />
          {t.winRateChart.rolling(WIN_RATE_WINDOW)}: <strong>{formatPercent(last.rolling)}</strong>
        </li>
      </ul>
      <svg
        width={width}
        height={HEIGHT}
        viewBox={`0 0 ${width} ${HEIGHT}`}
        role="img"
        aria-label={summary}
        tabIndex={0}
        onPointerMove={pick}
        onPointerDown={pick}
        onPointerLeave={(e) => {
          if (e.pointerType === 'mouse') setSelected(null);
        }}
        onKeyDown={onKey}
        onBlur={() => setSelected(null)}
      >
        {Y_TICKS.map((tick) => (
          <g key={tick} className={tick === 0.5 ? 'win-chart-ref' : 'win-chart-grid'}>
            <line x1={PAD.left} x2={width - PAD.right} y1={y(tick)} y2={y(tick)} />
            <text x={PAD.left - 6} y={y(tick)} dy="0.32em" textAnchor="end">
              {formatPercent(tick)}
            </text>
          </g>
        ))}
        <g className="win-chart-axis">
          <text x={PAD.left} y={HEIGHT - 8} textAnchor="start">
            {formatDay(points[0]?.playedAt ?? last.playedAt)}
          </text>
          <text x={width - PAD.right} y={HEIGHT - 8} textAnchor="end">
            {formatDay(last.playedAt)}
          </text>
          <text x={PAD.left + plotWidth / 2} y={HEIGHT - 8} textAnchor="middle">
            {t.common.games(points.length)}
          </text>
        </g>
        <path className="win-chart-line rolling" d={path((p) => p.rolling)} />
        <path className="win-chart-line cumulative" d={path((p) => p.cumulative)} />
        {dots &&
          points.map((p) => (
            <circle
              key={p.index}
              className={`win-chart-dot ${p.result}`}
              cx={x(p.index)}
              cy={y(p.cumulative)}
              r={3}
            />
          ))}
        {current && (
          <g className="win-chart-focus">
            <line
              x1={x(current.index)}
              x2={x(current.index)}
              y1={PAD.top}
              y2={PAD.top + plotHeight}
            />
            <circle className="rolling" cx={x(current.index)} cy={y(current.rolling)} r={4.5} />
            <circle
              className="cumulative"
              cx={x(current.index)}
              cy={y(current.cumulative)}
              r={4.5}
            />
          </g>
        )}
      </svg>
      <p className="muted win-chart-readout" aria-live="polite">
        {current ? describe(current) : t.winRateChart.hintTap}
      </p>
      <div className="sr-only">
        <table>
          <caption>{summary}</caption>
          <thead>
            <tr>
              <th scope="col">{t.winRateChart.game}</th>
              <th scope="col">{t.common.date}</th>
              <th scope="col">{t.resultLabel}</th>
              <th scope="col">{t.winRateChart.cumulative}</th>
              <th scope="col">{t.winRateChart.rolling(WIN_RATE_WINDOW)}</th>
            </tr>
          </thead>
          <tbody>
            {points.map((p) => (
              <tr key={p.index}>
                <td>{p.index}</td>
                <td>{formatDay(p.playedAt)}</td>
                <td>{t.results[p.result]}</td>
                <td>{formatPercent(p.cumulative)}</td>
                <td>{formatPercent(p.rolling)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
