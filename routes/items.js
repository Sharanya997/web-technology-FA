const express = require('express');
const router = express.Router();
const { statements } = require('../config/db');
const { validateItem, validateStatus } = require('../middleware/validation');

// GET all lost items
router.get('/lost', (req, res, next) => {
    try {
        const items = statements.getLostItems.all();
        res.json(items);
    } catch (error) {
        next(error);
    }
});

// GET all found items
router.get('/found', (req, res, next) => {
    try {
        const items = statements.getFoundItems.all();
        res.json(items);
    } catch (error) {
        next(error);
    }
});

// GET single item by ID
router.get('/item/:id', (req, res, next) => {
    try {
        const item = statements.getItemById.get(req.params.id);
        
        if (!item) {
            return res.status(404).json({ error: 'Item not found' });
        }
        
        res.json(item);
    } catch (error) {
        next(error);
    }
});

// POST new item
router.post('/item', validateItem, (req, res, next) => {
    try {
        const { title, description, category, location, date, contact_info } = req.body;
        
        const result = statements.insertItem.run(
            title, description, category, location, date, contact_info
        );
        
        // Get the newly created item
        const newItem = statements.getItemById.get(result.lastInsertRowid);
        
        res.status(201).json({ 
            message: 'Item reported successfully',
            item: newItem
        });
    } catch (error) {
        next(error);
    }
});

// PUT update item status
router.put('/item/:id/status', validateStatus, (req, res, next) => {
    try {
        const { status } = req.body;
        
        // First check if item exists
        const item = statements.getItemById.get(req.params.id);
        if (!item) {
            return res.status(404).json({ error: 'Item not found' });
        }
        
        const result = statements.updateStatus.run(status, req.params.id);
        
        // Get updated item
        const updatedItem = statements.getItemById.get(req.params.id);
        
        res.json({ 
            message: 'Status updated successfully',
            item: updatedItem
        });
    } catch (error) {
        next(error);
    }
});

// DELETE item
router.delete('/item/:id', (req, res, next) => {
    try {
        // First check if item exists
        const item = statements.getItemById.get(req.params.id);
        if (!item) {
            return res.status(404).json({ error: 'Item not found' });
        }
        
        const result = statements.deleteItem.run(req.params.id);
        
        res.json({ 
            message: 'Item deleted successfully',
            deletedItem: item
        });
    } catch (error) {
        next(error);
    }
});

// GET items by status
router.get('/items/status/:status', (req, res, next) => {
    try {
        const items = statements.getItemsByStatus.all(req.params.status);
        res.json(items);
    } catch (error) {
        next(error);
    }
});

// GET recent items
router.get('/items/recent/:limit?', (req, res, next) => {
    try {
        const limit = parseInt(req.params.limit) || 10;
        const items = statements.getRecentItems.all(limit);
        res.json(items);
    } catch (error) {
        next(error);
    }
});

// SEARCH items
router.get('/items/search', (req, res, next) => {
    try {
        const { q, category } = req.query;
        
        if (!q || q.length < 2) {
            return res.status(400).json({ error: 'Search query must be at least 2 characters' });
        }
        
        const searchTerm = `%${q}%`;
        
        let items;
        if (category && (category === 'lost' || category === 'found')) {
            items = statements.searchItemsByCategory.all(
                searchTerm, searchTerm, searchTerm, category
            );
        } else {
            items = statements.searchItems.all(
                searchTerm, searchTerm, searchTerm
            );
        }
        
        res.json(items);
    } catch (error) {
        next(error);
    }
});

// GET statistics
router.get('/stats', (req, res, next) => {
    try {
        const stats = statements.countByCategory.all();
        
        // Format statistics
        const formatted = {
            lost: { active: 0, claimed: 0, resolved: 0, total: 0 },
            found: { active: 0, claimed: 0, resolved: 0, total: 0 }
        };
        
        stats.forEach(stat => {
            if (formatted[stat.category]) {
                formatted[stat.category][stat.status] = stat.count;
                formatted[stat.category].total += stat.count;
            }
        });
        
        res.json(formatted);
    } catch (error) {
        next(error);
    }
});

module.exports = router;