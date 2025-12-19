import { useState } from "react";
import { useWeb3 } from "../Web3Context";

export default function DraftCard({ draft, onYea, onNay, onDelete, openShare }) {
  const { account, isConnected, isAdmin } = useWeb3();

  const [isYeaing, setIsYeaing] = useState(false);
  const [isNaying, setIsNaying] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const isAuthor = account?.toLowerCase() === draft.author?.toLowerCase();

  // NOTE: drafts were supposed to allow infinite voting in your contract;
  // if your UI is still blocking, it’s usually because draft.hasVoted is being set by the hook.
  // We'll keep the same pattern you used elsewhere:
  const canVote = isConnected && (isAdmin || !draft.hasVoted);

  const handleYea = async () => {
    if (isYeaing || !canVote) return;
    setIsYeaing(true);
    try {
      await onYea(draft.id);
    } finally {
      setIsYeaing(false);
    }
  };

  const handleNay = async () => {
    if (isNaying || !canVote) return;
    setIsNaying(true);
    try {
      await onNay(draft.id);
    } finally {
      setIsNaying(false);
    }
  };

  const handleDelete = async () => {
    if (isDeleting || !isAuthor) return;
    if (!confirm("Are you sure you want to delete this draft?")) return;
    setIsDeleting(true);
    try {
      await onDelete(draft.id);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleShare = () => {
    if (!openShare) return;
    openShare({
      title: "Share Draft to Posts",
      attachments: [{ type: "draft", draftId: draft.id }],
    });
  };

  const totalVotes = (draft.yeas || 0) + (draft.nays || 0);
  const ratio =
    totalVotes > 0 ? (((draft.yeas || 0) / totalVotes) * 100).toFixed(0) : 100;

  const formatAddress = (addr) => {
    if (!addr) return "";
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  return (
    <div className="card card--draft">
      <div className="card__header">
        <span className="card__author" title={draft.author}>
          {formatAddress(draft.author)}
          {isAuthor && <span className="card__author-badge">You</span>}
        </span>
      </div>

      <p className="card__content">{draft.content}</p>

      <div className="card__meta">
        <div className="card__stats">
          <span className="card__stat">
            <span>👍</span>
            <span className="card__stat-value">{draft.yeas}</span>
            <span>yeas</span>
          </span>

          <span className="card__stat">
            <span>👎</span>
            <span className="card__stat-value">{draft.nays}</span>
            <span>nays</span>
          </span>

          <span className="card__ratio">({ratio}% approval)</span>

          {!isAdmin && draft.hasVoted && (
            <span className="card__badge card__badge--voted">✓ Voted</span>
          )}
        </div>

        {/* ✅ This block will now contain ONLY ONE Share button */}
        <div className="card__actions">
          <button
            className="btn btn--icon btn--success"
            onClick={handleYea}
            disabled={isYeaing || !canVote}
            title={
              !isConnected ? "Connect wallet to vote" :
              (!isAdmin && draft.hasVoted) ? "Already voted" :
              "Yea this draft"
            }
          >
            {isYeaing ? "..." : "👍"}
          </button>

          <button
            className="btn btn--icon btn--danger"
            onClick={handleNay}
            disabled={isNaying || !canVote}
            title={
              !isConnected ? "Connect wallet to vote" :
              (!isAdmin && draft.hasVoted) ? "Already voted" :
              "Nay this draft"
            }
          >
            {isNaying ? "..." : "👎"}
          </button>

          {/* ✅ ONE share button only (opens the modal to add commentary) */}
          <button
            className="btn btn--icon btn--muted"
            onClick={handleShare}
            disabled={!isConnected}
            title={!isConnected ? "Connect wallet to share" : "Share this draft to Posts"}
          >
            🔁
          </button>

          {isAuthor && (
            <button
              className="btn btn--icon btn--muted"
              onClick={handleDelete}
              disabled={isDeleting}
              title="Delete draft"
            >
              {isDeleting ? "..." : "🗑️"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
