import { Server } from "socket.io";
import { authenticateSocket } from "./socket.middleware.js";
import logger from "../utils/logger.js";
import User from "../models/user.model.js";
import Conversation from "../models/conversation.model.js";
import Notification from "../models/notification.model.js";
import {
    addOnlineUser,
    removeOnlineUser,
    isUserOnline,
    getOnlineUserIds,
} from "./presence.js";
import {
    markMessageDelivered,
    markMessageRead,
} from "../services/messageReceipt.service.js";
import { markNotificationAsRead } from "../services/notification.service.js";

let io;

export const initializeSocket = (server) => {
    const allowedOrigins = (process.env.CLIENT_URL || "")
        .split(",")
        .map((origin) => origin.trim().replace(/\/$/, ""))
        .filter(Boolean);

    io = new Server(server, {
        cors: {
            origin:
                allowedOrigins.length === 1
                    ? allowedOrigins[0]
                    : allowedOrigins,
            credentials: true,
        },
    });

    io.use(authenticateSocket);

    io.on("connection", (socket) => {
        const userId = socket.user._id.toString();

        logger.info(
            `Socket connected: ${socket.id} - User: ${socket.user.name}`
        );

        // Join personal user room
        socket.join(`user:${userId}`);

        // Track online status and only broadcast if this is their first active tab
        const becameOnline = addOnlineUser(userId, socket.id);

        socket.emit("presence-state", {
            onlineUserIds: getOnlineUserIds(),
        });

        if (becameOnline) {
            socket.broadcast.emit("user-online", { userId });
        }

        // Typing Start
        socket.on("typing-start", async (payload = {}) => {
            try {
                const { conversationId } = payload || {};
                if (!conversationId) return;

                const conversation = await Conversation.findById(
                    conversationId
                ).select("participants");

                if (!conversation) return;

                const isParticipant = conversation.participants.some(
                    (participant) => participant.toString() === userId
                );

                if (!isParticipant) {
                    logger.warn(
                        `Unauthorized typing-start attempt by user ${userId}`
                    );
                    return;
                }

                const recipientId = conversation.participants.find(
                    (participant) => participant.toString() !== userId
                );

                if (!recipientId) return;

                socket.to(`user:${recipientId}`).emit("user-typing", {
                    userId,
                    conversationId,
                    isTyping: true,
                });
            } catch (error) {
                logger.error("Typing start event failed", {
                    message: error.message,
                    stack: error.stack,
                    userId,
                });
            }
        });

        // Typing Stop
        socket.on("typing-stop", async (payload = {}) => {
            try {
                const { conversationId } = payload || {};
                if (!conversationId) return;

                const conversation = await Conversation.findById(
                    conversationId
                ).select("participants");

                if (!conversation) return;

                const isParticipant = conversation.participants.some(
                    (participant) => participant.toString() === userId
                );

                if (!isParticipant) {
                    logger.warn(
                        `Unauthorized typing-stop attempt by user ${userId}`
                    );
                    return;
                }

                const recipientId = conversation.participants.find(
                    (participant) => participant.toString() !== userId
                );

                if (!recipientId) return;

                socket.to(`user:${recipientId}`).emit("user-typing", {
                    userId,
                    conversationId,
                    isTyping: false,
                });
            } catch (error) {
                logger.error("Typing stop event failed", {
                    message: error.message,
                    stack: error.stack,
                    userId,
                });
            }
        });

        // Message Delivered
        socket.on("message-delivered", async (payload = {}) => {
            try {
                const { messageId } = payload || {};
                if (!messageId) return;

                const message = await markMessageDelivered(messageId, userId);

                io.to(`user:${message.sender.toString()}`).emit(
                    "message-delivered",
                    {
                        messageId: message._id.toString(),
                        conversationId: message.conversation.toString(),
                    }
                );
            } catch (error) {
                logger.error("Failed to mark message as delivered", {
                    messageId: payload?.messageId,
                    userId,
                    message: error.message,
                });
            }
        });

        // Message Read
        socket.on("message-read", async (payload = {}) => {
            try {
                const { messageId } = payload || {};
                if (!messageId) return;

                const message = await markMessageRead(messageId, userId);

                const notification = await Notification.findOne({
                    recipient: userId,
                    message: message._id,
                    read: false,
                });

                if (notification) {
                    await markNotificationAsRead(notification._id, userId);

                    io.to(`user:${userId}`).emit("notification-read", {
                        notificationId: notification._id.toString(),
                        type: notification.type,
                        conversationId: message.conversation.toString(),
                        messageId: message._id.toString(),
                    });
                }

                io.to(`user:${message.sender.toString()}`).emit(
                    "message-read",
                    {
                        messageId: message._id.toString(),
                        conversationId: message.conversation.toString(),
                        readAt: message.readAt,
                    }
                );
            } catch (error) {
                logger.error("Failed to mark message as read", {
                    messageId: payload?.messageId,
                    userId,
                    message: error.message,
                });
            }
        });

        // Socket Disconnect
        socket.on("disconnect", async (reason) => {
            try {
                const becameOffline = removeOnlineUser(userId, socket.id);

                if (becameOffline) {
                    const offlineAt = new Date();

                    await User.findByIdAndUpdate(userId, {
                        lastSeenAt: offlineAt,
                    });

                    if (!isUserOnline(userId)) {
                        socket.broadcast.emit("user-offline", {
                            userId,
                            lastSeenAt: offlineAt,
                        });
                    }
                }

                logger.info(`Socket disconnected: ${socket.id} - ${reason}`);
            } catch (error) {
                logger.error("Error handling socket disconnect", {
                    userId,
                    message: error.message,
                });
            }
        });
    });

    logger.info("Socket.IO initialized successfully");

    return io;
};

export const getIO = () => {
    if (!io) {
        throw new Error("Socket.IO has not been initialized");
    }

    return io;
};