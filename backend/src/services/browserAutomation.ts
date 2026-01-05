/**
 * Browser Automation Service
 * Handles all Playwright-based browser interactions for testing demo booking flows
 */

import { chromium, Browser, Page, BrowserContext } from 'playwright';
import {
  TestResult,
  ValidationStep,
  DetectedElement,
  FormField,
  BookingPlatform,
} from '../types';
import {
  generateTestData,
  matchFieldToDataType,
  isCtaText,
  rankCtaRelevance,
  TestUserData,
} from '../utils/testData';
import { v4 as uuidv4 } from 'uuid';

// Known booking platforms
const BOOKING_PLATFORMS = [
  { name: 'Calendly', patterns: ['calendly.com'] },
  { name: 'HubSpot', patterns: ['hubspot.com', 'meetings.hubspot.com'] },
  { name: 'Chilipiper', patterns: ['chilipiper.com'] },
  { name: 'Savvycal', patterns: ['savvycal.com'] },
  { name: 'Cal.com', patterns: ['cal.com'] },
  { name: 'Acuity', patterns: ['acuityscheduling.com'] },
  { name: 'Drift', patterns: ['drift.com'] },
  { name: 'Intercom', patterns: ['intercom.com'] },
];

export interface AutomationOptions {
  headless?: boolean;
  timeout?: number;
  testData?: Partial<TestUserData>;
  fillForms?: boolean;
  completeBooking?: boolean;
  onProgress?: (step: ValidationStep) => void;
}

export class BrowserAutomationService {
  private browser: Browser | null = null;
  private context: BrowserContext | null = null;
  private page: Page | null = null;
  private testResult: TestResult;
  private options: AutomationOptions;
  private testData: TestUserData;

  constructor(url: string, options: AutomationOptions = {}) {
    this.options = {
      headless: true,
      timeout: 30000,
      fillForms: true,
      completeBooking: true,
      ...options,
    };

    this.testData = generateTestData(options.testData);

    this.testResult = {
      id: uuidv4(),
      url,
      status: 'pending',
      startTime: new Date().toISOString(),
      demoButtonFound: false,
      formsDetected: [],
      steps: [],
      bookingCompleted: false,
      confirmationDetected: false,
      errors: [],
      warnings: [],
      insights: [],
      screenshots: [],
    };
  }

  /**
   * Main entry point - runs the complete validation flow
   */
  async runValidation(): Promise<TestResult> {
    this.testResult.status = 'running';

    try {
      await this.initBrowser();
      await this.navigateToUrl();
      await this.detectDemoButton();

      if (this.testResult.demoButtonFound && this.testResult.demoButtonDetails) {
        await this.clickDemoButton();
        await this.handleBookingFlow();
      }

      this.testResult.status = 'completed';
    } catch (error) {
      this.testResult.status = 'failed';
      this.testResult.errors.push(
        error instanceof Error ? error.message : 'Unknown error occurred'
      );
      await this.captureScreenshot('error-state');
    } finally {
      await this.cleanup();
      this.testResult.endTime = new Date().toISOString();
      this.testResult.totalDuration =
        new Date(this.testResult.endTime).getTime() -
        new Date(this.testResult.startTime).getTime();
      this.generateInsights();
    }

    return this.testResult;
  }

  /**
   * Initialize the browser instance
   */
  private async initBrowser(): Promise<void> {
    const stepStart = Date.now();

    this.browser = await chromium.launch({
      headless: this.options.headless,
    });

    this.context = await this.browser.newContext({
      viewport: { width: 1920, height: 1080 },
      userAgent:
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    });

    this.page = await this.context.newPage();
    this.page.setDefaultTimeout(this.options.timeout!);

    this.addStep({
      name: 'Initialize Browser',
      status: 'success',
      message: 'Browser initialized successfully',
      timestamp: new Date().toISOString(),
      duration: Date.now() - stepStart,
    });
  }

