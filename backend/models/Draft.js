import mongoose from 'mongoose';

const yeaEventSchema = new mongoose.Schema({
  timestamp: {
    type: Date,
    default: Date.now,
  },
});

const nayEventSchema = new mongoose.Schema({
  timestamp: {
    type: Date,
    default: Date.now,
  },
});

const draftSchema = new mongoose.Schema(
  {
    content: {
      type: String,
      required: [true, 'Draft content is required'],
      trim: true,
      maxlength: [2000, 'Draft content cannot exceed 2000 characters'],
    },
    yeas: {
      type: Number,
      default: 0,
      min: 0,
    },
    nays: {
      type: Number,
      default: 0,
      min: 0,
    },
    yeaEvents: [yeaEventSchema],
    nayEvents: [nayEventSchema],
    propId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Prop',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Index for efficient queries
draftSchema.index({ createdAt: -1 });
draftSchema.index({ yeas: -1 });

const Draft = mongoose.model('Draft', draftSchema);

export default Draft;
