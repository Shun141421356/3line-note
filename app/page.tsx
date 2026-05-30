"use client";

import { useState, useEffect, useCallback } from "react";
import type { Card } from "@/lib/db";

// ───────────────────────────── 型 ─────────────────────────────
type Mode = "list" | "add" | "review";
type MasteryLevel = 0 | 1 | 2 | 3;

const MASTERY_CONFIG = {
  0: { label: "未設定", color: "var(--text3)", bg: "rgba(94,92,122,0.15)", short: "－" },
  1: { label: "覚えていない", color: "var(--red)", bg: "rgba(224,112,112,0.12)", short: "✕" },
  2: { label: "うろ覚え", color: "var(--yellow)", bg: "rgba(212,184,112,0.12)", short: "△" },
  3: { label: "完璧", color: "var(--green)", bg: "rgba(122,184,144,0.12)", short: "○" },
} as const;

// ───────────────────────────── サブコンポーネント ─────────────────────────────

function MasteryBadge({ level, onClick, size = "sm" }: { level: MasteryLevel; onClick?: (e: React.MouseEvent) => void; size?: "sm" | "md" }) {
  const cfg = MASTERY_CONFIG[level];
  const pad = size === "md" ? "6px 14px" : "3px 10px";
  const fs = size === "md" ? "12px" : "11px";
  return (
    <button
      onClick={onClick}
      style={{
        display: "inline-flex", alignItems: "center", gap: 5,
        padding: pad, borderRadius: 2, border: `1px solid ${cfg.color}33`,
        background: cfg.bg, color: cfg.color,
        fontSize: fs, fontFamily: "'IBM Plex Mono', monospace", cursor: onClick ? "pointer" : "default",
        letterSpacing: "0.05em",
      }}
      title={onClick ? "クリックして変更" : undefined}
    >
      <span>{cfg.short}</span>
      <span>{cfg.label}</span>
    </button>
  );
}

// カード追加フォーム
function AddCardForm({ onSave, onCancel }: { onSave: (card: Card) => void; onCancel: () => void }) {
  const [title, setTitle] = useState("");
  const [lines, setLines] = useState(["", "", ""]);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const handleSave = async () => {
    if (!title.trim() || lines.some(l => !l.trim())) {
      setErr("タイトルと3行すべてを入力してください");
      return;
    }
    setSaving(true);
    setErr("");
    try {
      const res = await fetch("/api/cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim(), line1: lines[0].trim(), line2: lines[1].trim(), line3: lines[2].trim() }),
      });
      if (!res.ok) throw new Error();
      const card = await res.json();
      onSave(card);
    } catch {
      setErr("保存に失敗しました");
    } finally {
      setSaving(false);
    }
  };

  const inputStyle = {
    width: "100%", background: "var(--bg2)", border: "1px solid var(--border)",
    borderRadius: "var(--radius)", color: "var(--text)", padding: "10px 14px",
    fontSize: "14px", fontFamily: "inherit", resize: "none" as const,
    outline: "none",
  };

  return (
    <div className="animate-slide-down" style={{ maxWidth: 560, margin: "0 auto" }}>
      <h2 style={{ fontFamily: "'Zen Antique', serif", fontSize: "20px", color: "var(--accent)", marginBottom: 28, letterSpacing: "0.1em" }}>
        新しいカードを作成
      </h2>

      <div style={{ marginBottom: 16 }}>
        <label style={{ display: "block", fontSize: "11px", color: "var(--text3)", letterSpacing: "0.12em", marginBottom: 6, textTransform: "uppercase" }}>
          概念・単語
        </label>
        <input
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder="例：エントロピー"
          style={inputStyle}
          autoFocus
        />
      </div>

      <div style={{ marginBottom: 8 }}>
        <label style={{ display: "block", fontSize: "11px", color: "var(--text3)", letterSpacing: "0.12em", marginBottom: 6, textTransform: "uppercase" }}>
          3行の説明
        </label>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {[0, 1, 2].map(i => (
            <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
              <span style={{ color: "var(--accent)", fontFamily: "'IBM Plex Mono', monospace", fontSize: "12px", minWidth: 16, paddingTop: 12 }}>
                {i + 1}
              </span>
              <textarea
                value={lines[i]}
                onChange={e => {
                  const next = [...lines];
                  next[i] = e.target.value;
                  setLines(next);
                }}
                rows={2}
                placeholder={["核心的な定義", "具体例か補足", "応用・関連概念"][i]}
                style={inputStyle}
              />
            </div>
          ))}
        </div>
      </div>

      {err && <p style={{ color: "var(--red)", fontSize: "13px", marginBottom: 12 }}>{err}</p>}

      <div style={{ display: "flex", gap: 10, marginTop: 24 }}>
        <button
          onClick={handleSave}
          disabled={saving}
          style={{
            flex: 1, padding: "11px", background: "var(--accent)", color: "var(--bg)",
            border: "none", borderRadius: "var(--radius)", fontFamily: "inherit",
            fontSize: "14px", fontWeight: 500, cursor: "pointer",
            opacity: saving ? 0.6 : 1,
          }}
        >
          {saving ? "保存中…" : "保存する"}
        </button>
        <button
          onClick={onCancel}
          style={{
            padding: "11px 20px", background: "transparent", color: "var(--text2)",
            border: "1px solid var(--border)", borderRadius: "var(--radius)",
            fontFamily: "inherit", fontSize: "14px", cursor: "pointer",
          }}
        >
          キャンセル
        </button>
      </div>
    </div>
  );
}

