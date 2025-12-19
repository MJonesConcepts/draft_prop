import { useState } from "react";
import { useWeb3 } from "../Web3Context";

export default function CreatePostForm({ onCreated }) {
  const { account } = useWeb3();
  const [text, setText] = useState("");

  async function submit() {
    const res = await fetch("/api/posts", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    author: account,
    text,
    attachments: initialAttachments,
  }),
});

if (!res.ok) {
  const txt = await res.text();
  throw new Error(`POST /api/posts failed (${res.status}): ${txt || "No body"}`);
}

const post = await res.json();
onCreated?.(post);
  }

  return (
    <div className="card">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Write a post..."
      />
      <button onClick={submit} disabled={!text.trim()}>
        Post
      </button>
    </div>
  );
}
