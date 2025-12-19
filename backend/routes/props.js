import express from 'express';
import Prop from '../models/Prop.js';

const router = express.Router();

// GET all props
router.get('/', async (req, res, next) => {
  try {
    const props = await Prop.find()
      .sort({ createdAt: -1 })
      .populate('sourceDraftId');
    res.json(props);
  } catch (error) {
    next(error);
  }
});

// GET single prop
router.get('/:id', async (req, res, next) => {
  try {
    const prop = await Prop.findById(req.params.id).populate('sourceDraftId');
    if (!prop) {
      return res.status(404).json({ error: { message: 'Proposition not found' } });
    }
    res.json(prop);
  } catch (error) {
    next(error);
  }
});

// GET prop insights (detailed analytics)
router.get('/:id/insights', async (req, res, next) => {
  try {
    const prop = await Prop.findById(req.params.id).populate('sourceDraftId');
    if (!prop) {
      return res.status(404).json({ error: { message: 'Proposition not found' } });
    }

    const insights = {
      prop: {
        id: prop._id,
        content: prop.content,
        yeas: prop.yeas,
        nays: prop.nays,
        ratio: prop.yeas + prop.nays > 0 
          ? ((prop.yeas / (prop.yeas + prop.nays)) * 100).toFixed(1) 
          : 100,
        createdAt: prop.createdAt,
        historyCount: prop.history.length,
      },
      sourceDraft: prop.sourceDraftId ? {
        id: prop.sourceDraftId._id,
        content: prop.sourceDraftId.content,
        yeas: prop.sourceDraftId.yeas,
        nays: prop.sourceDraftId.nays,
        createdAt: prop.sourceDraftId.createdAt,
        yeaEventsCount: prop.sourceDraftId.yeaEvents?.length || 0,
        nayEventsCount: prop.sourceDraftId.nayEvents?.length || 0,
      } : null,
      engagement: {
        totalVotes: prop.yeas + prop.nays,
        recentActivity: prop.history.slice(-10),
      },
    };

    res.json(insights);
  } catch (error) {
    next(error);
  }
});

// YEA prop
router.post('/:id/yea', async (req, res, next) => {
  try {
    const prop = await Prop.findById(req.params.id);
    
    if (!prop) {
      return res.status(404).json({ error: { message: 'Proposition not found' } });
    }

    prop.yeas += 1;
    prop.history.push({ type: 'yea', timestamp: new Date() });

    await prop.save();
    console.log(`[PROP_YEA] id=${prop._id} yeas=${prop.yeas}`);
    
    res.json(prop);
  } catch (error) {
    next(error);
  }
});

// NAY prop
router.post('/:id/nay', async (req, res, next) => {
  try {
    const prop = await Prop.findById(req.params.id);
    
    if (!prop) {
      return res.status(404).json({ error: { message: 'Proposition not found' } });
    }

    prop.nays += 1;
    prop.history.push({ type: 'nay', timestamp: new Date() });

    await prop.save();
    console.log(`[PROP_NAY] id=${prop._id} nays=${prop.nays}`);
    
    res.json(prop);
  } catch (error) {
    next(error);
  }
});

// DELETE prop
router.delete('/:id', async (req, res, next) => {
  try {
    const prop = await Prop.findById(req.params.id);
    
    if (!prop) {
      return res.status(404).json({ error: { message: 'Proposition not found' } });
    }

    // Remove propId reference from source draft
    const Draft = (await import('../models/Draft.js')).default;
    await Draft.findByIdAndUpdate(prop.sourceDraftId, { propId: null });

    await Prop.findByIdAndDelete(req.params.id);
    console.log(`[PROP_DELETED] id=${req.params.id}`);
    res.json({ message: 'Proposition deleted successfully' });
  } catch (error) {
    next(error);
  }
});

export default router;
