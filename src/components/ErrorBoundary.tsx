import { Component, type ErrorInfo, type ReactNode } from 'react';
import { getReadableErrorMessage } from '../lib/firebase';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: getReadableErrorMessage(error),
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Unhandled UI error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF9F7] flex items-center justify-center px-6">
          <div className="max-w-md w-full bg-white border border-[#1F1D1B]/10 p-8 text-center">
            <h1 className="font-serif text-3xl text-[#1F1D1B] mb-3">
              Something interrupted the loom
            </h1>
            <p className="text-sm text-[#6B655E] leading-relaxed mb-6">
              {this.state.message || 'Please reload the page to resume browsing.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 text-sm font-medium bg-[#7A232E] text-white hover:bg-[#5E1A23] transition-colors cursor-pointer"
            >
              Reload Storefront
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