  /**
   * Navigate to the target URL
   */
  private async navigateToUrl(): Promise<void> {
    const stepStart = Date.now();

    try {
      await this.page!.goto(this.testResult.url, {
        waitUntil: 'networkidle',
        timeout: this.options.timeout,
      });

      await this.captureScreenshot('initial-page');

      this.addStep({
        name: 'Navigate to URL',
        status: 'success',
        message: `Successfully loaded ${this.testResult.url}`,
        timestamp: new Date().toISOString(),
        duration: Date.now() - stepStart,
      });
    } catch (error) {
      this.addStep({
        name: 'Navigate to URL',
        status: 'failed',
        message: `Failed to load URL: ${error instanceof Error ? error.message : 'Unknown error'}`,
        timestamp: new Date().toISOString(),
        duration: Date.now() - stepStart,
      });
      throw error;
    }
  }

  /**
   * Detect "Book a Demo" or similar CTA buttons on the page
   */
  private async detectDemoButton(): Promise<void> {
    const stepStart = Date.now();

    try {
      // Find all clickable elements using a script string to avoid transpilation issues
      const clickableElements = await this.page!.evaluate(`
        (function() {
          var elements = [];

          function getSelector(el) {
            if (el.id) return '#' + el.id;
            if (el.className && typeof el.className === 'string') {
              var classes = el.className.trim().split(/\\s+/).slice(0, 2).join('.');
              if (classes) return el.tagName.toLowerCase() + '.' + classes;
            }
            return el.tagName.toLowerCase();
          }

          // Find buttons
          document.querySelectorAll('button, [role="button"]').forEach(function(el) {
            var text = el.innerText ? el.innerText.trim() : '';
            if (text) {
              elements.push({
                tagName: el.tagName,
                text: text,
                selector: getSelector(el),
                className: el.className ? el.className.toString() : '',
                id: el.id || ''
              });
            }
          });

          // Find links
          document.querySelectorAll('a').forEach(function(el) {
            var text = el.innerText ? el.innerText.trim() : '';
            var href = el.href || '';
            if (text) {
              elements.push({
                tagName: el.tagName,
                text: text,
                selector: getSelector(el),
                href: href,
                className: el.className ? el.className.toString() : '',
                id: el.id || ''
              });
            }
          });

          return elements;
        })()
      `) as Array<{
        tagName: string;
        text: string;
        selector: string;
        href?: string;
        className: string;
        id: string;
      }>;

      // Score and rank the elements
      const rankedElements: DetectedElement[] = clickableElements
        .filter((el) => isCtaText(el.text))
        .map((el) => ({
          type: el.tagName.toLowerCase() === 'a' ? 'link' as const : 'button' as const,
          text: el.text,
          selector: el.selector,
          confidence: rankCtaRelevance(el.text) / 100,
          attributes: {
            href: el.href || '',
            className: el.className,
            id: el.id,
          },
        }))
        .sort((a, b) => b.confidence - a.confidence);

      if (rankedElements.length > 0) {
        this.testResult.demoButtonFound = true;
        this.testResult.demoButtonDetails = rankedElements[0];
        this.testResult.alternativeCtasFound = rankedElements.slice(1);

        this.addStep({
          name: 'Detect Demo Button',
          status: 'success',
          message: `Found demo button: "${rankedElements[0].text}" (confidence: ${(rankedElements[0].confidence * 100).toFixed(0)}%)`,
          timestamp: new Date().toISOString(),
          duration: Date.now() - stepStart,
          details: {
            primaryCta: rankedElements[0],
            alternativesCount: rankedElements.length - 1,
          },
        });
      } else {
        // Try finding elements by common booking platform iframes
        const hasBookingEmbed = await this.detectBookingEmbed();

        if (hasBookingEmbed) {
          this.testResult.demoButtonFound = true;
          this.testResult.insights.push(
            'Booking widget embedded directly on page (no separate CTA button)'
          );
        } else {
          this.addStep({
            name: 'Detect Demo Button',
            status: 'failed',
            message: 'No demo booking button found on the page',
            timestamp: new Date().toISOString(),
            duration: Date.now() - stepStart,
          });
          this.testResult.warnings.push(
            'No "Book a Demo" or similar CTA found. The page may use a different conversion flow.'
          );
        }
      }
    } catch (error) {
      this.addStep({
        name: 'Detect Demo Button',
        status: 'failed',
        message: `Error detecting demo button: ${error instanceof Error ? error.message : 'Unknown error'}`,
        timestamp: new Date().toISOString(),
        duration: Date.now() - stepStart,
      });
      throw error;
    }
  }

