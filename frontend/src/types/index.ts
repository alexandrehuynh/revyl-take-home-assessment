/**
 * Frontend type definitions
 * These mirror the backend types for type safety
 */

export type TestStatus = 'pending' | 'running' | 'completed' | 'failed';

export interface ValidationStep {
  name: string;
  status: 'pending' | 'success' | 'failed' | 'skipped';
  message: string;
  timestamp: string;
  duration?: number;
  screenshot?: string;
  details?: Record<string, unknown>;
}

export interface DetectedElement {
  type: 'button' | 'link' | 'form' | 'input' | 'calendar' | 'other';
  text: string;
  selector: string;
  confidence: number;
  attributes?: Record<string, string>;
}

export interface FormField {
  name: string;
  type:
    | 'text'
    | 'email'
    | 'phone'
    | 'textarea'
    | 'select'
    | 'checkbox'
    | 'radio'
    | 'date'
    | 'time'
    | 'other';
  label?: string;
  required: boolean;
  selector: string;
  value?: string;
}

export interface BookingPlatform {
  name: string;
  detected: boolean;
  confidence: number;
  url?: string;
}

export interface TestResult {
  id: string;
  url: string;
  status: TestStatus;
  startTime: string;
  endTime?: string;
  totalDuration?: number;

  demoButtonFound: boolean;
  demoButtonDetails?: DetectedElement;
  alternativeCtasFound?: DetectedElement[];

  bookingPlatform?: BookingPlatform;
  formsDetected: FormField[][];

  steps: ValidationStep[];

  bookingCompleted: boolean;
  confirmationDetected: boolean;
  confirmationDetails?: string;

  errors: string[];
  warnings: string[];
  insights: string[];

  screenshots: {
    name: string;
    timestamp: string;
    data: string;
  }[];
}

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
