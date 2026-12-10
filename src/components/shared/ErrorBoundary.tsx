import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('RHT Ventures UI ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#07080A] text-[#F4F5F7] flex items-center justify-center p-6">
          <div className="max-w-lg w-full border border-white/10 bg-[#0D0F14] rounded-xl p-8 space-y-4">
            <p className="text-xs text-[#C8A97E] font-mono-tabular">System Recovery</p>
            <h1 className="text-2xl font-display font-medium">A section encountered an error</h1>
            <p className="text-sm text-[#98A0AE] leading-relaxed">
              The interface isolated an unexpected issue. You can reload safely without losing saved database records.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-medium rounded-lg bg-[#C8A97E] text-[#07080A] hover:bg-[#DEC29B] transition-colors"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