  /**
   * Check for embedded booking widgets
   */
  private async detectBookingEmbed(): Promise<boolean> {
    const iframes = await this.page!.$$('iframe');

    for (const iframe of iframes) {
      const src = await iframe.getAttribute('src');
      if (src) {
        for (const platform of BOOKING_PLATFORMS) {
          if (platform.patterns.some((p) => src.includes(p))) {
            this.testResult.bookingPlatform = {
              name: platform.name,
              detected: true,
              confidence: 0.9,
              url: src,
            };
            return true;
          }
        }
      }
    }

    return false;
  }

  /**
   * Click the detected demo button
   */
  private async clickDemoButton(): Promise<void> {
    const stepStart = Date.now();

    if (!this.testResult.demoButtonDetails) {
      throw new Error('No demo button to click');
    }

    try {
      const buttonText = this.testResult.demoButtonDetails.text;

      // Try multiple strategies to find and click the button
      let clicked = false;

      // Strategy 1: Find by exact text
      try {
        const element = await this.page!.getByRole('button', { name: buttonText }).or(
          this.page!.getByRole('link', { name: buttonText })
        );
        await element.first().click();
        clicked = true;
      } catch {
        // Strategy 2: Find by partial text
        try {
          const element = await this.page!.locator(`text="${buttonText}"`).first();
          await element.click();
          clicked = true;
        } catch {
          // Strategy 3: Use the selector we captured
          try {
            await this.page!.locator(this.testResult.demoButtonDetails.selector).first().click();
            clicked = true;
          } catch {
            // Ignore and try next strategy
          }
        }
      }

      if (!clicked) {
        throw new Error('Could not click the demo button with any strategy');
      }

      // Wait for navigation or modal
      await this.page!.waitForTimeout(2000);
      await this.page!.waitForLoadState('networkidle').catch(() => {});

      // Check for new pages/tabs that might have opened
      const pages = this.context!.pages();
      let targetPage = this.page!;

      if (pages.length > 1) {
        // New tab was opened, switch to it
        targetPage = pages[pages.length - 1];
        await targetPage.waitForLoadState('networkidle').catch(() => {});
        this.page = targetPage;
      }

      await this.captureScreenshot('after-cta-click');

      // Check if we navigated to a booking platform
      let currentUrl = this.page!.url();

      // Wait a bit more and check again in case of redirects
      await this.page!.waitForTimeout(1500);
      const finalUrl = this.page!.url();
      if (finalUrl !== currentUrl) {
        currentUrl = finalUrl;
        await this.captureScreenshot('after-redirect');
      }

      for (const platform of BOOKING_PLATFORMS) {
        if (platform.patterns.some((p) => currentUrl.includes(p))) {
          this.testResult.bookingPlatform = {
            name: platform.name,
            detected: true,
            confidence: 0.95,
            url: currentUrl,
          };
          break;
        }
      }

      // If no platform detected in URL, check for embedded iframes
      if (!this.testResult.bookingPlatform) {
        await this.detectBookingEmbed();
      }

      this.addStep({
        name: 'Click Demo Button',
        status: 'success',
        message: `Clicked "${buttonText}" - navigated to: ${currentUrl}`,
        timestamp: new Date().toISOString(),
        duration: Date.now() - stepStart,
        details: {
          newUrl: currentUrl,
          platform: this.testResult.bookingPlatform?.name,
        },
      });
    } catch (error) {
      this.addStep({
        name: 'Click Demo Button',
        status: 'failed',
        message: `Failed to click demo button: ${error instanceof Error ? error.message : 'Unknown error'}`,
        timestamp: new Date().toISOString(),
        duration: Date.now() - stepStart,
      });
      throw error;
    }
  }

