import React from 'react';

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: '' };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error: String(error?.message || error) };
    }

    componentDidCatch(error, errorInfo) {
        console.error('EXACT ERROR:', error.message)
        console.error('COMPONENT STACK:', errorInfo.componentStack)
        console.error('ERROR STACK:', error.stack)
        this.setState({ 
            error: error.message,
            errorInfo: errorInfo,
            errorStack: error.stack 
        })
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen flex items-center justify-center bg-gray-50">
                    <div className="text-center p-8 bg-white rounded-xl shadow-2xl border border-gray-100 max-w-md">
                        <div className="text-4xl mb-4">⚠️</div>
                        <h2 className="text-2xl font-bold text-gray-800 mb-2">Something went wrong</h2>
                        <p className="text-gray-500 mb-6 text-sm">{this.state.error}</p>
                        <pre style={{fontSize: 10, textAlign: 'left', overflow: 'auto', maxHeight: 200, marginBottom: 20, padding: 10, background: '#f5f5f5', borderRadius: 4}}>
                            {this.state.errorStack || 'No stack trace available'}
                        </pre>
                        {this.state.errorInfo && (
                            <pre style={{fontSize: 10, textAlign: 'left', overflow: 'auto', maxHeight: 200, marginBottom: 20, padding: 10, background: '#f5f5f5', borderRadius: 4}}>
                                {this.state.errorInfo.componentStack || 'No component stack available'}
                            </pre>
                        )}
                        <button 
                            onClick={() => window.location.reload()} 
                            className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100"
                        >
                            Refresh Page
                        </button>
                    </div>
                </div>
            );
        }
        return this.props.children;
    }
}

export default ErrorBoundary;
