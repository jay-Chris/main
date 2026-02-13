const API_BASE = 'http://localhost:3001/api';

function apiCall(endpoint, options = {}) {
    const token = localStorage.getItem('token');
    const headers = {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        ...options.headers,
    };
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    return fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers,
    }).then(res => {
        if (!res.ok) {
            // Attempt to parse JSON body for detailed errors (e.g. validation)
            return res.text().then(text => {
                try {
                    const body = text ? JSON.parse(text) : {};
                    const message = body.message || body.error || `HTTP ${res.status}: ${res.statusText}`;
                    const err = new Error(message);
                    err.status = res.status;
                    err.body = body;

                    // If unauthorized, clear local session to avoid repeated 401s
                    if (res.status === 401) {
                        try { localStorage.removeItem('token'); localStorage.removeItem('auth'); } catch (e) {}
                    }

                    throw err;
                } catch (e) {
                    // Fall back to a generic error
                    if (res.status === 401) {
                        try { localStorage.removeItem('token'); localStorage.removeItem('auth'); } catch (e) {}
                    }
                    throw new Error(`HTTP ${res.status}: ${res.statusText}`);
                }
            });
        }
        // Try parsing JSON, but handle empty responses
        if (res.status === 204) return null;
        return res.json();
    });
}

export { apiCall };