  /**
   * Handle the booking flow (forms, calendar selection, etc.)
   */
  private async handleBookingFlow(): Promise<void> {
    // Detect and analyze forms on the page
    await this.detectForms();

    // If forms are found and fillForms is enabled, fill them
    if (this.testResult.formsDetected.length > 0 && this.options.fillForms) {
      await this.fillForms();
    }

    // Try to detect calendar/scheduling widget
    await this.handleCalendarSelection();

    // Check for confirmation
    await this.checkForConfirmation();
  }

  /**
   * Detect forms on the current page
   */
  private async detectForms(): Promise<void> {
    const stepStart = Date.now();

    try {
      const forms = await this.page!.evaluate(`
        (function() {
          var detectedForms = [];
          var formElements = document.querySelectorAll('form');

          formElements.forEach(function(form, formIndex) {
            var fields = [];

            form.querySelectorAll('input, textarea, select').forEach(function(input) {
              var type = input.type || input.tagName.toLowerCase();

              if (type === 'hidden' || type === 'submit') return;

              var label = '';
              var labelEl = form.querySelector('label[for="' + input.id + '"]');
              if (labelEl) {
                label = labelEl.textContent ? labelEl.textContent.trim() : '';
              } else {
                label = input.getAttribute('aria-label') || input.placeholder || '';
              }

              var selector = input.id
                ? '#' + input.id
                : input.name
                  ? '[name="' + input.name + '"]'
                  : 'form:nth-of-type(' + (formIndex + 1) + ') ' + input.tagName.toLowerCase();

              fields.push({
                name: input.name || input.id || '',
                type: type,
                label: label,
                required: input.required || input.hasAttribute('required'),
                selector: selector
              });
            });

            if (fields.length > 0) {
              detectedForms.push(fields);
            }
          });

          // Also check for standalone inputs
          var standaloneInputs = document.querySelectorAll('input:not(form input), textarea:not(form textarea)');
          if (standaloneInputs.length > 0) {
            var fields = [];
            standaloneInputs.forEach(function(input) {
              var type = input.type || 'text';
              if (type === 'hidden' || type === 'submit') return;

              fields.push({
                name: input.name || input.id || '',
                type: type,
                label: input.getAttribute('aria-label') || input.placeholder || '',
                required: input.required,
                selector: input.id ? '#' + input.id : '[name="' + input.name + '"]'
              });
            });

            if (fields.length > 0) {
              detectedForms.push(fields);
            }
          }

          return detectedForms;
        })()
      `) as Array<Array<{
        name: string;
        type: string;
        label: string;
        required: boolean;
        selector: string;
      }>>;

      // Convert to our FormField type
      this.testResult.formsDetected = forms.map((form) =>
        form.map((field) => ({
          name: field.name,
          type: this.mapInputType(field.type),
          label: field.label,
          required: field.required,
          selector: field.selector,
        }))
      );

      if (forms.length > 0) {
        const totalFields = forms.reduce((sum, form) => sum + form.length, 0);
        this.addStep({
          name: 'Detect Forms',
          status: 'success',
          message: `Found ${forms.length} form(s) with ${totalFields} total fields`,
          timestamp: new Date().toISOString(),
          duration: Date.now() - stepStart,
          details: { forms: this.testResult.formsDetected },
        });
      } else {
        this.addStep({
          name: 'Detect Forms',
          status: 'success',
          message: 'No forms detected on the booking page',
          timestamp: new Date().toISOString(),
          duration: Date.now() - stepStart,
        });
      }
    } catch (error) {
      this.addStep({
        name: 'Detect Forms',
        status: 'failed',
        message: `Error detecting forms: ${error instanceof Error ? error.message : 'Unknown error'}`,
        timestamp: new Date().toISOString(),
        duration: Date.now() - stepStart,
      });
    }
  }

