import { useEffect, useState } from "react";

export default function ShareToPostModal({
  open,
  onClose,
  onShare,
  title = "Share to Posts",
  defaultText = "",
}) {
  const [text, setText] = useState(defaultText);

  useEffect(() => {
    if (open) setText(defaultText);
  }, [open, defaultText]);

  if (!open) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.55)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
        zIndex: 9999,
      }}
      onClick={onClose}
    >
      <div
        className="card"
        style={{ width: "min(720px, 100%)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 style={{ marginTop: 0 }}>{title}</h3>

        <textarea
          rows={4}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Add your thoughts…"
          style={{ width: "100%", marginBottom: 12 }}
        />

        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <button className="btn btn--secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn btn--primary"
            onClick={() => onShare(text.trim())}
            disabled={!text.trim()}
            title={!text.trim() ? "Write something to share" : "Share to Posts"}
          >
            Share
          </button>
        </div>
      </div>
    </div>
  );
}
