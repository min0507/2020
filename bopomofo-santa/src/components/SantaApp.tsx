"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import ClueLookup from "@/components/ClueLookup";
import GiftGraph from "@/components/GiftGraph";
import HostConsole from "@/components/HostConsole";
import Reveal from "@/components/Reveal";
import Roster from "@/components/Roster";
import WishForm from "@/components/WishForm";
import { api, errorMessage } from "@/lib/api";
import type { PublicState, Stage } from "@/lib/types";

const POLL_MS = 2500;

const RAIL: { stage: Stage; label: string }[] = [
  { stage: "wish", label: "填寫願望" },
  { stage: "draw", label: "抽籤與查詢" },
  { stage: "reveal", label: "現場揭曉" },
];

const HOW_IT_WORKS = [
  "每個人選擇一樣自己想收到的禮物，拆成「用途」和「禮物名稱」，各 2–4 個中文字。系統只取每個字注音的第一個符號、不含聲調，例如「保暖／電熱毯」會變成 ㄅㄋ/ㄉㄖㄊ。",
  "主辦洗牌抽籤後公布送禮人編號，並私訊每個人專屬代號。用代號查到你要破解的注音暗號，照你猜的意思準備禮物。",
  "包裝外只寫自己的送禮編號，集合時先把禮物交給主辦，不要讓人看到你在包什麼。",
  "按編號輪流讀暗號、分享你怎麼猜。主辦先公布收禮人，再揭曉願望原文，然後把禮物交給對方拆開。",
];

export default function SantaApp() {
  const [state, setState] = useState<PublicState | null>(null);
  const [error, setError] = useState("");
  const busy = useRef(false);

  const accept = useCallback((next: PublicState) => {
    setState((current) => (current && next.revision < current.revision ? current : next));
  }, []);

  const sync = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      accept(await api<PublicState>("/api/state"));
      setError("");
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      busy.current = false;
    }
  }, [accept]);

  useEffect(() => {
    void sync();
    const timer = setInterval(() => {
      if (!document.hidden) void sync();
    }, POLL_MS);
    const onVisible = () => {
      if (!document.hidden) void sync();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [sync]);

  if (!state) {
    return (
      <main className="shell">
        <p className={error ? "status error" : "status"} style={{ padding: "60px 0" }} role="status">
          {error || "正在連線營地收訊站…"}
        </p>
      </main>
    );
  }

  const { event } = state;

  return (
    <>
      <main className="shell">
        <div className="masthead">
          <span className="season">
            <span className="ember" aria-hidden="true" />
            露營交換禮物
          </span>
          <span>注音暗號版</span>
        </div>

        <header className="hero">
          <div>
            <h1>{event.title}</h1>
            <p className="tagline">{event.tagline}</p>
          </div>
          <div className="tiles" aria-hidden="true">
            <span>ㄅ</span>
            <span>ㄆ</span>
            <span>ㄇ</span>
          </div>
        </header>

        <dl className="facts">
          <div>
            <dt>願望截止</dt>
            <dd>{event.deadline}</dd>
          </div>
          <div>
            <dt>抽籤公布</dt>
            <dd>{event.drawDate}</dd>
          </div>
          <div>
            <dt>交換禮物</dt>
            <dd>{event.exchangeDate}</dd>
          </div>
          <div>
            <dt>禮物預算</dt>
            <dd>{event.budget}</dd>
          </div>
        </dl>

        <ol className="rail" aria-label="活動階段">
          {RAIL.map((item, index) => (
            <li key={item.stage} aria-current={state.stage === item.stage ? "step" : undefined}>
              <b>{index + 1}</b>
              {item.label}
            </li>
          ))}
        </ol>

        <div className="columns">
          <div className="stack">
            {state.stage === "wish" && <WishForm state={state} onState={accept} />}
            {state.stage === "draw" && <ClueLookup />}
            {state.stage === "reveal" && <Reveal state={state} />}
            <GiftGraph state={state} />
          </div>

          <aside className="stack">
            <Roster state={state} />
            <section className="panel" aria-labelledby="how-title">
              <h2 id="how-title">遊戲規則</h2>
              <ol className="steps">
                {HOW_IT_WORKS.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ol>
            </section>
          </aside>
        </div>

        <HostConsole state={state} onState={accept} />

        {error && (
          <p className="status error" role="status">
            {error}
          </p>
        )}
      </main>

      <footer className="shell">
        營地收訊站會自動更新，揭曉當下打開這一頁就能跟著看。集合地點與行程由主辦另行公告。
      </footer>
    </>
  );
}
