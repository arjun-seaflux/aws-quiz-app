import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, ClipboardCopy, Download, Eye, EyeOff, Facebook, Linkedin, Link2, Mail, MessageCircle, Send, Share2, Twitter } from "lucide-react";
import { formatDuration } from "../utils/format.js";

const W = 1080, H = 1350;
const FONT = '"Inter", "IBM Plex Sans", system-ui, -apple-system, "Segoe UI", sans-serif';

// Card palettes: [bg from, bg to, accent, ink, panel]
const THEMES = {
  indigo: { label: "Indigo", from: "#5b78ff", to: "#2f45d6", accent: "#ffd166", ink: "#ffffff", sub: "rgba(255,255,255,.78)", panel: "rgba(255,255,255,.14)", me: "rgba(255,255,255,.30)" },
  midnight: { label: "Midnight", from: "#1d2433", to: "#0b0f19", accent: "#7f95ff", ink: "#f3f6ff", sub: "rgba(243,246,255,.70)", panel: "rgba(255,255,255,.07)", me: "rgba(127,149,255,.30)" },
  sunset: { label: "Sunset", from: "#ff8a5c", to: "#d6336c", accent: "#fff3bf", ink: "#ffffff", sub: "rgba(255,255,255,.82)", panel: "rgba(255,255,255,.16)", me: "rgba(255,255,255,.32)" },
  forest: { label: "Forest", from: "#2fbf8a", to: "#0b6b53", accent: "#fff3bf", ink: "#ffffff", sub: "rgba(255,255,255,.80)", panel: "rgba(255,255,255,.15)", me: "rgba(255,255,255,.30)" },
};
const MEDAL = { 1: "#ffc83d", 2: "#d5dbe6", 3: "#e0975b" };

const ordinal = (n) => { const s = ["th", "st", "nd", "rd"], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fit(ctx, text, maxW) {
  if (ctx.measureText(text).width <= maxW) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(t + "…").width > maxW) t = t.slice(0, -1);
  return t.trimEnd() + "…";
}

