const API_BASE_URL = `${import.meta.env.VITE_API_BASE_URL || "http://localhost:5000"}/api/v1`;

export const askNexoraDiscover = async (query) => {
    const response = await fetch(`${API_BASE_URL}/ai/discover-search`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ query }),
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "AI Orbit search failed");
    }

    return data;
};

export const sendOrbitChatMessage = async ({
    message,
    history = [],
    lastCandidateIds = [],
}) => {
    const response = await fetch(`${API_BASE_URL}/ai/chat`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
            message,
            history,
            lastCandidateIds,
        }),
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Orbit AI request failed");
    }

    return data;
};

export const openDirectChat = async (targetUserId) => {
    const response = await fetch(
        `${API_BASE_URL}/ai/direct-chat/${targetUserId}`,
        {
            method: "POST",
            credentials: "include",
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Unable to open conversation");
    }

    return data;
};