import express from 'express';
import Draft from '../models/Draft.js';
import Prop from '../models/Prop.js';

const router = express.Router();

// GET all drafts
router.get('/', async (req, res, next) => {
  try {
    const drafts = await Draft.find()
      .sort({ createdAt: -1 })
      .populate('propId');
    res.json(drafts);
  } catch (error) {
    next(error);
  }
});

// GET single draft
router.get('/:id', async (req, res, next) => {
  try {
    const draft = await Draft.findById(req.params.id).populate('propId');
    if (!draft) {
      return res.status(404).json({ error: { message: 'Draft not found' } });
    }
    res.json(draft);
  } catch (error) {
    next(error);
  }
});

// CREATE draft
router.post('/', async (req, res, next) => {
  try {
    const { content } = req.body;
    
    if (!content || !content.trim()) {
      return res.status(400).json({ error: { message: 'Content is required' } });
    }

    const draft = new Draft({
      content: content.trim(),
    });

    await draft.save();
    console.log(`[DRAFT_CREATED] id=${draft._id}`);
    res.status(201).json(draft);
  } catch (error) {
    next(error);
  }
});

// YEA draft
router.post('/:id/yea', async (req, res, next) => {
  try {
    const draft = await Draft.findById(req.params.id);
    
    if (!draft) {
      return res.status(404).json({ error: { message: 'Draft not found' } });
    }

    draft.yeas += 1;
    draft.yeaEvents.push({ timestamp: new Date() });

    console.log(`[DRAFT_YEA] id=${draft._id} yeas=${draft.yeas}`);

    // Check threshold for prop creation (5 yeas and no prop yet)
    if (draft.yeas === 5 && !draft.propId) {
      const prop = new Prop({
        sourceDraftId: draft._id,
        content: draft.content,
        yeas: 5, // Start with 5 yeas
      });
      await prop.save();
      draft.propId = prop._id;
      
      console.log(`[PROP_CREATED] id=${prop._id} from draft=${draft._id}`);
    }

    await draft.save();
    
    // Return populated draft
    const populatedDraft = await Draft.findById(draft._id).populate('propId');
    res.json(populatedDraft);
  } catch (error) {
    next(error);
  }
});

// NAY draft
router.post('/:id/nay', async (req, res, next) => {
  try {
    const draft = await Draft.findById(req.params.id);
    
    if (!draft) {
      return res.status(404).json({ error: { message: 'Draft not found' } });
    }

    draft.nays += 1;
    draft.nayEvents.push({ timestamp: new Date() });

    console.log(`[DRAFT_NAY] id=${draft._id} nays=${draft.nays}`);

    await draft.save();
    
    // Return populated draft
    const populatedDraft = await Draft.findById(draft._id).populate('propId');
    res.json(populatedDraft);
  } catch (error) {
    next(error);
  }
});

// DELETE draft
router.delete('/:id', async (req, res, next) => {
  try {
    const draft = await Draft.findById(req.params.id);
    
    if (!draft) {
      return res.status(404).json({ error: { message: 'Draft not found' } });
    }

    // Also delete associated prop if exists
    if (draft.propId) {
      await Prop.findByIdAndDelete(draft.propId);
    }

    await Draft.findByIdAndDelete(req.params.id);
    console.log(`[DRAFT_DELETED] id=${req.params.id}`);
    res.json({ message: 'Draft deleted successfully' });
  } catch (error) {
    next(error);
  }
});

export default router;
