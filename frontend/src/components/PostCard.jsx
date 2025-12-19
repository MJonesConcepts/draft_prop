import { useWeb3 } from "../Web3Context";
import DraftEmbed from "./DraftEmbed";
import PropEmbed from "./PropEmbed";

export default function PostCard({ post, setPosts, openShare }) {
  const { account, isConnected } = useWeb3();

  // ✅ Mongo uses _id; old in-memory used id. Support both.
  const postId = post?._id || post?.id;

  const isAuthor =
    account && post?.author && account.toLowerCase() === post.author.toLowerCase();

  async function vote(type) {
    if (!isConnected || !account) return;
    if (!postId) return;

    const res = await fetch(`/api/posts/${postId}/${type}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ voter: account }),
    });

    if (!res.ok) {
      const txt = await res.text();
      throw new Error(txt || `Vote failed (${res.status})`);
    }

    const updated = await res.json();

    setPosts((prev) =>
      prev.map((p) => ((p._id || p.id) === postId ? updated : p))
    );
  }

  function share() {
    if (!isConnected || !account) return;
    if (!openShare) return;

    openShare({
      title: "Share Post to Posts",
      attachments: [{ type: "post", postId }],
    });
  }

  async function handleDelete() {
    if (!isAuthor) return;
    if (!postId) return;
    if (!confirm("Delete this post?")) return;

    const res = await fetch(`/api/posts/${postId}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ author: account }),
    });

    if (!res.ok) {
      const txt = await res.text();
      throw new Error(txt || `Delete failed (${res.status})`);
    }

    setPosts((prev) => prev.filter((p) => (p._id || p.id) !== postId));
  }

  const formatAddress = (addr) => {
    if (!addr) return "";
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  return (
    <div className="card">
      <div className="card__header" style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
        <small title={post.author}>{formatAddress(post.author)}</small>

        {isAuthor && (
          <button
            className="btn btn--icon btn--muted"
            onClick={() => handleDelete().catch((e) => alert(e.message))}
            title="Delete post"
          >
            🗑️
          </button>
        )}
      </div>

      <p className="card__content">{post.text}</p>

      <div className="card__actions" style={{ display: "flex", gap: 8, marginTop: 8 }}>
        <button
          className="btn btn--icon btn--success"
          onClick={() => vote("yea").catch((e) => alert(e.message))}
          disabled={!isConnected || !account || !postId}
          title={!isConnected ? "Connect wallet to vote" : "Yea this post"}
        >
          👍 {post.yeas ?? 0}
        </button>

        <button
          className="btn btn--icon btn--danger"
          onClick={() => vote("nay").catch((e) => alert(e.message))}
          disabled={!isConnected || !account || !postId}
          title={!isConnected ? "Connect wallet to vote" : "Nay this post"}
        >
          👎 {post.nays ?? 0}
        </button>

        {/* ✅ ONE share button (opens the modal so user can add commentary) */}
        <button
          className="btn btn--icon btn--muted"
          onClick={share}
          disabled={!isConnected || !account || !postId}
          title={!isConnected ? "Connect wallet to share" : "Share to Posts"}
        >
          🔁
        </button>
      </div>

      {post.attachments?.map((a, i) => {
        if (a.type === "draft") return <DraftEmbed key={i} draftId={a.draftId} />;
        if (a.type === "prop") return <PropEmbed key={i} propId={a.propId} />;
        if (a.type === "post") {
          return <div key={i} className="embed">Shared Post #{a.postId}</div>;
        }
        return null;
      })}
    </div>
  );
}
