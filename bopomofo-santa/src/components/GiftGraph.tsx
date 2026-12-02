"use client";

import { Fragment, useEffect, useState } from "react";

import { api, errorMessage } from "@/lib/api";
import type { GiftEdge, GiftGraph as Graph, PublicState } from "@/lib/types";

type Person = GiftEdge["from"];

/** Walks the giving chain so each closed circle can be drawn end to end. */
function loops(edges: GiftEdge[]): Person[][] {
  const next = new Map(edges.map((edge) => [edge.from.number, edge.to]));
  const seen = new Set<number>();
  const found: Person[][] = [];
  for (const edge of edges) {
    if (seen.has(edge.from.number)) continue;
    const loop: Person[] = [edge.from];
    let person: Person | undefined = edge.from;
    while (person && !seen.has(person.number)) {
      seen.add(person.number);
      person = next.get(person.number);
      if (person) loop.push(person);
    }
    found.push(loop);
  }
  return found;
}

export default function GiftGraph({ state }: { state: PublicState }) {
  const [graph, setGraph] = useState<Graph | null>(null);
  const [error, setError] = useState("");

  const complete =
    state.stage === "reveal" && state.pageCount > 0 && state.step === state.pageCount - 1;

  useEffect(() => {
    if (!complete) {
      setGraph(null);
      return;
    }
    let live = true;
    void api<Graph>("/api/gift-graph")
      .then((next) => live && setGraph(next))
      .catch((caught: unknown) => live && setError(errorMessage(caught)));
    return () => {
      live = false;
    };
  }, [complete, state.drawId]);

  if (!complete) return null;

  return (
    <section className="panel" aria-labelledby="graph-title">
      <div className="panel-head">
        <h2 id="graph-title">送禮關係圖</h2>
        <span className="clue-caption">全部揭曉</span>
      </div>
      <p className="lede">沿著箭頭看，前一位送禮給下一位，最後繞回起點。</p>
      {error && (
        <p className="status error" role="status">
          {error}
        </p>
      )}
      {graph &&
        loops(graph.edges).map((loop, index, all) => {
          // The walk repeats the starting person to close the circle; the ring draws it once.
          const ring = loop.slice(0, -1);
          return (
            <div className="loop" key={ring[0]?.number ?? index}>
              {all.length > 1 && <h3>送禮圈 {index + 1}</h3>}
              {ring.length <= 12 ? <Ring people={ring} /> : <Chain loop={loop} />}
            </div>
          );
        })}
    </section>
  );
}

const NODE_HEIGHT = 36;
const GAP = 14;

function Ring({ people }: { people: Person[] }) {
  const count = people.length;
  const widest = Math.max(...people.map((person) => person.name.length));
  const nodeWidth = 46 + Math.min(widest, 6) * 15;
  // Size the ring by the chord between neighbours: the pills are wide, so packing
  // them by arc length lets the pair straddling an axis very nearly touch.
  const chord = count > 1 ? 2 * Math.sin(Math.PI / count) : 2;
  const radius = Math.max(112, (nodeWidth + GAP * 2) / chord);
  const size = Math.round(2 * (radius + nodeWidth / 2 + 8));
  const middle = size / 2;
  const at = (index: number) => {
    const angle = (index / count) * 2 * Math.PI - Math.PI / 2;
    return { x: middle + radius * Math.cos(angle), y: middle + radius * Math.sin(angle) };
  };
  // Leave room at each end of the arc so the arrow starts and stops clear of the pills.
  const clear = Math.min(
    (Math.PI / count) * 0.72,
    Math.atan(nodeWidth / 2 / radius) + 0.12,
  );

  return (
    <svg
      className="ring"
      viewBox={`0 0 ${size} ${size}`}
      style={{ maxWidth: Math.min(size, 520) }}
      role="img"
      aria-label={people
        .map((person, index) => `${person.name}送給${people[(index + 1) % count].name}`)
        .join("，")}
    >
      <defs>
        <marker id="loop-arrow" viewBox="0 0 10 8" refX="9" refY="4" markerWidth="7" markerHeight="6" orient="auto">
          <path d="M0 0 10 4 0 8z" fill="#2f5d45" />
        </marker>
      </defs>
      {people.map((person, index) => {
        const from = (index / count) * 2 * Math.PI - Math.PI / 2 + clear;
        const to = ((index + 1) / count) * 2 * Math.PI - Math.PI / 2 - clear;
        const start = { x: middle + radius * Math.cos(from), y: middle + radius * Math.sin(from) };
        const end = { x: middle + radius * Math.cos(to), y: middle + radius * Math.sin(to) };
        return (
          <path
            key={`arc-${person.number}`}
            d={`M${start.x.toFixed(1)} ${start.y.toFixed(1)}A${radius} ${radius} 0 0 1 ${end.x.toFixed(1)} ${end.y.toFixed(1)}`}
            fill="none"
            stroke="#2f5d45"
            strokeWidth="3"
            markerEnd="url(#loop-arrow)"
          />
        );
      })}
      {people.map((person, index) => {
        const point = at(index);
        return (
          <g key={person.number} transform={`translate(${point.x.toFixed(1)} ${point.y.toFixed(1)})`}>
            <rect
              x={-nodeWidth / 2}
              y={-NODE_HEIGHT / 2}
              width={nodeWidth}
              height={NODE_HEIGHT}
              rx={NODE_HEIGHT / 2}
              fill="#fffdfa"
              stroke="#cbbda5"
              strokeWidth="1.5"
            />
            <text x={-nodeWidth / 2 + 14} y="5" fill="#b4303c" fontSize="12" fontWeight="700">
              {String(person.number).padStart(2, "0")}
            </text>
            <text x={-nodeWidth / 2 + 36} y="5" fill="#23342b" fontSize="14" fontWeight="700">
              {person.name.length > 6 ? `${person.name.slice(0, 6)}…` : person.name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function Chain({ loop }: { loop: Person[] }) {
  return (
    <div
      className="loop-track"
      tabIndex={0}
      role="group"
      aria-label={loop
        .slice(0, -1)
        .map((person, position) => `${person.name}送給${loop[position + 1].name}`)
        .join("，")}
    >
      <div className="loop-nodes" aria-hidden="true">
        {loop.map((person, position) => (
          <Fragment key={`${person.number}-${position}`}>
            {position > 0 && <span className="loop-arrow">→</span>}
            <span className="loop-person">
              <i>{String(person.number).padStart(2, "0")}</i>
              {person.name}
            </span>
          </Fragment>
        ))}
      </div>
    </div>
  );
}
