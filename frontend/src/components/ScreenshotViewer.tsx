import { useState } from 'react';
import { TestResult } from '../types';

interface ScreenshotViewerProps {
  screenshots: TestResult['screenshots'];
}

export function ScreenshotViewer({ screenshots }: ScreenshotViewerProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (screenshots.length === 0) {
    return null;
  }

  const selectedScreenshot = screenshots[selectedIndex];

  return (
    <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
      <div className="px-4 py-3 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
        <h3 className="text-sm font-medium text-gray-900">Screenshots</h3>
        <span className="text-xs text-gray-500">
          {selectedIndex + 1} of {screenshots.length}
        </span>
      </div>

      {/* Screenshot tabs */}
      <div className="flex border-b border-gray-200 overflow-x-auto">
        {screenshots.map((screenshot, index) => (
          <button
            key={screenshot.name}
            onClick={() => setSelectedIndex(index)}
            className={`px-4 py-2 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
              selectedIndex === index
                ? 'border-primary-500 text-primary-600 bg-primary-50'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            {screenshot.name.replace(/-/g, ' ')}
          </button>
        ))}
      </div>

      {/* Screenshot display */}
      <div className="p-4 bg-gray-100">
        <div className="relative bg-white rounded-lg shadow-sm overflow-hidden">
          <img
            src={`data:image/png;base64,${selectedScreenshot.data}`}
            alt={selectedScreenshot.name}
            className="w-full h-auto"
          />
        </div>
        <p className="mt-2 text-xs text-gray-500 text-center">
          Captured at{' '}
          {new Date(selectedScreenshot.timestamp).toLocaleTimeString()}
        </p>
      </div>

      {/* Navigation buttons */}
      {screenshots.length > 1 && (
        <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex justify-between">
          <button
            onClick={() =>
              setSelectedIndex((prev) =>
                prev > 0 ? prev - 1 : screenshots.length - 1
              )
            }
            className="px-3 py-1.5 text-sm text-gray-600 hover:text-gray-900 flex items-center gap-1"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 19l-7-7 7-7"
              />
            </svg>
            Previous
          </button>
          <button
            onClick={() =>
              setSelectedIndex((prev) =>
                prev < screenshots.length - 1 ? prev + 1 : 0
              )
            }
            className="px-3 py-1.5 text-sm text-gray-600 hover:text-gray-900 flex items-center gap-1"
          >
            Next
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 5l7 7-7 7"
              />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}