  /**
   * Fill detected forms with test data
   */
  private async fillForms(): Promise<void> {
    const stepStart = Date.now();
    let filledCount = 0;
    const errors: string[] = [];

    try {
      for (const form of this.testResult.formsDetected) {
        for (const field of form) {
          try {
            // Determine what data to use for this field
            const dataType = matchFieldToDataType(field.name, field.label);
            let value = '';

            if (dataType && this.testData[dataType]) {
              value = this.testData[dataType]!;
            } else if (field.type === 'email') {
              value = this.testData.email;
            } else if (field.type === 'phone') {
              value = this.testData.phone;
            } else if (field.type === 'checkbox') {
              // Check the checkbox
              await this.page!.locator(field.selector).check().catch(() => {});
              filledCount++;
              continue;
            } else if (field.type === 'select') {
              // Select first non-empty option
              await this.page!.locator(field.selector).selectOption({ index: 1 }).catch(() => {});
              filledCount++;
              continue;
            } else {
              // Default to company name for unknown fields
              value = this.testData.company;
            }

            if (value) {
              await this.page!.locator(field.selector).fill(value);
              field.value = value;
              filledCount++;
            }
          } catch (e) {
            errors.push(`Failed to fill ${field.name}: ${e instanceof Error ? e.message : 'Unknown error'}`);
          }
        }
      }

      await this.captureScreenshot('after-form-fill');

      this.addStep({
        name: 'Fill Forms',
        status: filledCount > 0 ? 'success' : 'failed',
        message: `Filled ${filledCount} form field(s)${errors.length > 0 ? ` with ${errors.length} error(s)` : ''}`,
        timestamp: new Date().toISOString(),
        duration: Date.now() - stepStart,
        details: { filledCount, errors },
      });
    } catch (error) {
      this.addStep({
        name: 'Fill Forms',
        status: 'failed',
        message: `Error filling forms: ${error instanceof Error ? error.message : 'Unknown error'}`,
        timestamp: new Date().toISOString(),
        duration: Date.now() - stepStart,
      });
    }
  }

