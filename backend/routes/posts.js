import express from "express";
import Post from "../models/Post.js";

const router = express.Router();

// GET all posts
router.get("/", async (req, res, next) => {
  try {
    const posts = await Post.find().sort({ createdAt: -1 }).lean();
    res.json(posts);
  } catch (e) {
    next(e);
  }
});

// CREATE post
router.post("/", async (req, res, next) => {
  try {
    const { author, text, attachments } = req.body;
    const post = await Post.create({
      author,
      text,
      attachments: attachments || [],
    });
    res.json(post);
  } catch (e) {
    next(e);
  }
});

// SHARE (creates a post with attachments + user text)
router.post("/share", async (req, res, next) => {
  try {
    const { author, text, attachments } = req.body;
    const post = await Post.create({
      author,
      text: text || "",
      attachments: attachments || [],
    });
    res.json(post);
  } catch (e) {
    next(e);
  }
});

// YEA
router.post("/:id/yea", async (req, res, next) => {
  try {
    const { voter } = req.body;

    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: "Post not found" });

    const v = (voter || "").toLowerCase();
    if (!v) return res.status(400).json({ error: "Missing voter" });

    const already = post.voters.some((x) => (x || "").toLowerCase() === v);
    if (!already) {
      post.yeas += 1;
      post.voters.push(voter);
      await post.save();
    }

    res.json(post);
  } catch (e) {
    next(e);
  }
});

// NAY
router.post("/:id/nay", async (req, res, next) => {
  try {
    const { voter } = req.body;

    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: "Post not found" });

    const v = (voter || "").toLowerCase();
    if (!v) return res.status(400).json({ error: "Missing voter" });

    const already = post.voters.some((x) => (x || "").toLowerCase() === v);
    if (!already) {
      post.nays += 1;
      post.voters.push(voter);
      await post.save();
    }

    res.json(post);
  } catch (e) {
    next(e);
  }
});

// DELETE (author only)
router.delete("/:id", async (req, res, next) => {
  try {
    const { author } = req.body;

    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: "Post not found" });

    if (
      !author ||
      !post.author ||
      post.author.toLowerCase() !== author.toLowerCase()
    ) {
      return res.status(403).json({ error: "Not allowed" });
    }

    await Post.deleteOne({ _id: post._id });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

export default router;
