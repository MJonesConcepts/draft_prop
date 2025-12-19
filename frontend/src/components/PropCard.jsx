import { useState } from "react";
import { useWeb3 } from "../Web3Context";

export default function PropCard({ prop, onYea, onNay, onDelete, openShare }) {
  const { account, isConnected } = useWeb3();

  const [isYeaing, setIsYeaing] = useState(false);
  const [isNaying, setIsNaying] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const isAuthor = account?.toLowerCase() === prop.author?.toLowerCase();
  const canVote = isConnected && !prop.hasVoted;

  const handleYea = async () => {
    if (isYeaing || !canVote) return;
    setIsYeaing(true);
    try {
      await onYea(prop.id);
    } finally {
      setIsYeaing(false);
    }
  };

  const handleNay = async () => {
    if (isNaying || !canVote) return;
    setIsNaying(true);
    try {
      await onNay(prop.id);
    } finally {
      setIsNaying(false);
    }
  };

  const handleDelete = async () => {
    if (isDeleting || !isAuthor) return;
    if (!confirm("Are you sure you want to delete this proposition?")) return;
    setIsDeleting(true);
    try {
      await onDelete(prop.id);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleShare = () => {
    if (!openShare) return;
    openShare({
      title: "Share Proposition to Posts",
      attachments: [{ type: "prop", propId: prop.id }],
    });
  };

  const totalVotes = (prop.yeas || 0) + (prop.nays || 0);
  const ratio = totalVotes > 0 ? (((prop.yeas || 0) / totalVotes) * 100).toFixed(0) : 100;

  const formatAddress = (addr) => {
    if (!addr) return "";
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  return (
    <div className="card card--prop">
      <div className="card__header">
        <span className="card__author" title={prop.author}>
          {formatAddress(prop.author)}
          {isAuthor && <span className="card__author-badge">You</span>}
        </span>
      </div>

      <p className="card__content">{prop.content}</p>

      <div className="card__meta">
        <div className="card__stats">
          <span className="card__stat">
            <span>👍</span>
            <span className="card__stat-value">{prop.yeas}</span>
            <span>yeas</span>
          </span>

          <span className="card__stat">
            <span>👎</span>
            <span className="card__stat-value">{prop.nays}</span>
            <span>nays</span>
          </span>

          <span className="card__ratio">({ratio}% approval)</span>

          {prop.hasVoted && (
            <span className="card__badge card__badge--voted">✓ Voted</span>
          )}
        </div>

        <div className="card__actions">
          <button
            className="btn btn--icon btn--success"
            onClick={handleYea}
            disabled={isYeaing || !canVote}
            title={
              !isConnected ? "Connect wallet to vote" :
              prop.hasVoted ? "Already voted" :
              "Yea this proposition"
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
              prop.hasVoted ? "Already voted" :
              "Nay this proposition"
            }
          >
            {isNaying ? "..." : "👎"}
          </button>

          {/* ✅ ONE share button */}
          <button
            className="btn btn--icon btn--muted"
            onClick={handleShare}
            disabled={!isConnected}
            title={!isConnected ? "Connect wallet to share" : "Share to Posts"}
          >
            🔁
          </button>

          {isAuthor && (
            <button
              className="btn btn--icon btn--muted"
              onClick={handleDelete}
              disabled={isDeleting}
              title="Delete proposition"
            >
              {isDeleting ? "..." : "🗑️"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
