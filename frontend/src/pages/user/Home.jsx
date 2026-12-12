import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    ArrowRight,
    Check,
    Compass,
    Loader2,
    MapPin,
    Send,
    Sparkles,
    UserCheck,
    UserPlus,
    Users,
    X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import {
    discoverUsers,
    updateUserLocation,
} from "../../services/user.service";
import {
    sendConnectionRequest,
    getMyConnections,
    getReceivedConnectionRequests,
    getSentConnectionRequests,
    acceptConnectionRequest,
    rejectConnectionRequest,
} from "../../services/connection.service";
import UserProfileCard from "../../components/UserProfileCard";

const QUICK_ORBIT_PROMPTS = [
    "Find backend developers near me who know Node.js or MongoDB",
    "Students preparing for DSA and system design interviews",
    "AI builders exploring LLMs, RAG, or startups",
];

const Home = () => {
    const { user } = useAuth();
    const navigate = useNavigate();

    const [featuredUsers, setFeaturedUsers] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isUpdatingLocation, setIsUpdatingLocation] = useState(false);
    const [locationRequired, setLocationRequired] = useState(false);
    const [locationError, setLocationError] = useState("");
    const [error, setError] = useState("");

    const [connectionStatuses, setConnectionStatuses] = useState({});
    const [connectingUserId, setConnectingUserId] = useState(null);
    const [stats, setStats] = useState({
        connections: 0,
        received: 0,
        sent: 0,
    });
    const [pendingReceived, setPendingReceived] = useState([]);
    const [quickPrompt, setQuickPrompt] = useState("");

    const fetchFeaturedUsers = async () => {
        if (!user?.locationDetails) {
            setFeaturedUsers([]);
            setLocationRequired(true);
            setError("");
            setIsLoading(false);
            return;
        }

        try {
            setIsLoading(true);
            setError("");
            setLocationRequired(false);

            const response = await discoverUsers("nearby", 3, 25, 1);
            setFeaturedUsers(response.data.users || []);
        } catch (err) {
            console.error("Failed to load featured users:", err);
            if (
                err.message ===
                "Please update your location before discovering users."
            ) {
                setLocationRequired(true);
                setFeaturedUsers([]);
            } else {
                setError(err.message || "Failed to load people in your orbit.");
            }
        } finally {
            setIsLoading(false);
        }
    };

    const fetchOrbitSummary = async () => {
        try {
            const [connectionsResponse, receivedResponse, sentResponse] =
                await Promise.all([
                    getMyConnections(),
                    getReceivedConnectionRequests(),
                    getSentConnectionRequests(),
                ]);

            const statuses = {};
            const connections = connectionsResponse.data.connections || [];
            const receivedRequests = receivedResponse.data.requests || [];
            const sentRequests = sentResponse.data.requests || [];

            connections.forEach((connection) => {
                if (connection.user?._id) {
                    statuses[connection.user._id] = {
                        status: "connected",
                        connectionId: connection.connectionId,
                    };
                }
            });

            receivedRequests.forEach((request) => {
                if (request.requester?._id) {
                    statuses[request.requester._id] = {
                        status: "received",
                        connectionId: request._id,
                    };
                }
            });

            sentRequests.forEach((request) => {
                if (request.recipient?._id) {
                    statuses[request.recipient._id] = {
                        status: "pending",
                        connectionId: request._id,
                    };
                }
            });

            setConnectionStatuses(statuses);
            setPendingReceived(receivedRequests.slice(0, 3));
            setStats({
                connections: connections.length,
                received: receivedRequests.length,
                sent: sentRequests.length,
            });
        } catch (err) {
            console.error("Failed to fetch orbit summary:", err);
        }
    };

    useEffect(() => {
        fetchFeaturedUsers();
        fetchOrbitSummary();
    }, [user?._id]);

    const handleLaunchOrbitAi = (promptText) => {
        const cleaned = (promptText ?? quickPrompt).trim();
        if (!cleaned) {
            navigate("/orbit-ai");
            return;
        }
        navigate(`/orbit-ai?q=${encodeURIComponent(cleaned)}`, {
            state: { initialPrompt: cleaned },
        });
    };

    const handleConnect = async (userId) => {
        try {
            setConnectingUserId(userId);
            const response = await sendConnectionRequest(userId);
            const connection = response.data.connection;

            if (response.message === "Connection request accepted automatically") {
                setConnectionStatuses((prev) => ({
                    ...prev,
                    [userId]: { status: "connected", connectionId: connection._id },
                }));
                setStats((prev) => ({ ...prev, connections: prev.connections + 1 }));
            } else {
                setConnectionStatuses((prev) => ({
                    ...prev,
                    [userId]: { status: "pending", connectionId: connection._id },
                }));
                setStats((prev) => ({ ...prev, sent: prev.sent + 1 }));
            }
        } catch (err) {
            setError(err.message || "Failed to send connection request.");
        } finally {
            setConnectingUserId(null);
        }
    };

    const handleAccept = async (userId, connectionId) => {
        try {
            setConnectingUserId(userId);
            await acceptConnectionRequest(connectionId);

            setConnectionStatuses((prev) => ({
                ...prev,
                [userId]: { status: "connected", connectionId },
            }));
            setPendingReceived((prev) =>
                prev.filter((req) => req._id !== connectionId)
            );
            setStats((prev) => ({
                ...prev,
                connections: prev.connections + 1,
                received: Math.max(0, prev.received - 1),
            }));
        } catch (err) {
            setError(err.message || "Failed to accept connection.");
        } finally {
            setConnectingUserId(null);
        }
    };

    const handleReject = async (userId, connectionId) => {
        try {
            setConnectingUserId(userId);
            await rejectConnectionRequest(connectionId);

            setConnectionStatuses((prev) => {
                const updated = { ...prev };
                delete updated[userId];
                return updated;
            });
            setPendingReceived((prev) =>
                prev.filter((req) => req._id !== connectionId)
            );
            setStats((prev) => ({
                ...prev,
                received: Math.max(0, prev.received - 1),
            }));
        } catch (err) {
            setError(err.message || "Failed to reject connection.");
        } finally {
            setConnectingUserId(null);
        }
    };

    const handleEnableLocation = () => {
        if (!navigator.geolocation) {
            setLocationError("Location services are not supported by your browser.");
            return;
        }

        setIsUpdatingLocation(true);
        setLocationError("");

        navigator.geolocation.getCurrentPosition(
            async (position) => {
                try {
                    const { latitude, longitude } = position.coords;
                    await updateUserLocation(longitude, latitude);
                    await fetchFeaturedUsers();
                } catch (err) {
                    setLocationError(err.message || "Failed to update your location.");
                } finally {
                    setIsUpdatingLocation(false);
                }
            },
            (geoError) => {
                let message = "Unable to access your location.";
                if (geoError.code === 1) {
                    message =
                        "Location permission was denied. Please allow location access in your browser settings.";
                } else if (geoError.code === 2) {
                    message = "Your location could not be determined. Please try again.";
                } else if (geoError.code === 3) {
                    message = "Location request timed out. Please try again.";
                }
                setLocationError(message);
                setIsUpdatingLocation(false);
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 300000,
            }
        );
    };

    return (
        <div className="mx-auto max-w-7xl space-y-8">
            {/* Personal Greeting Header */}
            <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="text-sm font-semibold text-indigo-600">
                        Your Orbit Overview
                    </p>
                    <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
                        Welcome back, {user?.name?.split(" ")[0] || "Explorer"}
                    </h1>
                    <p className="mt-1.5 text-sm text-slate-500">
                        Check your requests, launch an AI search, or jump into curated people nearby.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <button
                        type="button"
                        onClick={() => navigate("/discover")}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-2xs transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                        <Compass size={16} />
                        Browse Discover
                    </button>
                    <button
                        type="button"
                        onClick={() => navigate("/orbit-ai")}
                        className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
                    >
                        <Sparkles size={16} />
                        Open Orbit AI
                    </button>
                </div>
            </section>

            {/* 3 Actionable Orbit KPI Cards */}
            <section className="grid gap-4 sm:grid-cols-3">
                <button
                    type="button"
                    onClick={() => navigate("/connections")}
                    className="group flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md"
                >
                    <div className="flex items-center gap-4">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                            <UserCheck size={20} />
                        </div>
                        <div>
                            <p className="text-xs font-medium text-slate-500">
                                Active Connections
                            </p>
                            <p className="mt-0.5 text-2xl font-bold text-slate-900">
                                {stats.connections}
                            </p>
                        </div>
                    </div>
                    <ArrowRight
                        size={16}
                        className="text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-indigo-600"
                    />
                </button>

                <button
                    type="button"
                    onClick={() => navigate("/requests")}
                    className="group flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-cyan-300 hover:shadow-md"
                >
                    <div className="flex items-center gap-4">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-50 text-cyan-600">
                            <UserPlus size={20} />
                        </div>
                        <div>
                            <p className="text-xs font-medium text-slate-500">
                                Pending Requests
                            </p>
                            <p className="mt-0.5 text-2xl font-bold text-slate-900">
                                {stats.received}
                            </p>
                        </div>
                    </div>
                    <ArrowRight
                        size={16}
                        className="text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-indigo-600"
                    />
                </button>

                <button
                    type="button"
                    onClick={() => navigate("/requests")}
                    className="group flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-md"
                >
                    <div className="flex items-center gap-4">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                            <Send size={19} />
                        </div>
                        <div>
                            <p className="text-xs font-medium text-slate-500">
                                Sent Invites
                            </p>
                            <p className="mt-0.5 text-2xl font-bold text-slate-900">
                                {stats.sent}
                            </p>
                        </div>
                    </div>
                    <ArrowRight
                        size={16}
                        className="text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-indigo-600"
                    />
                </button>
            </section>

            {/* Compact Orbit AI Quick-Launch Bar */}
            <section className="relative overflow-hidden rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-600 via-violet-600 to-cyan-600 p-5 text-white shadow-md sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-100">
                        <Sparkles size={15} />
                        <span>Orbit AI Concierge</span>
                    </div>
                    <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
                        Natural-Language Matchmaking
                    </span>
                </div>

                <h2 className="mt-2 text-lg font-bold sm:text-xl">
                    Who would you like to meet today?
                </h2>

                <form
                    onSubmit={(event) => {
                        event.preventDefault();
                        handleLaunchOrbitAi();
                    }}
                    className="mt-4 flex flex-col gap-2.5 sm:flex-row"
                >
                    <input
                        type="text"
                        value={quickPrompt}
                        onChange={(event) => setQuickPrompt(event.target.value)}
                        placeholder='Ask anything, e.g. "Find React or Node.js devs within 15 km"'
                        className="flex-1 rounded-xl border border-white/25 bg-slate-950/25 px-4 py-3 text-sm text-white placeholder:text-white/80! backdrop-blur-sm outline-none transition focus:border-white focus:bg-slate-950/35"
                    />
                    <button
                        type="submit"
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50"
                    >
                        <Sparkles size={15} />
                        Ask Orbit AI
                    </button>
                </form>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="text-xs text-indigo-100/90">Try:</span>
                    {QUICK_ORBIT_PROMPTS.map((prompt) => (
                        <button
                            key={prompt}
                            type="button"
                            onClick={() => handleLaunchOrbitAi(prompt)}
                            className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-left text-xs text-white transition hover:bg-white/20"
                        >
                            {prompt}
                        </button>
                    ))}
                </div>
            </section>

            {/* Incoming Connection Requests Preview (Only shown when requests are waiting) */}
            {pendingReceived.length > 0 && (
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between gap-3">
                        <div>
                            <h2 className="text-base font-bold text-slate-900">
                                Incoming Requests ({stats.received})
                            </h2>
                            <p className="text-xs text-slate-500">
                                People who want to join your orbit
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => navigate("/requests")}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-500"
                        >
                            View all <ArrowRight size={14} />
                        </button>
                    </div>

                    <div className="mt-4 divide-y divide-slate-100">
                        {pendingReceived.map((request) => {
                            const requester = request.requester;
                            if (!requester) return null;
                            const isBusy = connectingUserId === requester._id;

                            return (
                                <div
                                    key={request._id}
                                    className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                                >
                                    <button
                                        type="button"
                                        onClick={() => navigate(`/users/${requester._id}`)}
                                        className="flex min-w-0 items-center gap-3 text-left"
                                    >
                                        {requester.profilePic?.url ? (
                                            <img
                                                src={requester.profilePic.url}
                                                alt={requester.name}
                                                className="h-11 w-11 shrink-0 rounded-xl object-cover"
                                            />
                                        ) : (
                                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-100 font-bold text-indigo-700">
                                                {requester.name?.charAt(0)?.toUpperCase() || "U"}
                                            </div>
                                        )}
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-semibold text-slate-900">
                                                {requester.name}
                                            </p>
                                            <p className="truncate text-xs text-slate-500">
                                                {requester.professional?.role ||
                                                    requester.bio ||
                                                    "Wants to connect with you"}
                                            </p>
                                        </div>
                                    </button>

                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            disabled={isBusy}
                                            onClick={() =>
                                                handleAccept(requester._id, request._id)
                                            }
                                            className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
                                        >
                                            <Check size={14} />
                                            Accept
                                        </button>
                                        <button
                                            type="button"
                                            disabled={isBusy}
                                            onClick={() =>
                                                handleReject(requester._id, request._id)
                                            }
                                            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                                        >
                                            <X size={14} />
                                            Decline
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </section>
            )}

            {/* Location Required Prompt */}
            {!isLoading && locationRequired && (
                <section className="rounded-2xl border border-indigo-200 bg-white p-6 shadow-sm sm:p-8">
                    <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                            <MapPin size={25} />
                        </div>

                        <div className="flex-1">
                            <h3 className="font-semibold text-slate-900">
                                Enable location to unlock your nearby orbit
                            </h3>
                            <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
                                Nexora uses approximate distance to surface relevant peers around
                                you. Your exact coordinates are never shown to other users.
                            </p>

                            {locationError && (
                                <p className="mt-3 text-sm font-medium text-red-600">
                                    {locationError}
                                </p>
                            )}

                            <button
                                type="button"
                                onClick={handleEnableLocation}
                                disabled={isUpdatingLocation}
                                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
                            >
                                {isUpdatingLocation ? (
                                    <>
                                        <Loader2 size={16} className="animate-spin" />
                                        Updating location...
                                    </>
                                ) : (
                                    <>
                                        <MapPin size={16} />
                                        Enable Location
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </section>
            )}

            {/* Top 3 Curated Orbit Picks (Links to full Discover directory) */}
            {!locationRequired && (
                <section>
                    <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                                Highlighted Nearby
                            </p>
                            <h2 className="mt-1 text-xl font-bold text-slate-900">
                                Top picks in your orbit
                            </h2>
                        </div>

                        <button
                            type="button"
                            onClick={() => navigate("/discover")}
                            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 transition hover:text-indigo-500"
                        >
                            Explore all in Discover
                            <ArrowRight size={15} />
                        </button>
                    </div>

                    {isLoading ? (
                        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
                            <Loader2
                                size={22}
                                className="mx-auto animate-spin text-indigo-600"
                            />
                            <p className="mt-3 text-sm text-slate-500">
                                Loading people in your orbit...
                            </p>
                        </div>
                    ) : error ? (
                        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
                            <p className="text-sm text-red-600">{error}</p>
                        </div>
                    ) : featuredUsers.length === 0 ? (
                        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100">
                                <Users size={20} className="text-slate-500" />
                            </div>
                            <h3 className="mt-3 font-semibold text-slate-900">
                                No nearby highlights yet
                            </h3>
                            <p className="mt-1 text-sm text-slate-500">
                                Expand your search radius or explore categories inside Discover.
                            </p>
                            <button
                                type="button"
                                onClick={() => navigate("/discover")}
                                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
                            >
                                Go to Discover <ArrowRight size={15} />
                            </button>
                        </div>
                    ) : (
                        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                            {featuredUsers.map((person) => {
                                const statusEntry = connectionStatuses[person._id];
                                return (
                                    <UserProfileCard
                                        key={person._id}
                                        person={person}
                                        currentUserInterests={user?.interests}
                                        connectionStatus={statusEntry?.status}
                                        connectionId={statusEntry?.connectionId}
                                        isBusy={connectingUserId === person._id}
                                        onViewProfile={(p) => navigate(`/users/${p._id}`)}
                                        onConnect={handleConnect}
                                        onAccept={handleAccept}
                                        onReject={handleReject}
                                        onMessage={(p) =>
                                            navigate("/messages", {
                                                state: { userId: p._id, user: p },
                                            })
                                        }
                                    />
                                );
                            })}
                        </div>
                    )}
                </section>
            )}
        </div>
    );
};

export default Home;