import { useDrafts, useProps, useToast } from "../hooks";
import { useWeb3 } from "../Web3Context";
import PostFeed from "../components/PostFeed";
import DraftCard from "../components/DraftCard";
import PropCard from "../components/PropCard";
import ShareToPostModal from "../components/ShareToPostModal";
import WalletButton from "../components/WalletButton";
import Toast from "../components/Toast";
import ComposerTabs from "../components/ComposerTabs";
import { useState, useEffect } from "react";

export default function Home() {
  const { account, isConnected, contract, getNetwork, error: web3Error, isAdmin } = useWeb3();

  const {
    drafts,
    loading: draftsLoading,
    error: draftsError,
    createDraft,
    yeaDraft,
    nayDraft,
    deleteDraft,
    refetch: refetchDrafts,
  } = useDrafts();

  const {
    props,
    loading: propsLoading,
    error: propsError,
    yeaProp,
    nayProp,
    deleteProp,
    refetch: refetchProps,
    createProposition,
  } = useProps();

  const { toasts, addToast } = useToast();
  
const [shareOpen, setShareOpen] = useState(false);
const [sharePayload, setSharePayload] = useState(null); 
// sharePayload = { title, attachments }

const openShare = ({ title, attachments }) => {
  setSharePayload({ title, attachments });
  setShareOpen(true);
};

const closeShare = () => {
  setShareOpen(false);
  setSharePayload(null);
};

const shareToPosts = async (text) => {
  if (!account || !sharePayload) return;

  const res = await fetch("/api/posts/share", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      author: account,
      text,
      attachments: sharePayload.attachments,
    }),
  });

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(txt || `Share failed (${res.status})`);
  }

  const newPost = await res.json();
  setPosts((prev) => [newPost, ...prev]);
  closeShare();
};


  // ✅ Posts state MUST be declared before any useEffect uses setPosts
  const [posts, setPosts] = useState([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [postsError, setPostsError] = useState(null);

  // ✅ Single posts loader (only ONE)
  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        setPostsLoading(true);
        setPostsError(null);

        const res = await fetch("/api/posts");
        if (!res.ok) throw new Error(`GET /api/posts failed (${res.status})`);

        const data = await res.json();
        if (mounted) setPosts(Array.isArray(data) ? data : []);
      } catch (e) {
        if (mounted) setPostsError(e.message || "Failed to load posts");
      } finally {
        if (mounted) setPostsLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  const handleCreateDraft = async (content) => {
    try {
      await createDraft(content);
      addToast("Draft created on-chain! 🎉", "success");
    } catch (error) {
      addToast(error.reason || error.message, "error");
    }
  };

  const handleYeaDraft = async (id) => {
    try {
      await yeaDraft(id);
      addToast("Yea recorded on-chain!", "success");
    } catch (error) {
      addToast(error.reason || error.message, "error");
    }
  };

  const handleNayDraft = async (id) => {
    try {
      await nayDraft(id);
      addToast("Nay recorded on-chain!", "success");
    } catch (error) {
      addToast(error.reason || error.message, "error");
    }
  };

  const handleDeleteDraft = async (id) => {
    try {
      await deleteDraft(id);
      addToast("Draft deleted", "success");
    } catch (error) {
      addToast(error.reason || error.message, "error");
    }
  };

  const handleAdminCreateProposition = async (content) => {
    try {
      await createProposition(content);
      addToast("Proposition created! 📜", "success");
    } catch (error) {
      addToast(error.reason || error.message, "error");
    }
  };

  const handleYeaProp = async (id) => {
    try {
      await yeaProp(id);
      addToast("Yea recorded on-chain!", "success");
    } catch (error) {
      addToast(error.reason || error.message, "error");
    }
  };

  const handleNayProp = async (id) => {
    try {
      await nayProp(id);
      addToast("Nay recorded on-chain!", "success");
    } catch (error) {
      addToast(error.reason || error.message, "error");
    }
  };

  const handleDeleteProp = async (id) => {
    try {
      await deleteProp(id);
      addToast("Proposition deleted", "success");
      refetchDrafts();
    } catch (error) {
      addToast(error.reason || error.message, "error");
    }
  };

  const network = getNetwork();

  return (
    <div className="app">
      <header className="header">
        <div className="header__top">
          <WalletButton />
        </div>
        <h1 className="header__title">Drafts & Propositions</h1>
        <p className="header__subtitle">
          Decentralized voting on the blockchain. Draft ideas. Earn yeas. Become a proposition at 5 yeas.
        </p>
        {isConnected && <p className="header__network">Connected to {network.name}</p>}
      </header>

      {web3Error && <div className="error-banner">⚠️ {web3Error}</div>}

      {!contract && isConnected && (
        <div className="error-banner">
          ⚠️ Contract not found on this network. Please switch to a supported network.
        </div>
      )}

      <main className="main main--two-col">
        {/* LEFT COLUMN */}
        <div className="column column--left">
          {/* 📰 Posts */}
          <section className="section">
            <div className="section__header">
              <div className="section__icon">🗨️</div>
              <h2 className="section__title">Posts</h2>
            </div>

            <ComposerTabs
              onPostCreated={(post) => setPosts((prev) => [post, ...prev])}
              onDraftCreated={handleCreateDraft}
            />

            {postsLoading && (
              <div className="loading">
                <div className="loading__spinner" />
              </div>
            )}

            {postsError && (
              <div className="empty-state">
                <p className="empty-state__text" style={{ color: "var(--danger)" }}>
                  Error: {postsError}
                </p>
              </div>
            )}

            {!postsLoading && !postsError && posts.length === 0 && (
              <div className="empty-state">
                <div className="empty-state__icon">🗨️</div>
                <p className="empty-state__text">No posts yet.</p>
              </div>
            )}

            <PostFeed posts={posts} setPosts={setPosts} openShare={openShare} />
          </section>
        </div>

        {/* RIGHT COLUMN */}
        <div className="column column--right">
          {/* 📜 Propositions (FIRST) */}
          <section className="section">
            <div className="section__header">
              {isConnected && isAdmin && (
                <AdminCreateProposition onCreate={handleAdminCreateProposition} />
              )}
              <div className="section__icon section__icon--props"></div>
              <h2 className="section__title">Propositions</h2>
            </div>

            {isConnected && isAdmin && (
              <div className="admin-banner">🛡 You are signed in as Admin</div>
            )}

            {propsLoading && (
              <div className="loading">
                <div className="loading__spinner" />
              </div>
            )}

            {propsError && (
              <div className="empty-state">
                <p className="empty-state__text" style={{ color: "var(--danger)" }}>
                  Error: {propsError}
                </p>
                <button className="btn btn--secondary" onClick={refetchProps}>
                  Try Again
                </button>
              </div>
            )}

            {!propsLoading && !propsError && props.length === 0 && (
              <div className="empty-state">
                <div className="empty-state__icon">📜</div>
                <p className="empty-state__text">
                  No propositions yet. Drafts become propositions when they reach 5 yeas!
                </p>
              </div>
            )}

            {!propsLoading &&
              !propsError &&
              props.map((prop) => (
                <PropCard
                  key={prop.id}
                  prop={prop}
                  onYea={handleYeaProp}
                  onNay={handleNayProp}
                  onDelete={handleDeleteProp}
                  openShare={openShare}
                />
              ))}
          </section>

          {/* 📝 Drafts (SECOND) */}
          <section className="section">
            <div className="section__header">
              <div className="section__icon section__icon--drafts"></div>
              <h2 className="section__title">Drafts</h2>
            </div>

            {draftsError && (
              <div className="empty-state">
                <p className="empty-state__text" style={{ color: "var(--danger)" }}>
                  Error: {draftsError}
                </p>
                <button className="btn btn--secondary" onClick={refetchDrafts}>
                  Try Again
                </button>
              </div>
            )}

            {!draftsLoading && !draftsError && drafts.length === 0 && (
              <div className="empty-state">
                <p className="empty-state__text">
                  {isConnected
                    ? "No drafts yet. Create the first one!"
                    : "Connect your wallet to see and create drafts"}
                </p>
              </div>
            )}

            {!draftsLoading &&
              !draftsError &&
              drafts.map((draft) => (
                <DraftCard
                  key={draft.id}
                  draft={draft}
                  onYea={handleYeaDraft}
                  onNay={handleNayDraft}
                  onDelete={handleDeleteDraft}
                  openShare={openShare}
                />
              ))}
          </section>
        </div>
      </main>

      <ShareToPostModal
        open={shareOpen}
        onClose={closeShare}
        onShare={(text) => {
          shareToPosts(text).catch((e) => {
            console.error(e);
            addToast(e.message || "Failed to share", "error");
          });
        }}
        title={sharePayload?.title || "Share to Posts"}
      />

      <Toast toasts={toasts} />
    </div>
  );
}

function AdminCreateProposition({ onCreate }) {
  const [content, setContent] = useState("");

  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <h3 style={{ marginTop: 0 }}>Admin: Create Proposition</h3>

      <textarea
        rows={4}
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Write a proposition..."
        style={{ width: "100%", marginBottom: 8 }}
      />

      <button
        className="btn btn--primary"
        onClick={() => {
          const text = content.trim();
          if (!text) return;
          onCreate(text);
          setContent("");
        }}
        disabled={!content.trim()}
      >
        Create Proposition
      </button>
    </div>
  );
}
