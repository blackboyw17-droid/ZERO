import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { errorHandling } from '../core/errorHandling';
import { languageSystem } from '../core/languageSystem';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Unexpected runtime error',
    };
  }

  componentDidCatch(error: Error): void {
    errorHandling.report({
      type: 'runtime',
      severity: 'critical',
      source: 'ReactErrorBoundary',
      rawError: error,
      userMessageAr: 'حدث خطأ غير متوقع في واجهة التطبيق، وتمت حماية بياناتك.',
      userMessageEn: 'An unexpected UI error occurred; your data has been preserved.',
    });
  }

  handleRecover = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (this.state.hasError) {
      const isAr = languageSystem.isRTL();
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
          <div className="max-w-md w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-center space-y-4">
            <div className="mx-auto w-12 h-12 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {isAr ? 'استعادة آمنة لنظام ZERO' : 'ZERO Safe Recovery'}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {isAr
                ? 'تم احتواء خطأ تشغيلي دون التأثير على بياناتك المحفوظة. يمكنك استئناف العمل فورًا.'
                : 'A runtime issue was contained without affecting your saved data. You can resume immediately.'}
            </p>
            <button
              onClick={this.handleRecover}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium text-white bg-slate-900 dark:bg-blue-600 hover:opacity-90 transition-opacity"
            >
              <RotateCcw className="w-4 h-4" />
              {isAr ? 'استعادة الواجهة' : 'Recover Interface'}
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
