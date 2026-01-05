/**
 * Validation API Routes
 * Handles requests to validate demo booking flows
 */

import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { BrowserAutomationService } from '../services/browserAutomation';
import { ValidateRequest, ValidateResponse, TestResult } from '../types';

const router = Router();

// Store active and completed tests
const testResults = new Map<string, TestResult>();

// Request validation schema
const validateRequestSchema = z.object({
  url: z.string().url('Invalid URL format'),
  options: z
    .object({
      fillForms: z.boolean().optional(),
      completeBooking: z.boolean().optional(),
      testData: z
        .object({
          firstName: z.string().optional(),
          lastName: z.string().optional(),
          email: z.string().email().optional(),
          phone: z.string().optional(),
          company: z.string().optional(),
          jobTitle: z.string().optional(),
        })
        .optional(),
    })
    .optional(),
});

/**
 * POST /api/validate
 * Start a new validation test for a URL
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    // Validate request body
    const validationResult = validateRequestSchema.safeParse(req.body);

    if (!validationResult.success) {
      return res.status(400).json({
        success: false,
        error: validationResult.error.errors[0].message,
      } as ValidateResponse);
    }

    const { url, options } = validationResult.data as ValidateRequest;

    // Create automation service
    const automation = new BrowserAutomationService(url, {
      headless: process.env.HEADLESS !== 'false',
      fillForms: options?.fillForms ?? true,
      completeBooking: options?.completeBooking ?? true,
      testData: options?.testData,
      onProgress: (step) => {
        // Log progress (could be sent via WebSocket for real-time updates)
        console.log(`[${step.status}] ${step.name}: ${step.message}`);
      },
    });

    // Run the validation
    console.log(`Starting validation for: ${url}`);
    const result = await automation.runValidation();

    // Store the result
    testResults.set(result.id, result);

    // Return the response
    const response: ValidateResponse = {
      success: result.status === 'completed',
      testId: result.id,
      result,
    };

    return res.json(response);
  } catch (error) {
    console.error('Validation error:', error);

    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'An unexpected error occurred',
    } as ValidateResponse);
  }
});

/**
 * GET /api/validate/:testId
 * Get the results of a specific test
 */
router.get('/:testId', (req: Request, res: Response) => {
  const { testId } = req.params;
  const result = testResults.get(testId);

  if (!result) {
    return res.status(404).json({
      success: false,
      error: 'Test not found',
    });
  }

  return res.json({
    success: true,
    testId,
    result,
  } as ValidateResponse);
});

/**
 * GET /api/validate
 * List all test results
 */
router.get('/', (_req: Request, res: Response) => {
  const results = Array.from(testResults.values())
    .sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime())
    .slice(0, 20); // Return last 20 results

  return res.json({
    success: true,
    count: results.length,
    results: results.map((r) => ({
      id: r.id,
      url: r.url,
      status: r.status,
      startTime: r.startTime,
      endTime: r.endTime,
      demoButtonFound: r.demoButtonFound,
      bookingCompleted: r.bookingCompleted,
    })),
  });
});

/**
 * GET /api/validate/:testId/screenshot/:name
 * Get a specific screenshot from a test
 */
router.get('/:testId/screenshot/:name', (req: Request, res: Response) => {
  const { testId, name } = req.params;
  const result = testResults.get(testId);

  if (!result) {
    return res.status(404).json({ error: 'Test not found' });
  }

  const screenshot = result.screenshots.find((s) => s.name === name);

  if (!screenshot) {
    return res.status(404).json({ error: 'Screenshot not found' });
  }

  const imageBuffer = Buffer.from(screenshot.data, 'base64');
  res.setHeader('Content-Type', 'image/png');
  res.setHeader('Content-Length', imageBuffer.length);
  return res.send(imageBuffer);
});

export default router;
