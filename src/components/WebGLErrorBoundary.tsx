import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  tone?: 'light' | 'dark';
  fallbackTitle?: string;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class WebGLErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'WebGL rendering context could not be initialized.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('BioVerse WebGL boundary caught error:', error, info);
  }

  private handleRetry = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  public render() {
    if (this.state.hasError) {
      const isDark = this.props.tone === 'dark';
      return (
        <div
          className={`flex h-full w-full flex-col items-center justify-center p-8 text-center ${
            isDark ? 'bg-[#080909] text-[#E8E5DE]' : 'bg-[#E6DFD2] text-[#101010]'
          }`}
          role="alert"
        >
          <p className="font-mono-sci text-[10px] tracking-[0.2em] uppercase text-[#B83232] mb-3">
            Specimen Renderer Unavailable
          </p>
          <h3 className="font-display text-xl font-medium tracking-tight mb-2">
            {this.props.fallbackTitle ?? '3D Viewport Could Not Initialize'}
          </h3>
          <p
            className={`max-w-md text-xs leading-relaxed mb-6 ${
              isDark ? 'text-[#9A968E]' : 'text-[#5E5951]'
            }`}
          >
            {this.state.errorMessage} Your browser or GPU may have restricted WebGL acceleration.
          </p>
          <button
            type="button"
            onClick={this.handleRetry}
            className={`border px-5 py-2.5 font-mono-sci text-[10px] uppercase tracking-[0.16em] transition-colors cursor-pointer ${
              isDark
                ? 'border-[#E8E5DE]/30 text-[#E8E5DE] hover:border-[#B83232] hover:bg-[#B83232]/15'
                : 'border-[#101010]/30 text-[#101010] hover:border-[#B83232] hover:text-[#B83232]'
            }`}
          >
            Retry Viewport
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
