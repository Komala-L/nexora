const onlineUsers = new Map();

export const addOnlineUser = (userId, socketId) => {
    const id = userId.toString();
    const wasOffline = !onlineUsers.has(id);

    if (wasOffline) {
        onlineUsers.set(id, new Set());
    }

    onlineUsers.get(id).add(socketId);
    return wasOffline;
};

export const removeOnlineUser = (userId, socketId) => {
    const id = userId.toString();
    const userSockets = onlineUsers.get(id);

    if (!userSockets) {
        return false;
    }

    userSockets.delete(socketId);

    if (userSockets.size === 0) {
        onlineUsers.delete(id);
        return true;
    }

    return false;
};

export const isUserOnline = (userId) => {
    return onlineUsers.has(userId.toString());
};

export const getOnlineUserIds = () => {
    return Array.from(onlineUsers.keys());
};