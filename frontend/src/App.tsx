import { useState } from 'react';
import { UrlInput, StepsList, ResultsSummary, ScreenshotViewer } from './components';
import { startValidation } from './api/validate';
import { TestResult } from './types';

function App() {
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<TestResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (url: string) => {
    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await startValidation({ url });

      if (response.success && response.result) {
        setResult(response.result);
      } else {
        setError(response.error || 'Validation failed');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center">
              <svg
                className="w-6 h-6 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">
                Lead Funnel Validator
              </h1>
              <p className="text-sm text-gray-500">
                Test your "Book a Demo" conversion flow
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {/* Input Section */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
          <div className="flex flex-col items-center">
            <div className="text-center mb-6">
              <h2 className="text-lg font-semibold text-gray-900">
                Enter a Landing Page URL
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                We'll automatically test the demo booking flow and report the
                results
              </p>
            </div>
            <UrlInput onSubmit={handleSubmit} isLoading={isLoading} />
          </div>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center animate-fadeIn">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary-100 mb-4">
              <svg
                className="w-8 h-8 text-primary-600 animate-spin"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Validating Demo Flow
            </h3>
            <p className="text-sm text-gray-500 loading-dots">
              Testing the booking flow
            </p>
          </div>
        )}

        {/* Error State */}
        {error && !isLoading && (
          <div className="bg-red-50 rounded-xl border border-red-200 p-6 animate-fadeIn">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                <svg
                  className="w-6 h-6 text-red-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-red-900">
                  Validation Failed
                </h3>
                <p className="text-sm text-red-700 mt-1">{error}</p>
              </div>
            </div>
          </div>
        )}

        {/* Results */}
        {result && !isLoading && (
          <div className="space-y-6 animate-fadeIn">
            {/* Summary */}
            <ResultsSummary result={result} />

            {/* Two column layout for steps and screenshots */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Steps */}
              <StepsList steps={result.steps} />

              {/* Screenshots */}
              <ScreenshotViewer screenshots={result.screenshots} />
            </div>

            {/* Forms Detected */}
            {result.formsDetected.length > 0 && (
              <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
                  <h3 className="text-sm font-medium text-gray-900">
                    Forms Detected ({result.formsDetected.length})
                  </h3>
                </div>
                <div className="p-4">
                  {result.formsDetected.map((form, formIndex) => (
                    <div key={formIndex} className="mb-4 last:mb-0">
                      <h4 className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">
                        Form {formIndex + 1}
                      </h4>
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                        {form.map((field, fieldIndex) => (
                          <div
                            key={fieldIndex}
                            className="bg-gray-50 rounded px-3 py-2"
                          >
                            <p className="text-xs text-gray-500">
                              {field.label || field.name || 'Unnamed field'}
                            </p>
                            <p className="text-sm text-gray-900">
                              {field.type}
                              {field.required && (
                                <span className="text-red-500 ml-1">*</span>
                              )}
                            </p>
                            {field.value && (
                              <p className="text-xs text-green-600 mt-1 truncate">
                                Filled: {field.value}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !result && !error && (
          <div className="text-center py-12">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 mb-4">
              <svg
                className="w-8 h-8 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
                />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No test results yet
            </h3>
            <p className="text-sm text-gray-500">
              Enter a URL above to start testing your demo booking flow
            </p>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-200 mt-auto">
        <div className="max-w-6xl mx-auto px-4 py-4 sm:px-6 lg:px-8">
          <p className="text-sm text-gray-500 text-center">
            Lead Funnel Validation Tool - Revyl AI Take-Home Assessment
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;
