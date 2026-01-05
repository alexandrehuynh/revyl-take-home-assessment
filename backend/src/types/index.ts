/**
 * Type definitions for the Lead Funnel Validation Tool
 */

// Test status enumeration
export type TestStatus = 'pending' | 'running' | 'completed' | 'failed';

// Individual step in the validation process
export interface ValidationStep {
  name: string;
  status: 'pending' | 'success' | 'failed' | 'skipped';
  message: string;
  timestamp: string;
  duration?: number; // milliseconds
  screenshot?: string; // base64 encoded
  details?: Record<string, unknown>;
}

// Detected element on the page
export interface DetectedElement {
  type: 'button' | 'link' | 'form' | 'input' | 'calendar' | 'other';
  text: string;
  selector: string;
  confidence: number; // 0-1 score
  attributes?: Record<string, string>;
}

// Form field information
export interface FormField {
  name: string;
  type: 'text' | 'email' | 'phone' | 'textarea' | 'select' | 'checkbox' | 'radio' | 'date' | 'time' | 'other';
  label?: string;
  required: boolean;
  selector: string;
  value?: string; // Value that was filled
}

// Booking platform detection
export interface BookingPlatform {
  name: string;
  detected: boolean;
  confidence: number;
  url?: string;
}

// Complete test result
export interface TestResult {
  id: string;
  url: string;
  status: TestStatus;
  startTime: string;
  endTime?: string;
  totalDuration?: number;

  // Discovery phase
  demoButtonFound: boolean;
  demoButtonDetails?: DetectedElement;
  alternativeCtasFound?: DetectedElement[];

  // Booking flow analysis
  bookingPlatform?: BookingPlatform;
  formsDetected: FormField[][];

  // Execution steps
  steps: ValidationStep[];

  // Final outcome
  bookingCompleted: boolean;
  confirmationDetected: boolean;
  confirmationDetails?: string;

  // Errors and insights
  errors: string[];
  warnings: string[];
  insights: string[];

  // Screenshots for debugging
  screenshots: {
    name: string;
    timestamp: string;
    data: string; // base64
  }[];
}

// API request/response types
export interface ValidateRequest {
  url: string;
  options?: {
    fillForms?: boolean;
    completeBooking?: boolean;
    testData?: {
      firstName?: string;
      lastName?: string;
      email?: string;
      phone?: string;
      company?: string;
      jobTitle?: string;
    };
  };
}

export interface ValidateResponse {
  success: boolean;
  testId: string;
  result?: TestResult;
  error?: string;
}

// WebSocket event types for real-time updates
export interface TestProgressEvent {
  testId: string;
  step: ValidationStep;
  overallProgress: number; // 0-100
}
