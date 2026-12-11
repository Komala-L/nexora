import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    Briefcase,
    GraduationCap,
    Heart,
    Loader2,
    MapPin,
    RotateCcw,
    Sparkles,
    Users,
} from "lucide-react";
import { discoverUsers } from "../../services/user.service";
import { askNexoraDiscover } from "../../services/ai.service";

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
        description: "People interested in professional connections",
    },
    {
        type: "learning",
        label: "Learning",
        icon: GraduationCap,
        description: "People interested in learning and growth",
    },
    {
        type: "interests",
        label: "Interests",
        icon: Heart,
        description: "People who share your interests",
    },
];

const sampleAiPrompts = [
    "Backend developers within 25 km who know Node.js or PostgreSQL",
    "AI engineers interested in RAG pipelines or multimodal agents",
    "Students preparing for DSA and system design interviews",
];

const Discover = () => {
    const navigate = useNavigate();
    const [selectedType, setSelectedType] = useState("nearby");
    const [radius, setRadius] = useState(25);

    const [users, setUsers] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");

    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(false);
    const [isLoadingMore, setIsLoadingMore] = useState(false);

    // Ask Nexora Natural-Language AI Search state
    const [aiPrompt, setAiPrompt] = useState("");
    const [isAiSearching, setIsAiSearching] = useState(false);
    const [aiSummary, setAiSummary] = useState("");
    const [isAiMode, setIsAiMode] = useState(false);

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
                        previousUsers.map((user) => user._id.toString())
                    );

                    const uniqueNewUsers = fetchedUsers.filter(
                        (user) => !existingIds.has(user._id.toString())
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
        if (isAiMode) return;
        setUsers([]);
        setPage(1);
        setHasMore(false);

        fetchUsers(1, false);
    }, [selectedType, radius, isAiMode]);

    const handleAiSearch = async (customPrompt) => {
        const queryToRun = (customPrompt ?? aiPrompt).trim();
        if (!queryToRun || isAiSearching) return;

        if (customPrompt) {
            setAiPrompt(customPrompt);
        }

        setIsAiSearching(true);
        setIsLoading(true);
        setError("");
        setIsAiMode(true);
        setHasMore(false);

        try {
            const response = await askNexoraDiscover(queryToRun);
            setUsers(response.data.users || []);
            setAiSummary(
                response.data.interpretedFilters?.interpretedSummary ||
                    "Showing AI-ranked matches for your query."
            );
        } catch (err) {
            setError(err.message || "AI search failed. Please try again.");
        } finally {
            setIsAiSearching(false);
            setIsLoading(false);
        }
    };

    const handleResetAiSearch = () => {
        setAiPrompt("");
        setAiSummary("");
        setIsAiMode(false);
    };

    const handleViewMore = () => {
        if (!isLoading && !isLoadingMore && hasMore && !isAiMode) {
            fetchUsers(page + 1, true);
        }
    };

    return (
        <div className="mx-auto max-w-7xl space-y-8">
            {/* Header */}
            <section>
                <p className="text-sm font-medium text-indigo-600">
                    AI-Powered Discovery
                </p>

                <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
                    Find your people
                </h1>

                <p className="mt-2 max-w-2xl text-slate-500">
                    Ask Nexora in plain English or filter by intent to discover
                    people nearby who share your skills, interests, and learning goals.
                </p>
            </section>

            {/* Ask Nexora Natural-Language Search */}
            <section className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 p-5 text-white shadow-md sm:p-6">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-300">
                    <Sparkles size={15} />
                    <span>Ask Nexora — Natural-Language Orbit Search</span>
                </div>

                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        handleAiSearch();
                    }}
                    className="mt-3 flex flex-col gap-3 sm:flex-row"
                >
                    <input
                        type="text"
                        value={aiPrompt}
                        onChange={(e) => setAiPrompt(e.target.value)}
                        placeholder='Try: "Find backend developers near me who want to learn system design"'
                        className="flex-1 rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm text-white placeholder-slate-300 outline-none transition focus:border-cyan-400 focus:bg-white/15"
                    />

                    <div className="flex gap-2">
                        <button
                            type="submit"
                            disabled={isAiSearching || !aiPrompt.trim()}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {isAiSearching ? (
                                <Loader2 size={16} className="animate-spin" />
                            ) : (
                                <Sparkles size={16} />
                            )}
                            <span>{isAiSearching ? "Matching..." : "Ask AI"}</span>
                        </button>

                        {isAiMode && (
                            <button
                                type="button"
                                onClick={handleResetAiSearch}
                                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-medium text-slate-200 transition hover:bg-white/20"
                            >
                                <RotateCcw size={15} />
                                <span>Reset</span>
                            </button>
                        )}
                    </div>
                </form>

                {/* Sample Prompts */}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="text-xs text-slate-400">Try:</span>
                    {sampleAiPrompts.map((sample) => (
                        <button
                            key={sample}
                            type="button"
                            onClick={() => handleAiSearch(sample)}
                            className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-left text-xs text-indigo-200 transition hover:border-cyan-400/50 hover:bg-white/10 hover:text-white"
                        >
                            {sample}
                        </button>
                    ))}
                </div>

                {isAiMode && aiSummary && (
                    <div className="mt-4 rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-4 py-2.5 text-xs text-cyan-200">
                        <span className="font-semibold">AI Query Interpreted:</span>{" "}
                        {aiSummary}
                    </div>
                )}
            </section>

            {/* Discovery Categories */}
            {!isAiMode && (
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

                                    <p className="mt-3 font-semibold">
                                        {option.label}
                                    </p>

                                    <p
                                        className={`mt-1 text-xs leading-5 ${
                                            isSelected
                                                ? "text-indigo-100"
                                                : "text-slate-500"
                                        }`}
                                    >
                                        {option.description}
                                    </p>
                                </button>
                            );
                        })}
                    </div>
                </section>
            )}

            {/* Filters */}
            {!isAiMode && (
                <section className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="font-semibold text-slate-900">
                            {discoveryOptions.find(
                                (option) => option.type === selectedType
                            )?.label}{" "}
                            discovery
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                            Search within {radius} km of your discovery location.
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
                            onChange={(event) =>
                                setRadius(Number(event.target.value))
                            }
                            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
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
            )}

            {/* Results */}
            <section>
                <div className="mb-5">
                    <h2 className="text-xl font-bold text-slate-900">
                        {isAiMode ? "AI-Ranked Orbit Matches" : "Discover people"}
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                        {users.length}{" "}
                        {users.length === 1 ? "person" : "people"} found
                    </p>
                </div>

                {isLoading && (
                    <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
                        <Loader2
                            size={24}
                            className="mx-auto animate-spin text-indigo-600"
                        />
                        <p className="mt-3 text-sm text-slate-500">
                            {isAiMode
                                ? "Analyzing semantic fit across nearby profiles..."
                                : "Discovering people..."}
                        </p>
                    </div>
                )}

                {!isLoading && error && (
                    <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
                        <p className="text-sm font-medium text-red-600">
                            {error}
                        </p>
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
                            Try broadening your prompt, increasing your search radius,
                            or choosing another discovery category.
                        </p>
                    </div>
                )}

                {!isLoading && !error && users.length > 0 && (
                    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                        {users.map((discoveredUser) => {
                            const initial =
                                discoveredUser.name?.charAt(0).toUpperCase() ||
                                "U";

                            return (
                                <div
                                    key={discoveredUser._id}
                                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                                >
                                    <div>
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex min-w-0 items-center gap-3.5">
                                                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full bg-indigo-100">
                                                    {discoveredUser.profilePic?.url ? (
                                                        <img
                                                            src={discoveredUser.profilePic.url}
                                                            alt={`${discoveredUser.name}'s profile`}
                                                            className="h-full w-full object-cover"
                                                        />
                                                    ) : (
                                                        <div className="flex h-full w-full items-center justify-center text-lg font-semibold text-indigo-700">
                                                            {initial}
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="min-w-0">
                                                    <h3 className="truncate font-semibold text-slate-900">
                                                        {discoveredUser.name}
                                                    </h3>

                                                    <p className="mt-0.5 truncate text-xs text-slate-500">
                                                        {discoveredUser.professional?.role
                                                            ? `${discoveredUser.professional.role}${
                                                                  discoveredUser.professional.company
                                                                      ? ` · ${discoveredUser.professional.company}`
                                                                      : ""
                                                              }`
                                                            : discoveredUser.gender}
                                                    </p>
                                                </div>
                                            </div>

                                            {discoveredUser.matchTier && (
                                                <span
                                                    className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                                                        discoveredUser.matchTier === "Strong Match"
                                                            ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                                                            : "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200"
                                                    }`}
                                                >
                                                    {discoveredUser.matchTier}
                                                </span>
                                            )}
                                        </div>

                                        {discoveredUser.bio && (
                                            <p className="mt-3.5 line-clamp-2 text-sm leading-6 text-slate-500">
                                                {discoveredUser.bio}
                                            </p>
                                        )}

                                        {/* Verifiable AI Match Reasons */}
                                        {discoveredUser.matchReasons?.length > 0 && (
                                            <div className="mt-3.5 rounded-xl border border-indigo-100 bg-indigo-50/60 p-2.5">
                                                <p className="text-[11px] font-semibold uppercase tracking-wide text-indigo-700">
                                                    Why you match
                                                </p>
                                                <ul className="mt-1 space-y-0.5 text-xs text-slate-700">
                                                    {discoveredUser.matchReasons.map((reason) => (
                                                        <li key={reason}>• {reason}</li>
                                                    ))}
                                                </ul>
                                            </div>
                                        )}

                                        {discoveredUser.interests?.length > 0 && (
                                            <div className="mt-3.5 flex flex-wrap gap-1.5">
                                                {discoveredUser.interests
                                                    .slice(0, 4)
                                                    .map((interest) => (
                                                        <span
                                                            key={interest}
                                                            className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600"
                                                        >
                                                            {interest}
                                                        </span>
                                                    ))}
                                            </div>
                                        )}
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            navigate(`/users/${discoveredUser._id}`)
                                        }
                                        className="mt-5 w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
                                    >
                                        View Profile
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                )}

                {!isLoading && !error && hasMore && users.length > 0 && !isAiMode && (
                    <div className="flex justify-center py-6">
                        <button
                            type="button"
                            onClick={handleViewMore}
                            disabled={isLoadingMore}
                            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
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