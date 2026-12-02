"use client";

import { useCallback, useEffect, useState } from "react";

import ConfirmButton from "@/components/ConfirmButton";
import { api, errorMessage } from "@/lib/api";
import type { EventDetails, HostCode, HostState, PublicState } from "@/lib/types";

const NEXT_LABELS = ["公布收禮人", "揭曉真正的禮物", "換下一位的暗號"] as const;

type Status = { text: string; tone: "" | "error" | "good" };

export default function HostConsole({
  state,
  onState,
}: {
  state: PublicState;
  onState: (next: PublicState) => void;
}) {
  // Kept in memory only, so the passcode never lands in storage a shared browser keeps.
  const [passcode, setPasscode] = useState("");
  const [signedIn, setSignedIn] = useState(false);
  const [codes, setCodes] = useState<HostCode[]>([]);
  const [status, setStatus] = useState<Status>({ text: "", tone: "" });
  const [busy, setBusy] = useState(false);
  const [details, setDetails] = useState<EventDetails>(state.event);
  const [edit, setEdit] = useState({ name: "", adjective: "", gift: "" });

  useEffect(() => {
    if (!signedIn) setDetails(state.event);
  }, [signedIn, state.event]);

  const run = useCallback(
    async (action: string, body: Record<string, unknown> = {}, note = "") => {
      setBusy(true);
      setStatus({ text: "處理中…", tone: "" });
      try {
        const next = await api<HostState>("/api/host", { key: passcode, action, ...body });
        setSignedIn(true);
        onState(next);
        if (next.codes) setCodes(next.codes);
        if (next.csv !== undefined) download(next.csv);
        setStatus({ text: note, tone: note ? "good" : "" });
        return next;
      } catch (error) {
        setStatus({ text: errorMessage(error), tone: "error" });
        return null;
      } finally {
        setBusy(false);
      }
    },
    [onState, passcode],
  );

  if (!signedIn) {
    return (
      <details className="host">
        <summary>主辦控制台</summary>
        <div className="host-body">
          <p className="lede">
            {state.hostClaimed
              ? "輸入主辦密碼來管理這場活動。"
              : "這場活動還沒有主辦。第一個在這裡設定密碼的人就是主辦，請至少輸入 8 個字元並自己保管好。"}
          </p>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void run("status");
            }}
            className="stack"
            style={{ gap: 12 }}
          >
            <label className="field">
              <span>{state.hostClaimed ? "主辦密碼" : "設定主辦密碼"}</span>
              <input
                type="password"
                value={passcode}
                onChange={(event) => setPasscode(event.target.value)}
                autoComplete="off"
                required
              />
            </label>
            <div className="actions">
              <button disabled={busy}>{state.hostClaimed ? "登入控制台" : "設定並登入"}</button>
            </div>
          </form>
          <p className={`status ${status.tone}`} role="status">
            {status.text}
          </p>
        </div>
      </details>
    );
  }

  const revealing = state.stage === "reveal" && state.step + 1 < state.pageCount;

  return (
    <>
      {/* The card grows as each phase is published, so the advance control is pinned
          instead of sliding down the page between clicks. */}
      {revealing && (
        <div className="host-dock">
          <span>
            第 {state.step + 1} / {state.pageCount} 頁
          </span>
          <button type="button" disabled={busy} onClick={() => void run("next")}>
            {NEXT_LABELS[state.step % NEXT_LABELS.length]}
          </button>
        </div>
      )}
      <details className="host" open>
        <summary>主辦控制台</summary>
        <div className="host-body">
          <span className="host-state">{describe(state)}</span>

          <fieldset>
            <legend>流程控制</legend>
            <div className="actions">
              {state.stage === "wish" && (
                <>
                  <button
                    type="button"
                    className="ghost"
                    disabled={busy}
                    onClick={() =>
                      void run(
                        state.locked ? "unlock" : "lock",
                        {},
                        state.locked ? "已重新開放填寫。" : "已鎖定填寫。",
                      )
                    }
                  >
                    {state.locked ? "重新開放填寫" : "鎖定填寫"}
                  </button>
                  <ConfirmButton
                    disabled={busy || !state.locked}
                    question="確定抽籤？按一次確認"
                    onConfirm={() => void run("draw", {}, "抽籤完成，請把下方代號逐一私訊給本人。")}
                  >
                    洗牌抽籤並公布編號
                  </ConfirmButton>
                </>
              )}
              {state.stage === "draw" && (
                <>
                  <ConfirmButton
                    disabled={busy}
                    question="確定開始？按一次確認"
                    onConfirm={() => void run("start", {}, "揭曉開始。")}
                  >
                    開始現場揭曉
                  </ConfirmButton>
                  <ConfirmButton
                    className="danger"
                    disabled={busy}
                    question="所有代號都會作廢，按一次確認"
                    onConfirm={() => void run("reset-draw", {}, "已作廢抽籤結果，回到填寫階段。")}
                  >
                    作廢並重抽
                  </ConfirmButton>
                </>
              )}
              {state.stage === "wish" && (
                <button
                  type="button"
                  className="ghost"
                  disabled={busy}
                  onClick={() =>
                    void run(
                      state.signupClosed ? "reopen-signup" : "close-signup",
                      {},
                      state.signupClosed ? "已重新開放報名。" : "已標示報名截止。",
                    )
                  }
                >
                  {state.signupClosed ? "重新開放報名" : "標示報名截止"}
                </button>
              )}
              <button type="button" className="ghost" disabled={busy} onClick={() => void run("export")}>
                匯出 CSV
              </button>
            </div>
          </fieldset>

          {state.stage === "wish" && state.names.length > 0 && (
            <fieldset>
              <legend>修改或移除參加者</legend>
              <form
                className="stack"
                style={{ gap: 12 }}
                onSubmit={(event) => {
                  event.preventDefault();
                  void run("edit-wish", edit, `已更新 ${edit.name} 的願望。`).then((next) => {
                    if (next) setEdit({ name: edit.name, adjective: "", gift: "" });
                  });
                }}
              >
                <label className="field">
                  <span>參加者</span>
                  <select
                    value={edit.name}
                    onChange={(event) => setEdit({ ...edit, name: event.target.value })}
                    required
                  >
                    <option value="">請選擇</option>
                    {state.names.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="pair">
                  <label className="field">
                    <span>新的用途</span>
                    <input
                      value={edit.adjective}
                      onChange={(event) => setEdit({ ...edit, adjective: event.target.value })}
                      maxLength={40}
                      required
                    />
                  </label>
                  <label className="field">
                    <span>新的禮物名稱</span>
                    <input
                      value={edit.gift}
                      onChange={(event) => setEdit({ ...edit, gift: event.target.value })}
                      maxLength={40}
                      required
                    />
                  </label>
                </div>
                <div className="actions">
                  <button disabled={busy}>儲存修改</button>
                  <ConfirmButton
                    className="danger"
                    disabled={busy || !edit.name}
                    question="確定移除？按一次確認"
                    onConfirm={() => {
                      void run("remove-wish", { name: edit.name }, `已移除 ${edit.name}。`).then(
                        (next) => next && setEdit({ name: "", adjective: "", gift: "" }),
                      );
                    }}
                  >
                    移除這位
                  </ConfirmButton>
                </div>
              </form>
            </fieldset>
          )}

          <fieldset>
            <legend>活動資訊</legend>
            <form
              className="stack"
              style={{ gap: 12 }}
              onSubmit={(event) => {
                event.preventDefault();
                void run("details", { ...details }, "活動資訊已更新。");
              }}
            >
              <label className="field">
                <span>標題</span>
                <input
                  value={details.title}
                  onChange={(event) => setDetails({ ...details, title: event.target.value })}
                  maxLength={40}
                />
              </label>
              <label className="field">
                <span>副標</span>
                <input
                  value={details.tagline}
                  onChange={(event) => setDetails({ ...details, tagline: event.target.value })}
                  maxLength={160}
                />
              </label>
              <div className="pair">
                <label className="field">
                  <span>願望截止</span>
                  <input
                    value={details.deadline}
                    onChange={(event) => setDetails({ ...details, deadline: event.target.value })}
                    maxLength={80}
                  />
                </label>
                <label className="field">
                  <span>抽籤時間</span>
                  <input
                    value={details.drawDate}
                    onChange={(event) => setDetails({ ...details, drawDate: event.target.value })}
                    maxLength={80}
                  />
                </label>
              </div>
              <div className="pair">
                <label className="field">
                  <span>交換禮物</span>
                  <input
                    value={details.exchangeDate}
                    onChange={(event) => setDetails({ ...details, exchangeDate: event.target.value })}
                    maxLength={80}
                  />
                </label>
                <label className="field">
                  <span>禮物預算</span>
                  <input
                    value={details.budget}
                    onChange={(event) => setDetails({ ...details, budget: event.target.value })}
                    maxLength={80}
                  />
                </label>
              </div>
              <div className="actions">
                <button disabled={busy}>儲存活動資訊</button>
              </div>
            </form>
          </fieldset>

          {codes.length > 0 && (
            <fieldset>
              <legend>專屬代號</legend>
              <p className="lede">依照名單逐一私訊，每組代號只傳給對應本人。</p>
              <div className="codes">
                {codes.map((entry) => (
                  <div className="code-row" key={entry.code}>
                    <div>
                      <strong>
                        {String(entry.number).padStart(2, "0")} 號 · {entry.name}
                      </strong>
                      <code>{entry.code}</code>
                    </div>
                    <button
                      type="button"
                      className="ghost small"
                      onClick={() => {
                        navigator.clipboard
                          .writeText(entry.code)
                          .then(() => setStatus({ text: `已複製 ${entry.name} 的代號。`, tone: "good" }))
                          .catch(() =>
                            setStatus({ text: "瀏覽器不允許複製，請手動選取。", tone: "error" }),
                          );
                      }}
                    >
                      複製
                    </button>
                  </div>
                ))}
              </div>
            </fieldset>
          )}

          <p className={`status ${status.tone}`} role="status">
            {status.text}
          </p>
        </div>
      </details>
    </>
  );
}

function describe(state: PublicState): string {
  if (state.stage === "wish") {
    if (state.signupClosed) return "報名已截止";
    return state.locked ? "已鎖定，可以抽籤" : `正在收願望 · ${state.names.length} 人`;
  }
  if (state.stage === "draw") return "抽籤結果已公布，等待現場揭曉";
  return `揭曉中 · 第 ${state.step + 1} / ${state.pageCount} 頁`;
}

function download(csv: string): void {
  const address = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = address;
  link.download = "christmas-wishes.csv";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(address), 1000);
}
