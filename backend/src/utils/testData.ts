/**
 * Test data generator for form filling
 * Generates realistic fake data for demo booking forms
 */

export interface TestUserData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  company: string;
  jobTitle: string;
  website?: string;
  employees?: string;
  message?: string;
}

// Generate a random string for unique identifiers
const randomId = () => Math.random().toString(36).substring(2, 8);

// Default test data with slight randomization to avoid duplicate submissions
export function generateTestData(overrides?: Partial<TestUserData>): TestUserData {
  const id = randomId();

  return {
    firstName: overrides?.firstName || 'Test',
    lastName: overrides?.lastName || 'User',
    email: overrides?.email || `test.user.${id}@testvalidation.example.com`,
    phone: overrides?.phone || '+1 (555) 123-4567',
    company: overrides?.company || 'Test Company Inc',
    jobTitle: overrides?.jobTitle || 'QA Engineer',
    website: overrides?.website || 'https://testcompany.example.com',
    employees: overrides?.employees || '50-100',
    message: overrides?.message || 'This is an automated test submission for demo booking validation.',
    ...overrides,
  };
}

// Common field name patterns for intelligent form filling
export const fieldPatterns = {
  firstName: [
    'first_name', 'firstname', 'first-name', 'fname', 'given_name',
    'givenname', 'your_name', 'name_first'
  ],
  lastName: [
    'last_name', 'lastname', 'last-name', 'lname', 'surname',
    'family_name', 'familyname', 'name_last'
  ],
  fullName: [
    'full_name', 'fullname', 'name', 'your_name', 'contact_name'
  ],
  email: [
    'email', 'e-mail', 'email_address', 'emailaddress', 'mail',
    'work_email', 'business_email', 'contact_email'
  ],
  phone: [
    'phone', 'telephone', 'tel', 'phone_number', 'phonenumber',
    'mobile', 'cell', 'contact_phone', 'work_phone'
  ],
  company: [
    'company', 'company_name', 'companyname', 'organization',
    'org', 'business', 'business_name', 'employer'
  ],
  jobTitle: [
    'job_title', 'jobtitle', 'title', 'position', 'role',
    'job_role', 'designation', 'job'
  ],
  website: [
    'website', 'url', 'company_website', 'site', 'web',
    'company_url', 'homepage'
  ],
  employees: [
    'employees', 'company_size', 'team_size', 'num_employees',
    'employee_count', 'size', 'headcount'
  ],
  message: [
    'message', 'comments', 'notes', 'description', 'details',
    'additional_info', 'how_can_we_help', 'inquiry'
  ],
};

// Match a field name/label to a data type
export function matchFieldToDataType(
  fieldName: string,
  fieldLabel?: string
): keyof TestUserData | null {
  const searchText = `${fieldName} ${fieldLabel || ''}`.toLowerCase();

  for (const [dataType, patterns] of Object.entries(fieldPatterns)) {
    for (const pattern of patterns) {
      if (searchText.includes(pattern)) {
        return dataType as keyof TestUserData;
      }
    }
  }

  return null;
}

// Common CTA button text patterns
export const ctaPatterns = [
  'book a demo',
  'book demo',
  'schedule demo',
  'schedule a demo',
  'get a demo',
  'get demo',
  'request demo',
  'request a demo',
  'free demo',
  'see a demo',
  'watch demo',
  'try for free',
  'start free trial',
  'get started',
  'contact sales',
  'talk to sales',
  'speak to sales',
  'contact us',
  'let\'s talk',
  'book a call',
  'schedule a call',
  'book a meeting',
  'schedule meeting',
];

// Check if text matches a CTA pattern
export function isCtaText(text: string): boolean {
  const normalizedText = text.toLowerCase().trim();
  return ctaPatterns.some(pattern => normalizedText.includes(pattern));
}

// Rank CTA relevance (higher = more likely to be the main demo button)
export function rankCtaRelevance(text: string): number {
  const normalizedText = text.toLowerCase().trim();

  // Highest priority: explicit demo booking
  if (normalizedText.includes('book a demo') || normalizedText.includes('book demo')) {
    return 100;
  }
  if (normalizedText.includes('schedule demo') || normalizedText.includes('schedule a demo')) {
    return 95;
  }
  if (normalizedText.includes('get a demo') || normalizedText.includes('get demo')) {
    return 90;
  }
  if (normalizedText.includes('request demo') || normalizedText.includes('request a demo')) {
    return 85;
  }

  // Medium priority: general sales/contact
  if (normalizedText.includes('contact sales') || normalizedText.includes('talk to sales')) {
    return 70;
  }
  if (normalizedText.includes('book a call') || normalizedText.includes('schedule a call')) {
    return 65;
  }

  // Lower priority: generic CTAs
  if (normalizedText.includes('get started') || normalizedText.includes('try for free')) {
    return 50;
  }
  if (normalizedText.includes('contact us') || normalizedText.includes('let\'s talk')) {
    return 40;
  }

  return 0;
}