function draw(canvas, d, themeKey) {
  const t = THEMES[themeKey];
  const ctx = canvas.getContext("2d");
  canvas.width = W; canvas.height = H;

  // Background + soft shapes
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, t.from); g.addColorStop(1, t.to);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "rgba(255,255,255,.07)";
  ctx.beginPath(); ctx.arc(W - 120, 160, 300, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(80, H - 220, 260, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.05)";
  ctx.beginPath(); ctx.arc(W / 2, 640, 430, 0, Math.PI * 2); ctx.fill();

  ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";

  // Header
  ctx.fillStyle = t.ink; ctx.font = `800 40px ${FONT}`;
  ctx.fillText("AWS Quiz", W / 2, 110);
  ctx.fillStyle = t.sub; ctx.font = `600 26px ${FONT}`;
  ctx.fillText(`DVA-C02  ·  COMPETITION  ·  ${d.code}`, W / 2, 156);

  // Rank medal
  const cx = W / 2, cy = 365, R = 140;
  const medal = MEDAL[d.rank] || t.panel;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.28)"; ctx.shadowBlur = 50; ctx.shadowOffsetY = 20;
  ctx.fillStyle = d.rank <= 3 ? medal : "rgba(255,255,255,.2)";
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.lineWidth = 10; ctx.strokeStyle = "rgba(255,255,255,.55)";
  ctx.beginPath(); ctx.arc(cx, cy, R - 18, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = d.rank <= 3 ? "#3a2a05" : t.ink;
  ctx.font = `800 130px ${FONT}`; ctx.fillText(ordinal(d.rank), cx, cy + 38);
  ctx.font = `700 26px ${FONT}`; ctx.fillStyle = d.rank <= 3 ? "rgba(58,42,5,.75)" : t.sub;
  ctx.fillText(`OF ${d.total} PLAYER${d.total === 1 ? "" : "S"}`, cx, cy + 84);

  // Headline
  ctx.fillStyle = t.ink; ctx.font = `800 56px ${FONT}`;
  const headline = d.rank === 1 && d.total > 1 ? "I won the round!" : d.rank <= 3 && d.total > 2 ? "On the podium!" : d.total === 1 ? "Round complete" : "Great round!";
  ctx.fillText(headline, cx, 585);

  // Score
  ctx.fillStyle = t.accent; ctx.font = `800 150px ${FONT}`;
  ctx.fillText(`${d.scorePct}%`, cx, 730);
  ctx.fillStyle = t.sub; ctx.font = `600 32px ${FONT}`;
  ctx.fillText(`${d.correct}/${d.questions} correct  ·  ${formatDuration(d.timeTaken)}`, cx, 782);

  // Mini leaderboard
  const rows = d.rows.slice(0, 4);
  const px = 90, pw = W - 180, rowH = 74, py = 822;
  const ph = rows.length * rowH + 28;
  ctx.fillStyle = t.panel; rr(ctx, px, py, pw, ph, 34); ctx.fill();
  rows.forEach((p, i) => {
    const y = py + 14 + i * rowH;
    if (p.isMe) { ctx.fillStyle = t.me; rr(ctx, px + 12, y + 4, pw - 24, rowH - 8, 24); ctx.fill(); }
    // rank chip
    ctx.fillStyle = MEDAL[p.rank] || "rgba(255,255,255,.22)";
    ctx.beginPath(); ctx.arc(px + 58, y + rowH / 2, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = MEDAL[p.rank] ? "#3a2a05" : t.ink; ctx.font = `800 26px ${FONT}`; ctx.textAlign = "center";
    ctx.fillText(String(p.rank), px + 58, y + rowH / 2 + 9);
    // name
    ctx.textAlign = "left"; ctx.fillStyle = t.ink; ctx.font = `${p.isMe ? 800 : 600} 31px ${FONT}`;
    ctx.fillText(fit(ctx, p.name, pw - 330), px + 104, y + rowH / 2 + 11);
    // score
    ctx.textAlign = "right"; ctx.font = `800 32px ${FONT}`;
    ctx.fillText(`${p.scorePct}%`, px + pw - 36, y + rowH / 2 + 11);
  });
  ctx.textAlign = "center";
  if (d.rows.length > rows.length) {
    ctx.fillStyle = t.sub; ctx.font = `600 24px ${FONT}`;
    ctx.fillText(`+ ${d.rows.length - rows.length} more`, cx, py + ph + 42);
  }

  // Footer
  ctx.fillStyle = t.ink; ctx.font = `700 34px ${FONT}`;
  ctx.fillText("Think you can beat me?", cx, H - 96);
  ctx.fillStyle = t.sub; ctx.font = `600 28px ${FONT}`;
  ctx.fillText(d.host, cx, H - 52);
}

export default function ShareResult({ me, players, room, code, finished }) {
  const canvasRef = useRef(null);
  const [theme, setTheme] = useState(() => { try { return localStorage.getItem("share_theme") || "indigo"; } catch { return "indigo"; } });
  const [names, setNames] = useState(true);
  const [note, setNote] = useState("");
  const [copied, setCopied] = useState("");
  const [fontsReady, setFontsReady] = useState(false);

  useEffect(() => { (document.fonts?.ready ?? Promise.resolve()).then(() => setFontsReady(true)); }, []);

  const data = useMemo(() => {
    const done = players.filter((p) => p.finished).sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99));
    return {
      code, host: window.location.host,
      rank: me.rank ?? (done.findIndex((p) => p.isMe) + 1 || 1),
      total: done.length, scorePct: me.scorePct, correct: me.correct, questions: room.questionCount, timeTaken: me.timeTaken,
      rows: done.map((p, i) => ({ ...p, rank: p.rank ?? i + 1, name: p.isMe || names ? p.name : `Player ${p.rank ?? i + 1}` })),
    };
  }, [me, players, room.questionCount, code, names]);

  useEffect(() => { if (fontsReady && canvasRef.current) draw(canvasRef.current, data, theme); }, [data, theme, fontsReady]);

  const pickTheme = (k) => { setTheme(k); try { localStorage.setItem("share_theme", k); } catch { /* ignore */ } };
  const flash = (msg) => { setNote(msg); setTimeout(() => setNote(""), 2600); };

  const text = `I finished ${ordinal(data.rank)} of ${data.total} in an AWS Developer Associate (DVA-C02) quiz competition with ${data.scorePct}% (${data.correct}/${data.questions}) in ${formatDuration(data.timeTaken)}! Think you can beat me?`;
  const url = window.location.origin;

  const toBlob = useCallback(() => new Promise((res) => canvasRef.current.toBlob(res, "image/png")), []);

  const download = async () => {
    const blob = await toBlob(); if (!blob) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = `aws-quiz-${code}-result.png`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    flash("Image saved.");
  };

  const copyImage = async () => {
    try {
      const blob = await toBlob();
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      flash("Image copied — paste it into your post.");
    } catch { flash("Your browser can't copy images — use Download instead."); }
  };

  const copyText = async () => {
    try { await navigator.clipboard.writeText(`${text} ${url}`); setCopied("text"); setTimeout(() => setCopied(""), 1800); } catch { /* ignore */ }
  };

  const nativeShare = async () => {
    try {
      const blob = await toBlob();
      const file = new File([blob], `aws-quiz-${code}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text: `${text} ${url}` });
      else if (navigator.share) await navigator.share({ text, url });
      else await download();
    } catch (e) { if (e?.name !== "AbortError") flash("Couldn't open the share sheet."); }
  };

  const enc = encodeURIComponent;
  const links = [
    { name: "WhatsApp", Icon: MessageCircle, href: `https://wa.me/?text=${enc(`${text} ${url}`)}` },
    { name: "X", Icon: Twitter, href: `https://twitter.com/intent/tweet?text=${enc(text)}&url=${enc(url)}` },
    { name: "LinkedIn", Icon: Linkedin, href: `https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}` },
    { name: "Facebook", Icon: Facebook, href: `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}&quote=${enc(text)}` },
    { name: "Telegram", Icon: Send, href: `https://t.me/share/url?url=${enc(url)}&text=${enc(text)}` },
    { name: "Email", Icon: Mail, href: `mailto:?subject=${enc("My AWS Quiz result")}&body=${enc(`${text}\n\n${url}`)}` },
  ];

  return (
    <section className="card share" aria-labelledby="share-h">
      <h2 className="section-title" id="share-h"><Share2 size={18} /> Share your result</h2>
      <div className="share-grid">
        <div className="share-preview">
          <canvas ref={canvasRef} width={W} height={H} aria-label="Your result card" />
        </div>
        <div className="share-side">
          <p className="muted small">
            {finished ? "Save the card or post it straight to your socials." : "Standings may still change while others finish — share once the round ends for the final rank."}
          </p>

          <div className="share-group">
            <span className="share-label">Style</span>
            <div className="swatches" role="radiogroup" aria-label="Card style">
              {Object.entries(THEMES).map(([k, v]) => (
                <button key={k} role="radio" aria-checked={theme === k} aria-label={v.label} title={v.label}
                  className={`swatch ${theme === k ? "on" : ""}`} style={{ background: `linear-gradient(135deg, ${v.from}, ${v.to})` }} onClick={() => pickTheme(k)}>
                  {theme === k && <Check size={14} />}
                </button>
              ))}
            </div>
            <button className="btn btn-sm" onClick={() => setNames((n) => !n)} aria-pressed={!names}>
              {names ? <Eye size={15} /> : <EyeOff size={15} />} {names ? "Names shown" : "Names hidden"}
            </button>
          </div>

          <div className="share-actions">
            <button className="btn btn-primary" onClick={nativeShare}><Share2 size={16} /> Share image</button>
            <button className="btn" onClick={download}><Download size={16} /> Download</button>
            <button className="btn" onClick={copyImage}><ClipboardCopy size={16} /> Copy image</button>
            <button className="btn" onClick={copyText}>{copied === "text" ? <Check size={16} /> : <Link2 size={16} />} {copied === "text" ? "Copied" : "Copy text"}</button>
          </div>

          <div className="share-group">
            <span className="share-label">Post to</span>
            <div className="share-social">
              {links.map(({ name, Icon, href }) => (
                <a key={name} className="share-chip" href={href} target="_blank" rel="noopener noreferrer"><Icon size={16} /> {name}</a>
              ))}
            </div>
            <p className="muted small">Social sites can't attach the picture for you — download it first, then add it to your post.</p>
          </div>
          <p className="share-note" role="status">{note}</p>
        </div>
      </div>
    </section>
  );
}
