import mongoose from 'mongoose';

const historyEventSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['yea', 'nay'],
    required: true,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
});

const propSchema = new mongoose.Schema(
  {
    sourceDraftId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Draft',
      required: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
    },
    yeas: {
      type: Number,
      default: 5, // Propositions start with 5 yeas (inherited from draft threshold)
      min: 0,
    },
    nays: {
      type: Number,
      default: 0,
      min: 0,
    },
    history: [historyEventSchema],
  },
  {
    timestamps: true,
  }
);

// Index for efficient queries
propSchema.index({ createdAt: -1 });
propSchema.index({ sourceDraftId: 1 });

const Prop = mongoose.model('Prop', propSchema);

export default Prop;
