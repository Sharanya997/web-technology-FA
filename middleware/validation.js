const { body, validationResult } = require('express-validator');
const xss = require('xss');

// Sanitization helper
const sanitizeInput = (input) => {
    if (typeof input === 'string') {
        return xss(input.trim());
    }
    return input;
};

// Validation rules for item submission
const validateItem = [
    body('title')
        .trim()
        .isLength({ min: 3, max: 255 })
        .withMessage('Title must be between 3 and 255 characters')
        .escape(),
    body('description')
        .trim()
        .isLength({ min: 10, max: 1000 })
        .withMessage('Description must be between 10 and 1000 characters')
        .escape(),
    body('category')
        .isIn(['lost', 'found'])
        .withMessage('Invalid category'),
    body('location')
        .trim()
        .isLength({ min: 3, max: 255 })
        .withMessage('Location must be between 3 and 255 characters')
        .escape(),
    body('date')
        .isDate()
        .withMessage('Invalid date format')
        .custom(value => {
            const inputDate = new Date(value);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            if (inputDate > today) {
                throw new Error('Date cannot be in the future');
            }
            return true;
        }),
    body('contact_info')
        .trim()
        .isLength({ min: 5, max: 255 })
        .withMessage('Contact information must be between 5 and 255 characters')
        .escape(),
    (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }
        
        // Additional sanitization
        req.body.title = sanitizeInput(req.body.title);
        req.body.description = sanitizeInput(req.body.description);
        req.body.location = sanitizeInput(req.body.location);
        req.body.contact_info = sanitizeInput(req.body.contact_info);
        
        next();
    }
];

// Validation for status update
const validateStatus = [
    body('status')
        .isIn(['active', 'claimed', 'resolved'])
        .withMessage('Invalid status'),
    (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }
        next();
    }
];

module.exports = { validateItem, validateStatus };