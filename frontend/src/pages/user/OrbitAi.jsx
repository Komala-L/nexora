import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
    Bot,
    Check,
    Clock,
    Loader2,
    MessageSquare,
    RotateCcw,
    Send,
    Sparkles,
    UserPlus,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import {
    sendOrbitChatMessage,
    openDirectChat,
} from "../../services/ai.service";
import { sendConnectionRequest } from "../../services/connection.service";

const INITIAL_CHIPS = [
    "Find backend engineers near me who know Node.js or PostgreSQL",
    "Show AI developers interested in RAG pipelines or agents",
    "Who is preparing for DSA & system design interviews?",
];

const MAX_STORED_MESSAGES = 30;

const createWelcomeMessage = (firstName) => ({
    id: "welcome",
    role: "assistant",
    content: `Hi ${firstName}! I'm Orbit AI, your connection concierge. Tell me who you'd like to meet—skills, learning goals, or distance—and I'll surface the best matches in your orbit. You can also ask me to narrow results down or compare profiles.`,
    users: [],
    followUpChips: INITIAL_CHIPS,
});

const loadSavedSession = (storageKey) => {
    try {
        const raw = sessionStorage.getItem(storageKey);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed?.messages) && parsed.messages.length > 0) {
            return {
                messages: parsed.messages,
                statusOverrides: parsed.statusOverrides || {},
            };
        }
    } catch {
        // Ignore corrupted or unavailable sessionStorage
    }
    return null;
};

