import React, { Component, ErrorInfo, ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  children?: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
  };

  public static getDerivedStateFromError(_: Error): State {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        this.props.fallback || (
          <div className="flex flex-col items-center justify-center p-8 text-center space-y-4 rounded-2xl border bg-destructive/5 text-destructive">
            <AlertTriangle className="size-12" />
            <h2 className="text-xl font-bold">عذراً، حدث خطأ ما</h2>
            <p className="text-sm opacity-80">تعذّر تحميل هذا الجزء من التطبيق حالياً.</p>
            <Button 
              variant="outline" 
              onClick={() => this.setState({ hasError: false })}
              className="mt-2"
            >
              إعادة المحاولة
            </Button>
          </div>
        )
      );
    }

    return this.props.children;
  }
}
