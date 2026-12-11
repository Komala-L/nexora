const API_BASE_URL = `${import.meta.env.VITE_API_BASE_URL || "http://localhost:5000"}/api/v1`;

export const registerUser = async (userData) => {
    const response = await fetch(
        `${API_BASE_URL}/auth/register`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            credentials: "include",
            body: JSON.stringify(userData),
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.message || "Registration failed"
        );
    }

    return data;
};

export const loginUser = async (credentials) => {
    const response = await fetch(
        `${API_BASE_URL}/auth/login`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            credentials: "include",
            body: JSON.stringify(credentials),
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.message || "Login failed"
        );
    }

    return data;
};

export const getCurrentUser = async (retryOnUnauthorized = true) => {
    const response = await fetch(`${API_BASE_URL}/users/me`, {
        method: "GET",
        credentials: "include",
    });

    if (response.status === 401 && retryOnUnauthorized) {
        try {
            await refreshAccessToken();
            return getCurrentUser(false);
        } catch {
            // Fall through to throw original 401
        }
    }

    const data = await response.json();

    if (!response.ok) {
        const error = new Error(data.message || "Failed to fetch current user");
        error.status = response.status;
        throw error;
    }

    return data;
};

export const logoutUser = async () => {
    const response = await fetch(
        `${API_BASE_URL}/auth/logout`,
        {
            method: "POST",
            credentials: "include",
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.message || "Logout failed"
        );
    }

    return data;
};

export const refreshAccessToken = async () => {
    const response = await fetch(`${API_BASE_URL}/auth/refresh-token`, {
        method: "POST",
        credentials: "include",
    });

    if (!response.ok) {
        throw new Error("Session refresh failed");
    }

    return response.json();
};

export const demoLoginUser = async () => {
    const response = await fetch(`${API_BASE_URL}/auth/demo-login`, {
        method: "POST",
        credentials: "include",
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Demo login failed");
    }

    return data;
};