const OrbitAi = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const bottomRef = useRef(null);

    const firstName = user?.name?.split(" ")[0] || "there";
    const userId = user?._id || user?.id || "default";
    const storageKey = `nexora_orbit_ai_${userId}`;

    const [messages, setMessages] = useState(() => {
        const saved = loadSavedSession(storageKey);
        return saved ? saved.messages : [createWelcomeMessage(firstName)];
    });

    const [statusOverrides, setStatusOverrides] = useState(() => {
        const saved = loadSavedSession(storageKey);
        return saved ? saved.statusOverrides : {};
    });

    const [input, setInput] = useState("");
    const [isSending, setIsSending] = useState(false);
    const [connectingIds, setConnectingIds] = useState({});
    const [openingChatIds, setOpeningChatIds] = useState({});
    const location = useLocation();
    const initialPromptRanRef = useRef(false);

    useEffect(() => {
        try {
            sessionStorage.setItem(
                storageKey,
                JSON.stringify({
                    messages: messages.slice(-MAX_STORED_MESSAGES),
                    statusOverrides,
                })
            );
        } catch {
            // Ignore quota or storage restriction errors
        }
    }, [storageKey, messages, statusOverrides]);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, isSending]);

    const getLastCandidateIds = () => {
        for (let i = messages.length - 1; i >= 0; i -= 1) {
            if (messages[i].users?.length > 0) {
                return messages[i].users.map((u) => u._id);
            }
        }
        return [];
    };

    const handleSend = async (customText) => {
        const text = (customText ?? input).trim();
        if (!text || isSending) return;

        if (!customText) {
            setInput("");
        }

        const userMsg = {
            id: `u-${Date.now()}`,
            role: "user",
            content: text,
        };

        const updatedHistory = [...messages, userMsg].map((m) => ({
            role: m.role,
            content: m.content,
        }));

        setMessages((prev) => [...prev, userMsg]);
        setIsSending(true);

        try {
            const response = await sendOrbitChatMessage({
                message: text,
                history: updatedHistory,
                lastCandidateIds: getLastCandidateIds(),
            });

            const payload = response.data || {};

            setMessages((prev) => [
                ...prev,
                {
                    id: `a-${Date.now()}`,
                    role: "assistant",
                    content:
                        payload.reply ||
                        "Here are the closest matches I found in your orbit.",
                    users: payload.users || [],
                    interpretedSummary:
                        payload.interpretedFilters?.interpretedSummary || "",
                    followUpChips: payload.followUpChips || [],
                },
            ]);
        } catch (error) {
            setMessages((prev) => [
                ...prev,
                {
                    id: `err-${Date.now()}`,
                    role: "assistant",
                    content:
                        error.message ||
                        "Sorry, I ran into an issue searching your orbit. Please try again.",
                    users: [],
                    followUpChips: INITIAL_CHIPS,
                },
            ]);
        } finally {
            setIsSending(false);
        }
    };

    useEffect(() => {
        if (initialPromptRanRef.current) return;

        const params = new URLSearchParams(location.search);
        const incomingPrompt =
            location.state?.initialPrompt || params.get("q") || "";

        if (incomingPrompt.trim()) {
            initialPromptRanRef.current = true;
            handleSend(incomingPrompt.trim());
            navigate("/orbit-ai", { replace: true, state: null });
        }
    }, [location.search, location.state]);

    const handleConnect = async (targetUserId) => {
        if (connectingIds[targetUserId]) return;

        setConnectingIds((prev) => ({ ...prev, [targetUserId]: true }));
        try {
            const res = await sendConnectionRequest(targetUserId);
            const nextStatus =
                res?.data?.connection?.status === "accepted"
                    ? "accepted"
                    : "pending_sent";

            setStatusOverrides((prev) => ({
                ...prev,
                [targetUserId]: nextStatus,
            }));
        } catch (error) {
            console.error("Failed to send request:", error);
        } finally {
            setConnectingIds((prev) => ({ ...prev, [targetUserId]: false }));
        }
    };

    const handleOpenChat = async (targetUserId) => {
        if (openingChatIds[targetUserId]) return;

        setOpeningChatIds((prev) => ({ ...prev, [targetUserId]: true }));
        try {
            const res = await openDirectChat(targetUserId);
            const conversationId = res?.data?.conversationId;

            if (conversationId) {
                navigate(`/messages/${conversationId}`);
            } else {
                navigate("/messages");
            }
        } catch (error) {
            console.error("Failed to open direct chat:", error);
            navigate("/messages");
        } finally {
            setOpeningChatIds((prev) => ({ ...prev, [targetUserId]: false }));
        }
    };

    const handleResetChat = () => {
        try {
            sessionStorage.removeItem(storageKey);
        } catch {
            // Ignore storage errors
        }
        setStatusOverrides({});
        setMessages([
            {
                id: `welcome-${Date.now()}`,
                role: "assistant",
                content: `Fresh slate! Who are we looking for in your orbit today, ${firstName}?`,
                users: [],
                followUpChips: INITIAL_CHIPS,
            },
        ]);
    };

    return (
        <div className="mx-auto flex h-[calc(100vh-8.5rem)] max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {/* Light Theme Top Header */}
            <div className="flex items-center justify-between border-b border-slate-200 bg-gradient-to-r from-white via-indigo-50/50 to-white px-5 py-4">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-200/80 bg-indigo-50 text-indigo-600 shadow-2xs">
                        <Sparkles size={20} />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-base font-bold tracking-tight text-slate-900">
                                Orbit AI Concierge
                            </h1>
                            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-indigo-700 ring-1 ring-indigo-200/80">
                                Interactive Discovery
                            </span>
                        </div>
                        <p className="text-xs text-slate-500">
                            Ask in plain English, refine filters across turns, or compare matches
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={handleResetChat}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-2xs transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                >
                    <RotateCcw size={14} />
                    <span>New Chat</span>
                </button>
            </div>

            {/* Conversation Stream */}
            <div className="flex-1 space-y-6 overflow-y-auto bg-slate-50/70 p-4 sm:p-6">
                {messages.map((msg, idx) => {
                    const isUser = msg.role === "user";
                    const isLatestAssistant =
                        !isUser && idx === messages.length - 1;

                    return (
                        <div
                            key={msg.id}
                            className={`flex flex-col ${
                                isUser ? "items-end" : "items-start"
                            }`}
                        >
                            {/* Message Bubble */}
                            <div
                                className={`flex max-w-3xl items-start gap-3 ${
                                    isUser ? "flex-row-reverse" : ""
                                }`}
                            >
                                {!isUser && (
                                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
                                        <Bot size={16} />
                                    </div>
                                )}

                                <div
                                    className={`rounded-2xl px-4 py-3 text-sm leading-6 shadow-sm ${
                                        isUser
                                            ? "bg-indigo-600 text-white"
                                            : "border border-slate-200 bg-white text-slate-800"
                                    }`}
                                >
                                    <p className="whitespace-pre-line">{msg.content}</p>

                                    {msg.interpretedSummary && (
                                        <p className="mt-2 border-t border-slate-100 pt-2 text-xs text-indigo-600">
                                            <span className="font-semibold">Filter:</span>{" "}
                                            {msg.interpretedSummary}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* Interactive Generative UI Profile Cards */}
                            {!isUser && msg.users?.length > 0 && (
                                <div className="mt-3 grid w-full max-w-4xl gap-3.5 pl-0 sm:grid-cols-2 sm:pl-11">
                                    {msg.users.map((candidate) => {
                                        const initial =
                                            candidate.name?.charAt(0).toUpperCase() || "U";
                                        const effectiveStatus =
                                            statusOverrides[candidate._id] ||
                                            candidate.connectionStatus ||
                                            "none";
                                        const isBusy = Boolean(connectingIds[candidate._id]);
                                        const isOpeningChat = Boolean(
                                            openingChatIds[candidate._id]
                                        );

                                        return (
                                            <div
                                                key={candidate._id}
                                                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-indigo-200 hover:shadow-md"
                                            >
                                                <div>
                                                    <div className="flex items-start justify-between gap-2.5">
                                                        <div className="flex min-w-0 items-center gap-3">
                                                            <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full bg-indigo-100">
                                                                {candidate.profilePic?.url ? (
                                                                    <img
                                                                        src={candidate.profilePic.url}
                                                                        alt={candidate.name}
                                                                        className="h-full w-full object-cover"
                                                                    />
                                                                ) : (
                                                                    <div className="flex h-full w-full items-center justify-center text-sm font-bold text-indigo-700">
                                                                        {initial}
                                                                    </div>
                                                                )}
                                                            </div>

                                                            <div className="min-w-0">
                                                                <h3 className="truncate text-sm font-semibold text-slate-900">
                                                                    {candidate.name}
                                                                </h3>
                                                                <p className="truncate text-xs text-slate-500">
                                                                    {candidate.professional?.role
                                                                        ? `${candidate.professional.role}${
                                                                              candidate.professional.company
                                                                                  ? ` · ${candidate.professional.company}`
                                                                                  : ""
                                                                          }`
                                                                        : candidate.locationDetails?.area ||
                                                                          candidate.gender}
                                                                </p>
                                                            </div>
                                                        </div>

                                                        {candidate.matchTier && (
                                                            <span
                                                                className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                                                    candidate.matchTier ===
                                                                    "Strong Match"
                                                                        ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                                                                        : "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200"
                                                                }`}
                                                            >
                                                                {candidate.matchTier}
                                                            </span>
                                                        )}
                                                    </div>

                                                    {candidate.bio && (
                                                        <p className="mt-2.5 line-clamp-2 text-xs leading-5 text-slate-600">
                                                            {candidate.bio}
                                                        </p>
                                                    )}

                                                    {candidate.matchReasons?.length > 0 && (
                                                        <div className="mt-2.5 rounded-xl bg-indigo-50/70 px-3 py-2 text-[11px] text-indigo-900">
                                                            {candidate.matchReasons.map((r) => (
                                                                <div key={r}>• {r}</div>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Card Actions */}
                                                <div className="mt-3.5 flex items-center gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            navigate(`/users/${candidate._id}`)
                                                        }
                                                        className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                                                    >
                                                        View Profile
                                                    </button>

                                                    {effectiveStatus === "accepted" ? (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleOpenChat(candidate._id)
                                                            }
                                                            disabled={isOpeningChat}
                                                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-500/20 transition hover:from-indigo-500 hover:to-violet-500 disabled:opacity-60"
                                                        >
                                                            {isOpeningChat ? (
                                                                <Loader2
                                                                    size={13}
                                                                    className="animate-spin"
                                                                />
                                                            ) : (
                                                                <MessageSquare size={13} />
                                                            )}
                                                            <span>
                                                                {isOpeningChat
                                                                    ? "Opening..."
                                                                    : "Message"}
                                                            </span>
                                                        </button>
                                                    ) : effectiveStatus === "pending_sent" ? (
                                                        <span className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-500">
                                                            <Clock size={13} />
                                                            <span>Requested</span>
                                                        </span>
                                                    ) : effectiveStatus === "pending_received" ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => navigate("/requests")}
                                                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-xs font-semibold text-white transition hover:bg-amber-600"
                                                        >
                                                            <Check size={13} />
                                                            <span>Respond</span>
                                                        </button>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleConnect(candidate._id)
                                                            }
                                                            disabled={isBusy}
                                                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
                                                        >
                                                            {isBusy ? (
                                                                <Loader2
                                                                    size={13}
                                                                    className="animate-spin"
                                                                />
                                                            ) : (
                                                                <UserPlus size={13} />
                                                            )}
                                                            <span>
                                                                {isBusy ? "Sending..." : "Connect"}
                                                            </span>
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                            {/* Dynamic Follow-Up Prompt Chips */}
                            {isLatestAssistant &&
                                !isSending &&
                                msg.followUpChips?.length > 0 && (
                                    <div className="mt-3 flex flex-wrap gap-2 pl-0 sm:pl-11">
                                        {msg.followUpChips.map((chip) => (
                                            <button
                                                key={chip}
                                                type="button"
                                                onClick={() => handleSend(chip)}
                                                className="rounded-full border border-indigo-200 bg-white px-3.5 py-1.5 text-xs font-medium text-indigo-700 shadow-2xs transition hover:border-indigo-400 hover:bg-indigo-50"
                                            >
                                                ✨ {chip}
                                            </button>
                                        ))}
                                    </div>
                                )}
                        </div>
                    );
                })}

                {isSending && (
                    <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white">
                            <Bot size={16} />
                        </div>
                        <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs font-medium text-slate-600 shadow-sm">
                            <Loader2 size={14} className="animate-spin text-indigo-600" />
                            <span>Orbit AI is searching & ranking matches...</span>
                        </div>
                    </div>
                )}

                <div ref={bottomRef} />
            </div>

            {/* Bottom Prompt Input */}
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    handleSend();
                }}
                className="flex items-center gap-3 border-t border-slate-200 bg-white p-4"
            >
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder='Ask Orbit AI (e.g. "Find Python devs within 15 km" or "Compare the top 2")...'
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                />

                <button
                    type="submit"
                    disabled={isSending || !input.trim()}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
                >
                    <Send size={16} />
                    <span className="hidden sm:inline">Send</span>
                </button>
            </form>
        </div>
    );
};

export default OrbitAi;