"use client";

import { useState } from "react";

import { api, errorMessage } from "@/lib/api";
import type { Clue } from "@/lib/types";

export default function ClueLookup() {
  const [code, setCode] = useState("");
  const [result, setResult] = useState<Clue | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const found = await api<Clue>("/api/clue", { code });
      setResult(found);
      setCode("");
    } catch (caught) {
      setResult(null);
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel" aria-labelledby="clue-title">
      <div className="panel-head">
        <h2 id="clue-title">查詢你的送禮暗號</h2>
        <span className="clue-caption">第二步</span>
      </div>
      <p className="lede">
        主辦會私訊你一組專屬代號。輸入後會顯示你的送禮編號，以及你要破解的注音暗號——那是你收禮對象許的願望，但你不會知道對方是誰。
      </p>

      <form onSubmit={submit} className="stack" style={{ gap: 12 }}>
        <label className="field">
          <span>專屬代號</span>
          <input
            value={code}
            onChange={(event) => setCode(event.target.value.toUpperCase())}
            autoComplete="off"
            spellCheck={false}
            maxLength={24}
            placeholder="ABCDE-FGHIJ"
            style={{ letterSpacing: "0.12em" }}
            required
          />
        </label>
        <div className="actions">
          <button disabled={busy}>查詢暗號</button>
        </div>
      </form>

      {error && (
        <p className="status error" role="status">
          {error}
        </p>
      )}

      {result && (
        <div aria-live="polite">
          <div className="reveal-who">
            <span className="badge">{String(result.number).padStart(2, "0")}</span>
            <div>
              <div className="clue-caption">送禮人</div>
              <strong>{result.giver}</strong>
            </div>
          </div>
          <div className="clue" style={{ marginTop: 12 }}>
            {result.clue}
          </div>
          <p className="lede" style={{ marginTop: 10 }}>
            斜線前面是「用途」、後面是「禮物名稱」，各取每個字注音的第一個符號、不含聲調。照你猜的意思準備禮物就好，猜錯也是樂趣的一部分。
          </p>
        </div>
      )}

      <p className="lede">
        可以截圖留給自己備忘，但請不要把截圖、暗號或代號傳給其他人。
      </p>
    </section>
  );
}
