import { useState } from "react";
import { useWeb3 } from "../Web3Context";

export default function ComposerTabs({ onPostCreated, onDraftCreated }) {
  const { account, isConnected } = useWeb3();

  const [tab, setTab] = useState("post"); // "post" | "draft"
  const [text, setText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const submitPost = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const bodyText = text.trim();
    if (!bodyText) return;

    if (!isConnected || !account) {
      setError("Connect your wallet to post.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          author: account,
          text: bodyText,
          attachments: [],
        }),
      });

      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || `POST /api/posts failed (${res.status})`);
      }

      const created = await res.json();
      onPostCreated?.(created);
      setText("");
    } catch (err) {
      console.error(err);
      setError(err.message || "Failed to create post");
    } finally {
      setIsSubmitting(false);
    }
  };

  const submitDraft = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const bodyText = text.trim();
    if (!bodyText) return;

    if (!isConnected || !account) {
      setError("Connect your wallet to create a draft.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await onDraftCreated?.(bodyText);
      setText("");
    } catch (err) {
      console.error(err);
      setError(err?.reason || err?.message || "Failed to create draft");
    } finally {
      setIsSubmitting(false);
    }
  };

  const onSubmit = tab === "post" ? submitPost : submitDraft;

  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <button
          type="button"
          className={`btn ${tab === "post" ? "btn--primary" : "btn--secondary"}`}
          onClick={() => setTab("post")}
        >
          Post
        </button>
        <button
          type="button"
          className={`btn ${tab === "draft" ? "btn--primary" : "btn--secondary"}`}
          onClick={() => setTab("draft")}
        >
          Draft
        </button>
      </div>

      <form onSubmit={onSubmit}>
        <textarea
          rows={4}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={tab === "post" ? "Write a post..." : "Write a draft for voting..."}
          style={{ width: "100%", marginBottom: 10 }}
        />

        {error && (
          <div className="error-banner" style={{ marginBottom: 10 }}>
            ⚠️ {error}
          </div>
        )}

        <button
          className="btn btn--primary"
          type="submit"
          disabled={isSubmitting || !text.trim()}
          title={!text.trim() ? "Write something first" : ""}
        >
          {isSubmitting ? "..." : tab === "post" ? "Post" : "Create Draft"}
        </button>
      </form>
    </div>
  );
}
