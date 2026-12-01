"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { api, errorMessage } from "@/lib/api";
import type { PublicState } from "@/lib/types";
import type { ZhuyinReading } from "@/lib/zhuyin";

/** pinyin-pro carries a large dictionary, so it loads only when someone starts typing. */
let pending: Promise<typeof import("@/lib/zhuyin")> | null = null;
function loadZhuyin() {
  pending ??= import("@/lib/zhuyin");
  return pending;
}

type Preview = { adjective: ZhuyinReading[]; gift: ZhuyinReading[] };

const EMPTY: Preview = { adjective: [], gift: [] };

function headsOf(readings: ZhuyinReading[]): string {
  if (readings.length === 0 || readings.some((reading) => !reading.head)) return "";
  return readings.map((reading) => reading.head).join("");
}

export default function WishForm({
  state,
  onState,
}: {
  state: PublicState;
  onState: (next: PublicState) => void;
}) {
  const [name, setName] = useState("");
  const [adjective, setAdjective] = useState("");
  const [gift, setGift] = useState("");
  const [preview, setPreview] = useState<Preview>(EMPTY);
  const [status, setStatus] = useState<{ text: string; tone: "" | "error" | "good" }>({
    text: "",
    tone: "",
  });
  const [busy, setBusy] = useState(false);
  const previewToken = useRef(0);

  useEffect(() => {
    const token = ++previewToken.current;
    if (!adjective.trim() && !gift.trim()) {
      setPreview(EMPTY);
      return;
    }
    const timer = setTimeout(() => {
      void loadZhuyin().then((zhuyin) => {
        if (token !== previewToken.current) return;
        setPreview({ adjective: zhuyin.read(adjective), gift: zhuyin.read(gift) });
      });
    }, 120);
    return () => clearTimeout(timer);
  }, [adjective, gift]);

  const submit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      setBusy(true);
      setStatus({ text: "收訊中…", tone: "" });
      try {
        const next = await api<PublicState>("/api/wish", { name, adjective, gift });
        onState(next);
        setName("");
        setAdjective("");
        setGift("");
        setPreview(EMPTY);
        setStatus({ text: "收訊成功，請留意主辦私訊給你的專屬代號。", tone: "good" });
      } catch (error) {
        setStatus({ text: errorMessage(error), tone: "error" });
      } finally {
        setBusy(false);
      }
    },
    [adjective, gift, name, onState],
  );

  const adjectiveHeads = headsOf(preview.adjective);
  const giftHeads = headsOf(preview.gift);
  const readings = [...preview.adjective, ...preview.gift];
  const closed = state.signupClosed || state.locked;

  return (
    <section className="panel" aria-labelledby="wish-title">
      <div className="panel-head">
        <h2 id="wish-title">發送你的願望</h2>
        <span className="clue-caption">第一步</span>
      </div>
      <p className="lede">
        選一樣自己想收到的禮物，拆成用途與名稱，各 2–4 個中文字。名單上只會出現你的暱稱；願望會變成注音暗號，交換那天才揭曉。
      </p>

      {closed ? (
        <p className="status error">
          {state.signupClosed ? "願望填寫已經截止了。" : "主辦暫時停止收願望，請稍後再回來。"}
        </p>
      ) : (
        <form onSubmit={submit} className="stack" style={{ gap: 14 }}>
          <label className="field">
            <span>
              姓名或暱稱 <em>— 會顯示在公開名單上</em>
            </span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={40}
              placeholder="同名的話可以加上隊別"
              required
            />
          </label>
          <div className="pair">
            <label className="field">
              <span>
                用途 <em>— 2–4 字</em>
              </span>
              <input
                value={adjective}
                onChange={(event) => setAdjective(event.target.value)}
                maxLength={8}
                placeholder="保暖"
                required
              />
            </label>
            <label className="field">
              <span>
                禮物名稱 <em>— 2–4 字</em>
              </span>
              <input
                value={gift}
                onChange={(event) => setGift(event.target.value)}
                maxLength={8}
                placeholder="電熱毯"
                required
              />
            </label>
          </div>

          <div>
            <div className="clue-caption">暗號預覽</div>
            <div
              className={adjectiveHeads && giftHeads ? "clue" : "clue placeholder"}
              aria-live="polite"
              style={{ marginTop: 5 }}
            >
              {adjectiveHeads || "＿＿"}/{giftHeads || "＿＿"}
            </div>
          </div>

          {readings.length > 0 && (
            <div>
              <div className="clue-caption">完整注音</div>
              <ul className="readout" style={{ marginTop: 6 }}>
                {readings.map((reading, index) => (
                  <li key={`${reading.char}-${index}`}>
                    <b>{reading.char}</b>
                    <small>{reading.full || "？"}</small>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="actions">
            <button disabled={busy}>發送願望</button>
          </div>
        </form>
      )}

      <p className={`status ${status.tone}`} role="status">
        {status.text}
      </p>
    </section>
  );
}
