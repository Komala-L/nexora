import { io } from "socket.io-client";

const rawUrl =
    import.meta.env.VITE_SOCKET_URL ||
    import.meta.env.VITE_API_BASE_URL ||
    "http://localhost:5000";

const getSocketOrigin = (url) => {
    try {
        return new URL(url).origin;
    } catch {
        return "http://localhost:5000";
    }
};

export const socket = io(getSocketOrigin(rawUrl), {
    autoConnect: false,
    withCredentials: true,
    transports: ["websocket", "polling"],
});