  /**
   * Handle calendar/scheduling widget interactions
   */
  private async handleCalendarSelection(): Promise<void> {
    const stepStart = Date.now();

    try {
      // First check if we're on a known booking platform page
      const currentUrl = this.page!.url();
      for (const platform of BOOKING_PLATFORMS) {
        if (platform.patterns.some((p) => currentUrl.includes(p))) {
          if (!this.testResult.bookingPlatform) {
            this.testResult.bookingPlatform = {
              name: platform.name,
              detected: true,
              confidence: 0.95,
              url: currentUrl,
            };
          }
          break;
        }
      }

      // Look for calendar widgets
      const hasCalendar = await this.page!.evaluate(`
        (function() {
          var calendarSelectors = [
            '[class*="calendar"]',
            '[class*="datepicker"]',
            '[class*="scheduler"]',
            '[data-testid*="calendar"]',
            '.calendly-inline-widget',
            '[class*="time-slot"]',
            '[class*="timeslot"]',
            '[data-testid="day-button"]',
            '[data-testid="time-button"]',
            'button[data-slot]',
            '[class*="availableTime"]',
            '[class*="BookingPage"]'
          ];

          for (var i = 0; i < calendarSelectors.length; i++) {
            if (document.querySelector(calendarSelectors[i])) {
              return true;
            }
          }

          return false;
        })()
      `) as boolean;

      if (hasCalendar) {
        // Try to select a date/time slot with platform-specific selectors
        const timeSlotSelectors = [
          // Cal.com specific
          '[data-testid="time"]',
          'button[data-slot]',
          '[class*="availableTime"]',
          // Calendly specific
          '[data-container="time-button"]',
          'button[data-start-time]',
          // Generic
          '[class*="time-slot"]:not([disabled])',
          '[class*="timeslot"]:not([disabled])',
          '[class*="available"]',
          'button[class*="slot"]',
        ];

        for (const selector of timeSlotSelectors) {
          try {
            const slot = await this.page!.locator(selector).first();
            if (await slot.isVisible()) {
              await slot.click();
              await this.page!.waitForTimeout(1000);

              this.addStep({
                name: 'Select Time Slot',
                status: 'success',
                message: 'Selected an available time slot',
                timestamp: new Date().toISOString(),
                duration: Date.now() - stepStart,
              });

              await this.captureScreenshot('after-time-selection');
              return;
            }
          } catch {
            // Continue to next selector
          }
        }

        this.addStep({
          name: 'Calendar Detection',
          status: 'success',
          message: 'Calendar widget detected but could not select a time slot automatically',
          timestamp: new Date().toISOString(),
          duration: Date.now() - stepStart,
        });
        this.testResult.insights.push(
          'Calendar widget detected - time slot selection may require manual testing'
        );
      } else {
        this.addStep({
          name: 'Calendar Detection',
          status: 'skipped',
          message: 'No calendar widget detected on the page',
          timestamp: new Date().toISOString(),
          duration: Date.now() - stepStart,
        });
      }
    } catch (error) {
      this.addStep({
        name: 'Calendar Detection',
        status: 'failed',
        message: `Error handling calendar: ${error instanceof Error ? error.message : 'Unknown error'}`,
        timestamp: new Date().toISOString(),
        duration: Date.now() - stepStart,
      });
    }
  }

  /**
   * Check for booking confirmation
   */
  private async checkForConfirmation(): Promise<void> {
    const stepStart = Date.now();

    try {
      // Look for confirmation indicators
      const confirmationCheck = await this.page!.evaluate(`
        (function() {
          var pageText = document.body.innerText.toLowerCase();

          var confirmationPhrases = [
            'confirmed',
            'thank you',
            'thanks for booking',
            'meeting scheduled',
            'booking confirmed',
            'successfully scheduled',
            "you're all set",
            'appointment confirmed',
            'see you then',
            'calendar invite',
            'confirmation email'
          ];

          for (var i = 0; i < confirmationPhrases.length; i++) {
            if (pageText.indexOf(confirmationPhrases[i]) !== -1) {
              return { found: true, phrase: confirmationPhrases[i] };
            }
          }

          var confirmationSelectors = [
            '[class*="confirmation"]',
            '[class*="success"]',
            '[class*="thank-you"]',
            '[data-testid*="confirmation"]'
          ];

          for (var j = 0; j < confirmationSelectors.length; j++) {
            var el = document.querySelector(confirmationSelectors[j]);
            if (el && el.offsetParent !== null) {
              return { found: true, phrase: 'confirmation element detected' };
            }
          }

          return { found: false, phrase: '' };
        })()
      `) as { found: boolean; phrase: string };

      await this.captureScreenshot('final-state');

      if (confirmationCheck.found) {
        this.testResult.bookingCompleted = true;
        this.testResult.confirmationDetected = true;
        this.testResult.confirmationDetails = confirmationCheck.phrase;

        this.addStep({
          name: 'Check Confirmation',
          status: 'success',
          message: `Booking confirmation detected: "${confirmationCheck.phrase}"`,
          timestamp: new Date().toISOString(),
          duration: Date.now() - stepStart,
        });
      } else {
        this.addStep({
          name: 'Check Confirmation',
          status: 'success',
          message: 'No explicit confirmation detected - booking may require additional steps',
          timestamp: new Date().toISOString(),
          duration: Date.now() - stepStart,
        });
        this.testResult.warnings.push(
          'Could not verify booking confirmation. Manual verification recommended.'
        );
      }
    } catch (error) {
      this.addStep({
        name: 'Check Confirmation',
        status: 'failed',
        message: `Error checking confirmation: ${error instanceof Error ? error.message : 'Unknown error'}`,
        timestamp: new Date().toISOString(),
        duration: Date.now() - stepStart,
      });
    }
  }

