const express = require('express');
const router = express.Router();
const { statements } = require('../config/db');
const { validateItem, validateStatus } = require('../middleware/validation');

// GET all lost items (active only)
router.get('/lost', (req, res, next) => {
    try {
        const items = statements.getLostItems.all();
        res.json(items);
    } catch (error) {
        next(error);
    }
});

// GET all found items (active only)
router.get('/found', (req, res, next) => {
    try {
        const items = statements.getFoundItems.all();
        res.json(items);
    } catch (error) {
        next(error);
    }
});

// GET ALL items (including claimed/resolved) - for admin/staff
router.get('/all', (req, res, next) => {
    try {
        const items = statements.getAllItems.all();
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
        
        const newItem = statements.getItemById.get(result.lastInsertRowid);
        
        res.status(201).json({ 
            message: 'Item reported successfully',
            item: newItem
        });
    } catch (error) {
        next(error);
    }
});

// UPDATE item status - FIXED VERSION
router.put('/item/:id/status', validateStatus, (req, res, next) => {
    try {
        const { status } = req.body;
        const itemId = req.params.id;
        
        console.log(`Updating item ${itemId} to status: ${status}`); // Debug log
        
        // First check if item exists
        const item = statements.getItemById.get(itemId);
        if (!item) {
            return res.status(404).json({ error: 'Item not found' });
        }
        
        // Update the status
        const result = statements.updateStatus.run(status, itemId);
        
        if (result.changes === 0) {
            return res.status(400).json({ error: 'Status update failed' });
        }
        
        // Get the updated item
        const updatedItem = statements.getItemById.get(itemId);
        
        console.log('Status updated successfully:', updatedItem); // Debug log
        
        res.json({ 
            message: 'Status updated successfully',
            item: updatedItem
        });
    } catch (error) {
        console.error('Status update error:', error);
        next(error);
    }
});

// CLAIM item (shortcut for setting status to claimed)
router.put('/item/:id/claim', (req, res, next) => {
    try {
        const itemId = req.params.id;
        
        const item = statements.getItemById.get(itemId);
        if (!item) {
            return res.status(404).json({ error: 'Item not found' });
        }
        
        const result = statements.updateStatus.run('claimed', itemId);
        
        if (result.changes === 0) {
            return res.status(400).json({ error: 'Claim failed' });
        }
        
        const updatedItem = statements.getItemById.get(itemId);
        
        res.json({ 
            message: 'Item claimed successfully',
            item: updatedItem
        });
    } catch (error) {
        next(error);
    }
});

// RESOLVE item (shortcut for setting status to resolved)
router.put('/item/:id/resolve', (req, res, next) => {
    try {
        const itemId = req.params.id;
        
        const item = statements.getItemById.get(itemId);
        if (!item) {
            return res.status(404).json({ error: 'Item not found' });
        }
        
        const result = statements.updateStatus.run('resolved', itemId);
        
        if (result.changes === 0) {
            return res.status(400).json({ error: 'Resolve failed' });
        }
        
        const updatedItem = statements.getItemById.get(itemId);
        
        res.json({ 
            message: 'Item resolved successfully',
            item: updatedItem
        });
    } catch (error) {
        next(error);
    }
});

// DELETE item
router.delete('/item/:id', (req, res, next) => {
    try {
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
        const { q, category, status } = req.query;
        
        if (!q || q.length < 2) {
            return res.status(400).json({ error: 'Search query must be at least 2 characters' });
        }
        
        const searchTerm = `%${q}%`;
        
        let items;
        if (category && status) {
            const stmt = statements.searchWithFilters;
            items = stmt.all(searchTerm, searchTerm, searchTerm, category, status);
        } else if (category) {
            items = statements.searchItemsByCategory.all(searchTerm, searchTerm, searchTerm, category);
        } else if (status) {
            items = statements.searchItemsByStatus.all(searchTerm, searchTerm, searchTerm, status);
        } else {
            items = statements.searchItems.all(searchTerm, searchTerm, searchTerm);
        }
        
        res.json(items);
    } catch (error) {
        next(error);
    }
});

// GET statistics
router.get('/stats', (req, res, next) => {
    try {
        const stats = statements.getStatistics.all();
        
        // Format statistics
        const result = {
            lost: { active: 0, claimed: 0, resolved: 0, total: 0 },
            found: { active: 0, claimed: 0, resolved: 0, total: 0 },
            overall: { total: 0, active: 0, claimed: 0, resolved: 0 }
        };
        
        stats.forEach(stat => {
            if (result[stat.category]) {
                result[stat.category][stat.status] = stat.count;
                result[stat.category].total += stat.count;
            }
            result.overall[stat.status] = (result.overall[stat.status] || 0) + stat.count;
            result.overall.total += stat.count;
        });
        
        res.json(result);
    } catch (error) {
        next(error);
    }
});

module.exports = router;