"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import GiftArt from "@/components/GiftArt";
import { api, errorMessage } from "@/lib/api";
import type { PublicState, RevealPage } from "@/lib/types";

const PHASE_LABELS = ["暗號", "收禮人", "禮物"] as const;

export default function Reveal({ state }: { state: PublicState }) {
  const [page, setPage] = useState<RevealPage | null>(null);
  const [viewing, setViewing] = useState<number | null>(null);
  const [error, setError] = useState("");
  const request = useRef(0);
  const viewingRef = useRef<number | null>(null);

  const open = useCallback(async (step: number) => {
    const token = ++request.current;
    viewingRef.current = step;
    setViewing(step);
    setError("");
    try {
      const next = await api<RevealPage>(`/api/reveal?step=${step}`);
      if (token === request.current) setPage(next);
    } catch (caught) {
      if (token === request.current) {
        setPage(null);
        setError(errorMessage(caught));
      }
    }
  }, []);

  useEffect(() => {
    viewingRef.current = null;
    setViewing(null);
  }, [state.drawId]);

  useEffect(() => {
    // Follow the host, unless the viewer has paged back to look at an earlier card.
    const onLivePage = viewingRef.current === null || viewingRef.current >= state.step - 1;
    if (onLivePage) void open(state.step);
  }, [open, state.step, state.drawId]);

  // One flat row of pages runs off the page once a few people are through, so the
  // nav is split: pick a person, then a phase within that person.
  const published = state.step;
  const people = Math.floor(published / 3) + 1;
  const current = viewing ?? published;
  const person = Math.floor(current / 3);

  return (
    <section className="panel" aria-labelledby="reveal-title">
      <div className="panel-head">
        <h2 id="reveal-title">現場揭曉</h2>
        <span className="clue-caption">
          第 {state.step + 1} / {state.pageCount} 頁
        </span>
      </div>

      {error && (
        <p className="status error" role="status">
          {error}
        </p>
      )}

      {page && (
        <div className="reveal-card" aria-live="polite">
          <div className="reveal-who">
            <span className="badge">{String(page.number).padStart(2, "0")}</span>
            <div>
              <div className="clue-caption">送禮人</div>
              <h3>{page.giver}</h3>
            </div>
          </div>

          <div className="clue">{page.clue}</div>

          {page.phase === "clue" && (
            <p className="lede">請 {page.giver} 讀出暗號，並分享你是怎麼解讀的。</p>
          )}

          {page.receiver && (
            <div className="answer">
              <div className="clue-caption">收禮人</div>
              <div className="word">{page.receiver}</div>
              {page.adjective && page.gift && (
                <>
                  <div className="clue-caption" style={{ marginTop: 12 }}>
                    願望原文
                  </div>
                  <div className="word">
                    {page.adjective}
                    {page.gift}
                  </div>
                  <p className="lede" style={{ marginTop: 8 }}>
                    請 {page.giver} 把禮物交給 {page.receiver} 拆開。
                  </p>
                  <GiftArt gift={page.gift} />
                </>
              )}
            </div>
          )}
        </div>
      )}

      {published > 0 && (
        <nav className="sequence" aria-label="回看已公布的頁面">
          <div className="sequence-row" role="group" aria-label="送禮人編號">
            {Array.from({ length: people }, (_, index) => index).map((index) => (
              <button
                key={index}
                type="button"
                className="ghost small"
                aria-current={index === person ? "true" : undefined}
                onClick={() => void open(Math.min(index * 3 + 2, published))}
              >
                {String(index + 1).padStart(2, "0")}
              </button>
            ))}
          </div>
          <div className="sequence-row" role="group" aria-label={`${person + 1} 號的頁面`}>
            {PHASE_LABELS.map((label, phase) => {
              const step = person * 3 + phase;
              return (
                <button
                  key={label}
                  type="button"
                  className="ghost small"
                  aria-current={step === current ? "page" : undefined}
                  disabled={step > published}
                  onClick={() => void open(step)}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </section>
  );
}
