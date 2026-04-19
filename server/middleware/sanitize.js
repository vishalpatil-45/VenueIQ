import { body, param, validationResult } from 'express-validator';

// Strip basic XSS patterns from a string
export function stripXSS(str) {
  if (typeof str !== 'string') return str;
  return str
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+\s*=/gi, '')
    .trim();
}

// Middleware: validate chat message
export const validateChatInput = [
  body('message')
    .isString()
    .withMessage('Message must be a string')
    .trim()
    .isLength({ min: 1, max: 500 })
    .withMessage('Message must be between 1 and 500 characters')
    .customSanitizer(stripXSS),
  body('language')
    .optional()
    .isString()
    .isIn(['en', 'hi', 'mr', 'ta', 'te'])
    .withMessage('Invalid language code'),
  body('history')
    .optional()
    .isArray({ max: 12 })
    .withMessage('History must be an array with max 12 items'),
  handleValidationErrors,
];

// Middleware: validate lost item report
export const validateLostItemInput = [
  body('description')
    .isString()
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('Description must be 1–200 characters')
    .customSanitizer(stripXSS),
  body('location')
    .isString()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Location required')
    .customSanitizer(stripXSS),
  body('contact')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 100 })
    .customSanitizer(stripXSS),
  handleValidationErrors,
];

// Middleware: validate alert push
export const validateAlertInput = [
  body('type')
    .isIn(['CROWD_SURGE', 'GATE_CLOSED', 'MEDICAL', 'WEATHER', 'FACILITY_ISSUE', 'VIP_MOVEMENT'])
    .withMessage('Invalid alert type'),
  body('message')
    .isString()
    .trim()
    .isLength({ min: 1, max: 300 })
    .withMessage('Message required')
    .customSanitizer(stripXSS),
  body('severity')
    .isIn(['low', 'medium', 'high'])
    .withMessage('Severity must be low, medium, or high'),
  body('zones')
    .isArray()
    .withMessage('Zones must be an array'),
  handleValidationErrors,
];

// Middleware: validate routing request
export const validateRoutingInput = [
  body('from')
    .isString()
    .trim()
    .isLength({ min: 1, max: 50 })
    .customSanitizer(stripXSS),
  body('to')
    .isString()
    .trim()
    .isLength({ min: 1, max: 50 })
    .customSanitizer(stripXSS),
  handleValidationErrors,
];

function handleValidationErrors(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
}
