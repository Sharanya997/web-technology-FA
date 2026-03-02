const errorHandler = (err, req, res, next) => {
    console.error(err.stack);
    
    // SQLite specific errors
    if (err.code === 'SQLITE_CONSTRAINT') {
        if (err.message.includes('UNIQUE')) {
            return res.status(409).json({ error: 'Duplicate entry found' });
        }
        if (err.message.includes('CHECK')) {
            return res.status(400).json({ error: 'Invalid data constraint' });
        }
        return res.status(400).json({ error: 'Database constraint violation' });
    }
    
    if (err.code === 'SQLITE_BUSY') {
        return res.status(503).json({ error: 'Database is busy, please try again' });
    }
    
    if (err.code === 'SQLITE_READONLY') {
        return res.status(500).json({ error: 'Database is in read-only mode' });
    }
    
    // Default error
    res.status(err.status || 500).json({
        error: process.env.NODE_ENV === 'production' 
            ? 'Internal server error' 
            : err.message
    });
};

const notFound = (req, res, next) => {
    if (req.accepts('html')) {
        res.status(404).sendFile('404.html', { root: './views' });
    } else if (req.accepts('json')) {
        res.status(404).json({ error: 'Resource not found' });
    } else {
        res.status(404).type('txt').send('Resource not found');
    }
};

module.exports = { errorHandler, notFound };