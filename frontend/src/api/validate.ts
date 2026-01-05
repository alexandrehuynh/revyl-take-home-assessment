/**
 * API client for the validation service
 */

import { ValidateRequest, ValidateResponse } from '../types';

const API_BASE = '/api';

/**
 * Start a new validation test
 */
export async function startValidation(
  request: ValidateRequest
): Promise<ValidateResponse> {
  const response = await fetch(`${API_BASE}/validate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || `HTTP error ${response.status}`);
  }

  return response.json();
}

/**
 * Get the result of a specific test
 */
export async function getTestResult(testId: string): Promise<ValidateResponse> {
  const response = await fetch(`${API_BASE}/validate/${testId}`);

  if (!response.ok) {
    throw new Error(`HTTP error ${response.status}`);
  }

  return response.json();
}

/**
 * Get a screenshot URL for a test
 */
export function getScreenshotUrl(testId: string, screenshotName: string): string {
  return `${API_BASE}/validate/${testId}/screenshot/${screenshotName}`;
}