  /**
   * Capture a screenshot
   */
  private async captureScreenshot(name: string): Promise<void> {
    try {
      const screenshot = await this.page!.screenshot({ type: 'png' });
      this.testResult.screenshots.push({
        name,
        timestamp: new Date().toISOString(),
        data: screenshot.toString('base64'),
      });
    } catch (error) {
      this.testResult.warnings.push(
        `Failed to capture screenshot "${name}": ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Add a step to the test result
   */
  private addStep(step: ValidationStep): void {
    this.testResult.steps.push(step);
    if (this.options.onProgress) {
      this.options.onProgress(step);
    }
  }

  /**
   * Generate insights from the test results
   */
  private generateInsights(): void {
    // Demo button insights
    if (this.testResult.demoButtonFound) {
      const confidence = this.testResult.demoButtonDetails?.confidence || 0;
      if (confidence >= 0.9) {
        this.testResult.insights.push(
          'Clear and prominent "Book a Demo" CTA detected'
        );
      } else if (confidence >= 0.7) {
        this.testResult.insights.push(
          'Demo CTA found but could be more prominent'
        );
      }
    } else {
      this.testResult.insights.push(
        'No demo booking CTA found - consider adding a clear "Book a Demo" button'
      );
    }

    // Platform insights
    if (this.testResult.bookingPlatform) {
      this.testResult.insights.push(
        `Using ${this.testResult.bookingPlatform.name} for scheduling`
      );
    }

    // Form insights
    const totalFields = this.testResult.formsDetected.reduce(
      (sum, form) => sum + form.length,
      0
    );
    if (totalFields > 5) {
      this.testResult.insights.push(
        `Form has ${totalFields} fields - consider reducing to improve conversion`
      );
    }

    // Success rate insight
    const successSteps = this.testResult.steps.filter(
      (s) => s.status === 'success'
    ).length;
    const totalSteps = this.testResult.steps.filter(
      (s) => s.status !== 'skipped'
    ).length;
    if (totalSteps > 0) {
      const successRate = (successSteps / totalSteps) * 100;
      this.testResult.insights.push(
        `Overall flow success rate: ${successRate.toFixed(0)}%`
      );
    }

    // Timing insights
    if (this.testResult.totalDuration) {
      const seconds = this.testResult.totalDuration / 1000;
      if (seconds > 30) {
        this.testResult.insights.push(
          `Total flow took ${seconds.toFixed(1)}s - consider optimizing page load time`
        );
      }
    }
  }

  /**
   * Map HTML input types to our FormField type
   */
  private mapInputType(htmlType: string): FormField['type'] {
    const typeMap: Record<string, FormField['type']> = {
      text: 'text',
      email: 'email',
      tel: 'phone',
      phone: 'phone',
      textarea: 'textarea',
      select: 'select',
      'select-one': 'select',
      checkbox: 'checkbox',
      radio: 'radio',
      date: 'date',
      time: 'time',
      datetime: 'date',
      'datetime-local': 'date',
    };

    return typeMap[htmlType] || 'other';
  }

  /**
   * Clean up browser resources
   */
  private async cleanup(): Promise<void> {
    if (this.page) {
      await this.page.close().catch(() => {});
    }
    if (this.context) {
      await this.context.close().catch(() => {});
    }
    if (this.browser) {
      await this.browser.close().catch(() => {});
    }
  }
}
