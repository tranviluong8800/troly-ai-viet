import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'Lỗi khởi tạo giao diện',
    };
  }

  componentDidCatch(error: unknown): void {
    console.error('App render error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-gradient-to-br from-[#1A0B42] via-[#31107A] to-[#172554] text-white flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-3xl p-6 bg-white/10 border border-white/25 text-center space-y-3">
            <h1 className="text-lg font-bold">Trợ Lý AI Việt</h1>
            <p className="text-sm text-white/80">
              Ứng dụng vừa gặp sự cố nhỏ khi khởi động ({this.state.message}).
            </p>
            <button
              type="button"
              onClick={() => {
                try {
                  localStorage.removeItem('troly_ai_viet_settings_v1');
                } catch {
                  // ignore
                }
                window.location.reload();
              }}
              className="px-4 py-2.5 rounded-xl liquid-glass-btn text-xs font-bold cursor-pointer"
            >
              Khởi động lại ứng dụng
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  );
}
