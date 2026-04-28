import { Router } from 'express';
import auth from '../middleware/auth.js';

// Generic CRUD factory — replaces Base44's entity.list(), .filter(), .create(), .update(), .delete(), .get()
export default function crudRoutes(Model, { ownerScoped = true } = {}) {
  const router = Router();

  // List all (with optional sort via ?sort=-created_date)
  router.get('/', auth, async (req, res) => {
    try {
      const sort = req.query.sort || '-created_date';
      const filter = ownerScoped ? { created_by: req.user.email } : {};
      const docs = await Model.find(filter).sort(sort);
      res.json(docs.map(d => ({ id: d._id, ...d.toObject() })));
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Filter (POST body = filter object, query ?sort=-created_date)
  router.post('/filter', auth, async (req, res) => {
    try {
      const sort = req.query.sort || '-created_date';
      const filter = { ...req.body };
      // Convert id filters to _id for MongoDB
      if (filter.id) { filter._id = filter.id; delete filter.id; }
      const docs = await Model.find(filter).sort(sort);
      res.json(docs.map(d => ({ id: d._id, ...d.toObject() })));
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Get by ID
  router.get('/:id', auth, async (req, res) => {
    try {
      const doc = await Model.findById(req.params.id);
      if (!doc) return res.status(404).json({ error: 'Not found' });
      res.json({ id: doc._id, ...doc.toObject() });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Create
  router.post('/', auth, async (req, res) => {
    try {
      const data = { ...req.body, created_by: req.user.email };
      const doc = await Model.create(data);
      res.status(201).json({ id: doc._id, ...doc.toObject() });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Update
  router.put('/:id', auth, async (req, res) => {
    try {
      const doc = await Model.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
      if (!doc) return res.status(404).json({ error: 'Not found' });
      res.json({ id: doc._id, ...doc.toObject() });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Delete
  router.delete('/:id', auth, async (req, res) => {
    try {
      const doc = await Model.findByIdAndDelete(req.params.id);
      if (!doc) return res.status(404).json({ error: 'Not found' });
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  return router;
}
