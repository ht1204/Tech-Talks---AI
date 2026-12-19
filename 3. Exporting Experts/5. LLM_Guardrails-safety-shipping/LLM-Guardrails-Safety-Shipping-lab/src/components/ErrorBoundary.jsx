import { Component } from 'react';

// Per-section error boundary: a render crash in one tab shows an inline
// error card (Nav stays usable) instead of unmounting the whole app to a
// dark screen.
class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    console.error('[ErrorBoundary]', error);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="section-body">
          <div className="section-inner">
            <div className="panel danger-left">
              <div className="panel-title"><span className="panel-title-icon">💥</span>This section crashed while rendering</div>
              <div className="error-text mono-sm mt-8">{String(this.state.error?.message || this.state.error)}</div>
              <button className="btn btn-ghost mt-12" onClick={() => this.setState({ error: null })}>↺ Try again</button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
