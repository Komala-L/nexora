import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    ArrowRight,
    Briefcase,
    GraduationCap,
    Heart,
    Loader2,
    MapPin,
    Sparkles,
    Users,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { discoverUsers } from "../../services/user.service";
import {
    sendConnectionRequest,
    getMyConnections,
    getReceivedConnectionRequests,
    getSentConnectionRequests,
    acceptConnectionRequest,
    rejectConnectionRequest,
} from "../../services/connection.service";
import UserProfileCard from "../../components/UserProfileCard";

const discoveryOptions = [
    {
        type: "nearby",
        label: "Nearby",
        icon: MapPin,
        description: "People around your current location",
    },
    {
        type: "friends",
        label: "Friends",
        icon: Users,
        description: "People looking to make friends",
    },
    {
        type: "professional",
        label: "Professional",
        icon: Briefcase,
        description: "Career, tech, and builder peers",
    },
    {
        type: "learning",
        label: "Learning",
        icon: GraduationCap,
        description: "Study partners and shared goals",
    },
    {
        type: "interests",
        label: "Interests",
        icon: Heart,
        description: "Matched by your core interests",
    },
];

const Discover = () => {
    const { user } = useAuth();
    const navigate = useNavigate();

    const [selectedType, setSelectedType] = useState("nearby");
    const [radius, setRadius] = useState(25);

    const [users, setUsers] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");

    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(false);
    const [isLoadingMore, setIsLoadingMore] = useState(false);

    const [connectionStatuses, setConnectionStatuses] = useState({});
    const [connectingUserId, setConnectingUserId] = useState(null);

    const fetchConnectionStatuses = async () => {
        try {
            const [connectionsResponse, receivedResponse, sentResponse] =
                await Promise.all([
                    getMyConnections(),
                    getReceivedConnectionRequests(),
                    getSentConnectionRequests(),
                ]);

            const statuses = {};

            (connectionsResponse.data.connections || []).forEach((connection) => {
                if (connection.user?._id) {
                    statuses[connection.user._id] = {
                        status: "connected",
                        connectionId: connection.connectionId,
                    };
                }
            });

            (receivedResponse.data.requests || []).forEach((request) => {
                if (request.requester?._id) {
                    statuses[request.requester._id] = {
                        status: "received",
                        connectionId: request._id,
                    };
                }
            });

            (sentResponse.data.requests || []).forEach((request) => {
                if (request.recipient?._id) {
                    statuses[request.recipient._id] = {
                        status: "pending",
                        connectionId: request._id,
                    };
                }
            });

            setConnectionStatuses(statuses);
        } catch (err) {
            console.error("Failed to fetch connection statuses:", err);
        }
    };

    const fetchUsers = async (nextPage = 1, append = false) => {
        try {
            if (append) {
                setIsLoadingMore(true);
            } else {
                setIsLoading(true);
                setError("");
            }

            const response = await discoverUsers(
                selectedType,
                9,
                radius,
                nextPage
            );

            const fetchedUsers = response.data.users || [];

            if (append) {
                setUsers((previousUsers) => {
                    const existingIds = new Set(
                        previousUsers.map((person) => person._id.toString())
                    );

                    const uniqueNewUsers = fetchedUsers.filter(
                        (person) => !existingIds.has(person._id.toString())
                    );

                    return [...previousUsers, ...uniqueNewUsers];
                });
            } else {
                setUsers(fetchedUsers);
            }

            setPage(nextPage);
            setHasMore(Boolean(response.data.hasMore));
        } catch (err) {
            setError(err.message || "Failed to load users.");
        } finally {
            setIsLoading(false);
            setIsLoadingMore(false);
        }
    };

    useEffect(() => {
        fetchConnectionStatuses();
    }, [user?._id]);

    useEffect(() => {
        setUsers([]);
        setPage(1);
        setHasMore(false);
        fetchUsers(1, false);
    }, [selectedType, radius]);

    const handleConnect = async (userId) => {
        try {
            setConnectingUserId(userId);
            const response = await sendConnectionRequest(userId);
            const connection = response.data.connection;

            setConnectionStatuses((prev) => ({
                ...prev,
                [userId]: {
                    status:
                        response.message === "Connection request accepted automatically"
                            ? "connected"
                            : "pending",
                    connectionId: connection._id,
                },
            }));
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
        } catch (err) {
            setError(err.message || "Failed to reject connection.");
        } finally {
            setConnectingUserId(null);
        }
    };

    const handleViewMore = () => {
        if (!isLoading && !isLoadingMore && hasMore) {
            fetchUsers(page + 1, true);
        }
    };

    const activeOption = discoveryOptions.find(
        (option) => option.type === selectedType
    );

    return (
        <div className="mx-auto max-w-7xl space-y-7">
            {/* Header + Lightweight 1-Line Orbit AI Link */}
            <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div>
                    <p className="text-sm font-semibold text-indigo-600">
                        Structured Directory
                    </p>
                    <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
                        Discover people
                    </h1>
                    <p className="mt-1.5 max-w-2xl text-sm text-slate-500">
                        Filter nearby members by category and distance—ranked automatically by
                        shared interests and semantic compatibility.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => navigate("/orbit-ai")}
                    className="inline-flex items-center justify-between gap-3 self-start rounded-2xl border border-indigo-200 bg-indigo-50/70 px-4 py-2.5 text-left text-xs font-semibold text-indigo-700 transition hover:border-indigo-300 hover:bg-indigo-100 lg:self-auto"
                >
                    <span className="flex items-center gap-2">
                        <Sparkles size={15} className="shrink-0" />
                        <span>Prefer plain-English search or match comparisons?</span>
                    </span>
                    <span className="inline-flex items-center gap-1 whitespace-nowrap font-bold">
                        Open Orbit AI <ArrowRight size={14} />
                    </span>
                </button>
            </section>

            {/* Discovery Category Cards */}
            <section>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    {discoveryOptions.map((option) => {
                        const Icon = option.icon;
                        const isSelected = selectedType === option.type;

                        return (
                            <button
                                key={option.type}
                                type="button"
                                onClick={() => setSelectedType(option.type)}
                                className={`rounded-2xl border p-4 text-left transition ${
                                    isSelected
                                        ? "border-indigo-600 bg-indigo-600 text-white shadow-md"
                                        : "border-slate-200 bg-white text-slate-700 hover:border-indigo-200 hover:bg-indigo-50"
                                }`}
                            >
                                <div
                                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                                        isSelected
                                            ? "bg-white/15"
                                            : "bg-indigo-50 text-indigo-600"
                                    }`}
                                >
                                    <Icon size={20} />
                                </div>

                                <p className="mt-3 font-semibold">{option.label}</p>

                                <p
                                    className={`mt-1 text-xs leading-5 ${
                                        isSelected ? "text-indigo-100" : "text-slate-500"
                                    }`}
                                >
                                    {option.description}
                                </p>
                            </button>
                        );
                    })}
                </div>
            </section>

            {/* Active Filter Bar + Radius Selector */}
            <section className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <div>
                    <h2 className="text-base font-bold text-slate-900">
                        {activeOption?.label} discovery
                        <span className="ml-2 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                            {users.length} {users.length === 1 ? "person" : "people"}
                        </span>
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                        Searching within {radius} km of your discovery location
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <label
                        htmlFor="radius"
                        className="text-sm font-medium text-slate-600"
                    >
                        Radius
                    </label>

                    <select
                        id="radius"
                        value={radius}
                        onChange={(event) => setRadius(Number(event.target.value))}
                        className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    >
                        <option value={2}>2 km</option>
                        <option value={5}>5 km</option>
                        <option value={10}>10 km</option>
                        <option value={25}>25 km</option>
                        <option value={50}>50 km</option>
                        <option value={100}>100 km</option>
                        <option value={250}>250 km</option>
                        <option value={500}>500 km</option>
                        <option value={1000}>1000 km</option>
                    </select>
                </div>
            </section>

            {/* Results Grid */}
            <section>
                {isLoading && (
                    <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
                        <Loader2
                            size={24}
                            className="mx-auto animate-spin text-indigo-600"
                        />
                        <p className="mt-3 text-sm text-slate-500">
                            Discovering people near you...
                        </p>
                    </div>
                )}

                {!isLoading && error && (
                    <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
                        <p className="text-sm font-medium text-red-600">{error}</p>
                    </div>
                )}

                {!isLoading && !error && users.length === 0 && (
                    <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100">
                            <Users size={20} className="text-slate-500" />
                        </div>

                        <h3 className="mt-4 font-semibold text-slate-900">
                            No people found
                        </h3>

                        <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
                            Try increasing your search radius or switching to another discovery
                            category.
                        </p>
                    </div>
                )}

                {!isLoading && !error && users.length > 0 && (
                    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                        {users.map((discoveredUser) => {
                            const statusEntry = connectionStatuses[discoveredUser._id];

                            return (
                                <UserProfileCard
                                    key={discoveredUser._id}
                                    person={discoveredUser}
                                    currentUserInterests={user?.interests}
                                    connectionStatus={statusEntry?.status}
                                    connectionId={statusEntry?.connectionId}
                                    isBusy={connectingUserId === discoveredUser._id}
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

                {!isLoading && !error && hasMore && users.length > 0 && (
                    <div className="flex justify-center py-6">
                        <button
                            type="button"
                            onClick={handleViewMore}
                            disabled={isLoadingMore}
                            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
                        >
                            {isLoadingMore && (
                                <Loader2 size={16} className="animate-spin" />
                            )}
                            {isLoadingMore ? "Loading..." : "View More"}
                        </button>
                    </div>
                )}
            </section>
        </div>
    );
};

export default Discover;