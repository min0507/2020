"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { PublicState } from "@/lib/types";

const SHUFFLE_TICKS = 8;
const TICK_MS = 130;

function scramble(names: readonly string[]): string[] {
  const list = [...names];
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export default function Roster({ state }: { state: PublicState }) {
  const [tumbling, setTumbling] = useState<string[] | null>(null);
  const seenDraw = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const run = useCallback(
    (names: readonly string[]) => {
      if (timer.current) clearInterval(timer.current);
      if (names.length === 0) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      let ticks = 0;
      setTumbling(scramble(names));
      timer.current = setInterval(() => {
        ticks += 1;
        if (ticks >= SHUFFLE_TICKS) {
          if (timer.current) clearInterval(timer.current);
          timer.current = null;
          setTumbling(null);
          return;
        }
        setTumbling(scramble(names));
      }, TICK_MS);
    },
    [],
  );

  useEffect(() => {
    if (state.drawId && seenDraw.current !== state.drawId) {
      const first = seenDraw.current !== null || state.stage === "draw";
      seenDraw.current = state.drawId;
      if (first) run(state.names);
    }
    if (!state.drawId) seenDraw.current = null;
  }, [run, state.drawId, state.names, state.stage]);

  useEffect(() => () => void (timer.current && clearInterval(timer.current)), []);

  const drawn = Boolean(state.drawId);
  const summary = tumbling
    ? "正在洗牌…"
    : drawn
      ? `已公布 ${state.numbers.length} 位送禮人的編號`
      : `${state.names.length} 位已發送願望`;

  return (
    <section className="panel" aria-labelledby="roster-title">
      <div className="panel-head">
        <h2 id="roster-title">{drawn ? "送禮人編號" : "已發送願望"}</h2>
        {drawn && !tumbling && (
          <button
            type="button"
            className="ghost small"
            onClick={() => run(state.names)}
            aria-controls="roster-list"
          >
            重播洗牌
          </button>
        )}
      </div>
      <p className="status" role="status">
        {summary}
      </p>
      {state.names.length === 0 ? (
        <p className="lede">還沒有人送出願望，你可以當第一個。</p>
      ) : (
        <ul id="roster-list" className={tumbling ? "roster shuffling" : "roster"}>
          {tumbling
            ? tumbling.map((name, index) => <li key={`${name}-${index}`}>{name}</li>)
            : drawn
              ? state.numbers.map((entry) => (
                  <li key={entry.number}>
                    <b>{String(entry.number).padStart(2, "0")}</b>
                    {entry.name}
                  </li>
                ))
              : state.names.map((name) => <li key={name}>{name}</li>)}
        </ul>
      )}
    </section>
  );
}
