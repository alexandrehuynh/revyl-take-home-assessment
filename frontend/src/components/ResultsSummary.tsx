import { TestResult } from '../types';

interface ResultsSummaryProps {
  result: TestResult;
}

function StatusBadge({ success }: { success: boolean }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
        success
          ? 'bg-green-100 text-green-800'
          : 'bg-red-100 text-red-800'
      }`}
    >
      {success ? 'Passed' : 'Failed'}
    </span>
  );
}

function formatDuration(ms?: number): string {
  if (!ms) return 'N/A';
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

export function ResultsSummary({ result }: ResultsSummaryProps) {
  const overallSuccess =
    result.status === 'completed' &&
    result.demoButtonFound &&
    result.errors.length === 0;

  return (
    <div className="bg-white rounded-lg border border-gray-200 overflow-hidden animate-fadeIn">
      {/* Header */}
      <div
        className={`px-4 py-4 ${
          overallSuccess ? 'bg-green-50' : 'bg-red-50'
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {overallSuccess ? (
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                <svg
                  className="w-6 h-6 text-green-600"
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
            ) : (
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
            )}
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                {overallSuccess
                  ? 'Validation Successful'
                  : 'Validation Found Issues'}
              </h2>
              <p className="text-sm text-gray-600 truncate max-w-md">
                {result.url}
              </p>
            </div>
          </div>
          <span className="text-sm text-gray-500">
            {formatDuration(result.totalDuration)}
          </span>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="px-4 py-4 border-b border-gray-200">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="flex flex-col">
            <span className="text-xs text-gray-500 uppercase tracking-wide">
              Demo Button
            </span>
            <div className="mt-1 flex items-center gap-2">
              <StatusBadge success={result.demoButtonFound} />
              {result.demoButtonDetails && (
                <span className="text-xs text-gray-500">
                  ({(result.demoButtonDetails.confidence * 100).toFixed(0)}%
                  confidence)
                </span>
              )}
            </div>
          </div>
          <div className="flex flex-col">
            <span className="text-xs text-gray-500 uppercase tracking-wide">
              Booking Platform
            </span>
            <span className="mt-1 text-sm font-medium text-gray-900">
              {result.bookingPlatform?.name || 'Not detected'}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-xs text-gray-500 uppercase tracking-wide">
              Forms Found
            </span>
            <span className="mt-1 text-sm font-medium text-gray-900">
              {result.formsDetected.length} form(s)
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-xs text-gray-500 uppercase tracking-wide">
              Booking Complete
            </span>
            <StatusBadge success={result.bookingCompleted} />
          </div>
        </div>
      </div>

      {/* Demo Button Details */}
      {result.demoButtonDetails && (
        <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
          <h4 className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">
            Primary CTA Detected
          </h4>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center px-3 py-1 rounded-md bg-primary-100 text-primary-800 text-sm font-medium">
              "{result.demoButtonDetails.text}"
            </span>
            <span className="text-xs text-gray-500">
              Type: {result.demoButtonDetails.type}
            </span>
          </div>
        </div>
      )}

      {/* Errors */}
      {result.errors.length > 0 && (
        <div className="px-4 py-3 border-b border-gray-200 bg-red-50">
          <h4 className="text-xs font-medium text-red-800 uppercase tracking-wide mb-2">
            Errors ({result.errors.length})
          </h4>
          <ul className="space-y-1">
            {result.errors.map((error, index) => (
              <li key={index} className="text-sm text-red-700 flex items-start gap-2">
                <svg
                  className="w-4 h-4 mt-0.5 flex-shrink-0"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                    clipRule="evenodd"
                  />
                </svg>
                {error}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Warnings */}
      {result.warnings.length > 0 && (
        <div className="px-4 py-3 border-b border-gray-200 bg-yellow-50">
          <h4 className="text-xs font-medium text-yellow-800 uppercase tracking-wide mb-2">
            Warnings ({result.warnings.length})
          </h4>
          <ul className="space-y-1">
            {result.warnings.map((warning, index) => (
              <li
                key={index}
                className="text-sm text-yellow-700 flex items-start gap-2"
              >
                <svg
                  className="w-4 h-4 mt-0.5 flex-shrink-0"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                    clipRule="evenodd"
                  />
                </svg>
                {warning}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Insights */}
      {result.insights.length > 0 && (
        <div className="px-4 py-3 bg-blue-50">
          <h4 className="text-xs font-medium text-blue-800 uppercase tracking-wide mb-2">
            Insights
          </h4>
          <ul className="space-y-1">
            {result.insights.map((insight, index) => (
              <li
                key={index}
                className="text-sm text-blue-700 flex items-start gap-2"
              >
                <svg
                  className="w-4 h-4 mt-0.5 flex-shrink-0"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                    clipRule="evenodd"
                  />
                </svg>
                {insight}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
