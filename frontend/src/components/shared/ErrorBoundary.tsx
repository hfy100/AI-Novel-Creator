import { Component } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="flex flex-col items-center justify-center gap-4 p-12">
          <AlertTriangle className="h-10 w-10 text-destructive" />
          <h2 className="text-lg font-semibold">页面出错了</h2>
          <p className="text-sm text-muted-foreground">
            {this.state.error?.message || '发生了未知错误'}
          </p>
          <div className="flex gap-2">
            <Button onClick={() => window.location.reload()}>刷新页面</Button>
            <Button variant="outline" onClick={() => (window.location.href = '/')}>
              返回首页
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