// カード一覧アイテム
function CardListItem({ card, onMasteryChange, onDelete }: {
  card: Card;
  onMasteryChange: (id: number, mastery: MasteryLevel) => void;
  onDelete: (id: number) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const nextMastery = (m: MasteryLevel): MasteryLevel => (((m + 1) % 4) as MasteryLevel);

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm(`「${card.title}」を削除しますか？`)) return;
    setDeleting(true);
    await fetch(`/api/cards/${card.id}`, { method: "DELETE" });
    onDelete(card.id);
  };

  return (
    <div
      className="animate-fade-in"
      style={{
        border: "1px solid var(--border)", borderRadius: "var(--radius)",
        background: expanded ? "var(--surface)" : "var(--bg2)",
        marginBottom: 8, overflow: "hidden",
        transition: "background 0.2s ease, border-color 0.2s ease",
        borderColor: expanded ? "var(--border2)" : "var(--border)",
      }}
    >
      {/* ヘッダー行 */}
      <div
        onClick={() => setExpanded(!expanded)}
        style={{
          display: "flex", alignItems: "center", gap: 12,
          padding: "14px 16px", cursor: "pointer",
          userSelect: "none",
        }}
      >
        <span style={{
          color: "var(--accent)", fontSize: "11px", fontFamily: "'IBM Plex Mono', monospace",
          transform: expanded ? "rotate(90deg)" : "rotate(0deg)",
          transition: "transform 0.2s ease", flexShrink: 0,
        }}>▶</span>

        <span style={{ flex: 1, fontSize: "15px", fontFamily: "'Noto Serif JP', serif", fontWeight: 400 }}>
          {card.title}
        </span>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
          <MasteryBadge
            level={card.mastery as MasteryLevel}
            onClick={(e: React.MouseEvent) => {
              e.stopPropagation();
              onMasteryChange(card.id, nextMastery(card.mastery as MasteryLevel));
            }}
          />
          <button
            onClick={handleDelete}
            disabled={deleting}
            style={{
              background: "none", border: "none", color: "var(--text3)",
              cursor: "pointer", fontSize: "14px", padding: "2px 6px",
              borderRadius: 2,
            }}
            title="削除"
          >×</button>
        </div>
      </div>

      {/* 展開コンテンツ */}
      {expanded && (
        <div className="animate-slide-down" style={{ borderTop: "1px solid var(--border)", padding: "14px 16px 16px 44px" }}>
          {[card.line1, card.line2, card.line3].map((line, i) => (
            <div key={i} style={{ display: "flex", gap: 12, marginBottom: i < 2 ? 10 : 0, alignItems: "flex-start" }}>
              <span style={{
                color: "var(--accent)", fontFamily: "'IBM Plex Mono', monospace",
                fontSize: "11px", minWidth: 16, paddingTop: 2, opacity: 0.7,
              }}>{i + 1}</span>
              <p style={{ color: "var(--text2)", fontSize: "14px", lineHeight: 1.7 }}>{line}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// 復習モード
function ReviewMode({ cards }: { cards: Card[] }) {
  const [filterMastery, setFilterMastery] = useState<MasteryLevel[]>([0, 1, 2, 3]);
  const [queue, setQueue] = useState<Card[]>([]);
  const [idx, setIdx] = useState(0);
  const [revealed, setRevealed] = useState(0); // 0=なし,1=1行,2=2行,3=3行
  const [done, setDone] = useState(false);

  const filtered = cards.filter(c => filterMastery.includes(c.mastery as MasteryLevel));

  useEffect(() => {
    const shuffled = [...filtered].sort(() => Math.random() - 0.5);
    setQueue(shuffled);
    setIdx(0);
    setRevealed(0);
    setDone(false);
  }, [filterMastery, cards]);

  const card = queue[idx];

  const handleNext = async (mastery: MasteryLevel) => {
    if (!card) return;
    // masteryを更新
    await fetch(`/api/cards/${card.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mastery }),
    });

    if (idx + 1 >= queue.length) {
      setDone(true);
    } else {
      setIdx(i => i + 1);
      setRevealed(0);
    }
  };

  const restart = () => {
    const shuffled = [...filtered].sort(() => Math.random() - 0.5);
    setQueue(shuffled);
    setIdx(0);
    setRevealed(0);
    setDone(false);
  };

  const toggleFilter = (level: MasteryLevel) => {
    setFilterMastery(prev =>
      prev.includes(level) ? prev.filter(l => l !== level) : [...prev, level]
    );
  };

  return (
    <div style={{ maxWidth: 560, margin: "0 auto" }}>
      {/* フィルター */}
      <div style={{ marginBottom: 28 }}>
        <p style={{ fontSize: "11px", color: "var(--text3)", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 10 }}>
          対象フィルター
        </p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {([0, 1, 2, 3] as MasteryLevel[]).map(level => {
            const cfg = MASTERY_CONFIG[level];
            const active = filterMastery.includes(level);
            return (
              <button
                key={level}
                onClick={() => toggleFilter(level)}
                style={{
                  padding: "5px 14px", borderRadius: 2, fontSize: "12px",
                  fontFamily: "'IBM Plex Mono', monospace", cursor: "pointer",
                  border: `1px solid ${active ? cfg.color : "var(--border)"}`,
                  background: active ? cfg.bg : "transparent",
                  color: active ? cfg.color : "var(--text3)",
                  transition: "all 0.15s ease",
                }}
              >
                {cfg.short} {cfg.label}
              </button>
            );
          })}
        </div>
        <p style={{ fontSize: "12px", color: "var(--text3)", marginTop: 8 }}>
          対象: {filtered.length}枚
        </p>
      </div>

      {/* カード表示 */}
      {filtered.length === 0 ? (
        <div style={{ textAlign: "center", color: "var(--text3)", padding: "60px 0" }}>
          <p style={{ fontSize: "32px", marginBottom: 12 }}>📭</p>
          <p>対象のカードがありません</p>
        </div>
      ) : done ? (
        <div className="animate-fade-in" style={{ textAlign: "center", padding: "60px 0" }}>
          <p style={{ fontSize: "40px", marginBottom: 16 }}>🎉</p>
          <p style={{ color: "var(--accent)", fontFamily: "'Zen Antique', serif", fontSize: "20px", marginBottom: 8 }}>
            セッション完了
          </p>
          <p style={{ color: "var(--text2)", fontSize: "14px", marginBottom: 28 }}>{queue.length}枚を復習しました</p>
          <button
            onClick={restart}
            style={{
              padding: "11px 28px", background: "var(--accent)", color: "var(--bg)",
              border: "none", borderRadius: "var(--radius)", fontFamily: "inherit",
              fontSize: "14px", cursor: "pointer",
            }}
          >
            もう一度
          </button>
        </div>
      ) : card ? (
        <div className="animate-fade-in" key={card.id}>
          {/* 進捗 */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
            <div style={{ flex: 1, height: 2, background: "var(--border)", borderRadius: 1, overflow: "hidden" }}>
              <div style={{
                height: "100%", background: "var(--accent)",
                width: `${((idx) / queue.length) * 100}%`,
                transition: "width 0.3s ease",
              }} />
            </div>
            <span style={{ fontSize: "12px", color: "var(--text3)", fontFamily: "'IBM Plex Mono', monospace", flexShrink: 0 }}>
              {idx + 1} / {queue.length}
            </span>
          </div>

          {/* タイトル */}
          <div style={{
            background: "var(--surface)", border: "1px solid var(--border2)",
            borderRadius: "var(--radius)", padding: "28px 24px", marginBottom: 16,
            textAlign: "center",
          }}>
            <p style={{ fontSize: "11px", color: "var(--text3)", letterSpacing: "0.15em", textTransform: "uppercase", marginBottom: 14 }}>
              この概念は？
            </p>
            <h2 style={{
              fontFamily: "'Zen Antique', serif", fontSize: "28px",
              color: "var(--text)", letterSpacing: "0.06em",
            }}>
              {card.title}
            </h2>
          </div>

          {/* 3行エリア */}
          <div style={{
            background: "var(--bg2)", border: "1px solid var(--border)",
            borderRadius: "var(--radius)", padding: "20px 24px", marginBottom: 20,
            minHeight: 140,
          }}>
            {revealed === 0 ? (
              <p style={{ color: "var(--text3)", fontSize: "13px", textAlign: "center", paddingTop: 28 }}>
                ↓ ボタンを押して1行ずつ確認
              </p>
            ) : (
              [card.line1, card.line2, card.line3].slice(0, revealed).map((line, i) => (
                <div
                  key={i}
                  className="animate-reveal-line"
                  style={{
                    display: "flex", gap: 14, marginBottom: i < 2 ? 14 : 0,
                    animationDelay: `${i * 0}ms`,
                  }}
                >
                  <span style={{
                    color: "var(--accent)", fontFamily: "'IBM Plex Mono', monospace",
                    fontSize: "12px", minWidth: 16, paddingTop: 2, flexShrink: 0,
                  }}>{i + 1}</span>
                  <p style={{ color: "var(--text)", fontSize: "14px", lineHeight: 1.8 }}>{line}</p>
                </div>
              ))
            )}
          </div>

          {/* 操作ボタン */}
          {revealed < 3 ? (
            <button
              onClick={() => setRevealed(r => Math.min(3, r + 1) as 0 | 1 | 2 | 3)}
              style={{
                width: "100%", padding: "12px",
                background: "var(--surface2)", border: "1px solid var(--border2)",
                color: "var(--text)", borderRadius: "var(--radius)",
                fontFamily: "inherit", fontSize: "14px", cursor: "pointer",
              }}
            >
              {revealed === 0 ? "1行目を見る" : `${revealed + 1}行目を見る`}
            </button>
          ) : (
            <div>
              <p style={{ fontSize: "12px", color: "var(--text3)", textAlign: "center", marginBottom: 12, letterSpacing: "0.08em" }}>
                どのくらい覚えていましたか？
              </p>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
                {([1, 2, 3] as MasteryLevel[]).map(level => {
                  const cfg = MASTERY_CONFIG[level];
                  return (
                    <button
                      key={level}
                      onClick={() => handleNext(level)}
                      style={{
                        padding: "12px 8px", borderRadius: "var(--radius)",
                        border: `1px solid ${cfg.color}55`,
                        background: cfg.bg, color: cfg.color,
                        fontFamily: "inherit", fontSize: "13px",
                        cursor: "pointer", display: "flex",
                        flexDirection: "column", alignItems: "center", gap: 4,
                      }}
                    >
                      <span style={{ fontSize: "18px" }}>{cfg.short}</span>
                      <span>{cfg.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

// ───────────────────────────── メインページ ─────────────────────────────

export default function Home() {
  const [mode, setMode] = useState<Mode>("list");
  const [cards, setCards] = useState<Card[]>([]);
  const [loading, setLoading] = useState(true);
  const [initing, setIniting] = useState(false);
  const [dbError, setDbError] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // DB初期化
  const initDB = useCallback(async () => {
    setIniting(true);
    try {
      await fetch("/api/init", { method: "POST" });
    } catch {}
    setIniting(false);
  }, []);

  // カード取得
  const fetchCards = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/cards");
      if (!res.ok) throw new Error();
      setCards(await res.json());
      setDbError(false);
    } catch {
      setDbError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    initDB().then(fetchCards);
    // SW登録
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, [initDB, fetchCards]);

  const handleMasteryChange = async (id: number, mastery: MasteryLevel) => {
    await fetch(`/api/cards/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mastery }),
    });
    setCards(prev => prev.map(c => c.id === id ? { ...c, mastery } : c));
  };

  const filteredCards = cards.filter(c =>
    c.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // 統計
  const stats = {
    total: cards.length,
    perfect: cards.filter(c => c.mastery === 3).length,
    vague: cards.filter(c => c.mastery === 2).length,
    none: cards.filter(c => c.mastery === 1).length,
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      {/* ヘッダー */}
      <header style={{
        borderBottom: "1px solid var(--border)",
        background: "rgba(13,13,15,0.85)",
        backdropFilter: "blur(12px)",
        position: "sticky", top: 0, zIndex: 100,
      }}>
        <div style={{ maxWidth: 720, margin: "0 auto", padding: "0 20px" }}>
          <div style={{ display: "flex", alignItems: "center", height: 56, gap: 16 }}>
            <h1 style={{
              fontFamily: "'Zen Antique', serif", fontSize: "18px",
              color: "var(--accent)", letterSpacing: "0.12em", flex: 1,
            }}>三行ノート</h1>

            {/* 統計バッジ */}
            {cards.length > 0 && (
              <div style={{ display: "flex", gap: 12, fontSize: "12px", fontFamily: "'IBM Plex Mono', monospace" }}>
                <span style={{ color: "var(--green)" }}>○{stats.perfect}</span>
                <span style={{ color: "var(--yellow)" }}>△{stats.vague}</span>
                <span style={{ color: "var(--red)" }}>✕{stats.none}</span>
                <span style={{ color: "var(--text3)" }}>/{stats.total}</span>
              </div>
            )}
          </div>

          {/* タブ */}
          <div style={{ display: "flex", gap: 0, borderTop: "1px solid var(--border)" }}>
            {(["list", "review"] as const).map(m => {
              const labels = { list: "カード一覧", review: "復習モード" };
              return (
                <button
                  key={m}
                  onClick={() => { setMode(m); setSearchQuery(""); }}
                  style={{
                    padding: "10px 20px", background: "none", border: "none",
                    borderBottom: mode === m ? "2px solid var(--accent)" : "2px solid transparent",
                    color: mode === m ? "var(--accent)" : "var(--text3)",
                    fontFamily: "inherit", fontSize: "13px", cursor: "pointer",
                    letterSpacing: "0.05em",
                    marginBottom: mode === m ? -1 : 0,
                  }}
                >
                  {labels[m]}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* メインコンテンツ */}
      <main style={{ flex: 1, maxWidth: 720, margin: "0 auto", padding: "32px 20px", width: "100%" }}>
        {dbError ? (
          <div style={{ textAlign: "center", color: "var(--red)", padding: "60px 0" }}>
            <p style={{ marginBottom: 8 }}>データベースに接続できませんでした</p>
            <p style={{ fontSize: "13px", color: "var(--text3)" }}>
              環境変数 DATABASE_URL を設定してください
            </p>
          </div>
        ) : loading || initing ? (
          <div style={{ textAlign: "center", color: "var(--text3)", padding: "60px 0" }}>
            <p className="animate-pulse-soft">読み込み中…</p>
          </div>
        ) : mode === "list" ? (
          <>
            {/* 追加ボタン / フォーム */}
            {mode === "list" && (
              <div style={{ marginBottom: 28 }}>
                <button
                  onClick={() => setMode("add")}
                  style={{
                    padding: "9px 20px",
                    background: "transparent",
                    border: "1px solid var(--accent)",
                    color: "var(--accent)", borderRadius: "var(--radius)",
                    fontFamily: "inherit", fontSize: "13px", cursor: "pointer",
                    letterSpacing: "0.06em",
                  }}
                >
                  ＋ 新しいカード
                </button>
              </div>
            )}

            {/* 検索 */}
            {cards.length > 0 && (
              <input
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="概念を検索…"
                style={{
                  width: "100%", padding: "10px 14px", marginBottom: 16,
                  background: "var(--bg2)", border: "1px solid var(--border)",
                  borderRadius: "var(--radius)", color: "var(--text)",
                  fontSize: "14px", fontFamily: "inherit", outline: "none",
                }}
              />
            )}

            {/* カードリスト */}
            {filteredCards.length === 0 ? (
              <div style={{ textAlign: "center", color: "var(--text3)", padding: "60px 0" }}>
                {cards.length === 0 ? (
                  <>
                    <p style={{ fontSize: "32px", marginBottom: 16 }}>📖</p>
                    <p style={{ marginBottom: 8 }}>まだカードがありません</p>
                    <p style={{ fontSize: "13px" }}>「＋ 新しいカード」から最初の概念を追加しましょう</p>
                  </>
                ) : (
                  <p>「{searchQuery}」に一致するカードはありません</p>
                )}
              </div>
            ) : (
              filteredCards.map(card => (
                <CardListItem
                  key={card.id}
                  card={card}
                  onMasteryChange={handleMasteryChange}
                  onDelete={id => setCards(prev => prev.filter(c => c.id !== id))}
                />
              ))
            )}
          </>
        ) : mode === "add" ? (
          <AddCardForm
            onSave={card => { setCards(prev => [card, ...prev]); setMode("list"); }}
            onCancel={() => setMode("list")}
          />
        ) : (
          <ReviewMode cards={cards} />
        )}
      </main>

      {/* フッター */}
      <footer style={{
        borderTop: "1px solid var(--border)", padding: "16px 20px",
        textAlign: "center", color: "var(--text3)", fontSize: "11px",
        fontFamily: "'IBM Plex Mono', monospace", letterSpacing: "0.08em",
      }}>
        三行ノート — 凝縮された知識で記憶を鍛える
      </footer>
    </div>
  );
}
