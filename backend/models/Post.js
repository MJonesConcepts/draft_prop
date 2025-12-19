import mongoose from "mongoose";

const AttachmentSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["post", "draft", "prop"], required: true },
    postId: String,
    draftId: String,
    propId: String,
  },
  { _id: false }
);

const PostSchema = new mongoose.Schema(
  {
    author: { type: String, required: true }, // wallet address
    text: { type: String, default: "" },
    attachments: { type: [AttachmentSchema], default: [] },
    yeas: { type: Number, default: 0 },
    nays: { type: Number, default: 0 },
    voters: { type: [String], default: [] },
  },
  { timestamps: true }
);

export default mongoose.model("Post", PostSchema);
