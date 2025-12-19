import PostCard from "./PostCard";

export default function PostFeed({ posts, setPosts, openShare }) {
  if (!Array.isArray(posts) || posts.length === 0) return null;

  return (
    <div>
      {posts.map((p) => (
        <PostCard
          key={p._id || p.id}
          post={p}
          setPosts={setPosts}
          openShare={openShare}
        />
      ))}
    </div>
  );
}

