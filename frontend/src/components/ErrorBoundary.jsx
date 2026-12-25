import { APP_BASE } from '../config/constants';
import { Component } from 'react';

export function ErrorScreen() {
  return (
    <main className="page-loader page-loader--full">
      <div className="empty">
        <h2>This page could not be displayed</h2>
        <p>Your account and funds are not affected. Reload to try again, or go back to the campaign list.</p>
        <div className="row">
          <button type="button" className="btn btn-secondary" onClick={() => window.location.assign(APP_BASE)}>
            Go to campaigns
          </button>
          <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
            Reload page
          </button>
        </div>
      </div>
    </main>
  );
}

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    if (import.meta.env.DEV) {
      console.error('UI ErrorBoundary caught:', error);
    }
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return <ErrorScreen />;
  }
}
