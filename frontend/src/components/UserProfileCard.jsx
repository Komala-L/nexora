import { useMemo } from "react";
import {
    Briefcase,
    Check,
    Clock,
    Compass,
    GraduationCap,
    Heart,
    Loader2,
    MapPin,
    MessageCircle,
    Sparkles,
    User,
    UserPlus,
    X,
} from "lucide-react";

const CARD_THEMES = [
    {
        banner: "from-indigo-600/90 via-violet-600/80 to-cyan-500/80",
        avatarBg: "bg-indigo-600 text-white",
        accentText: "text-indigo-600 dark:text-indigo-300",
        ringHover: "hover:border-indigo-300 dark:hover:border-indigo-500/50",
    },
    {
        banner: "from-cyan-600/90 via-sky-600/80 to-indigo-600/80",
        avatarBg: "bg-cyan-600 text-white",
        accentText: "text-cyan-700 dark:text-cyan-300",
        ringHover: "hover:border-cyan-300 dark:hover:border-cyan-500/50",
    },
    {
        banner: "from-violet-600/90 via-purple-600/80 to-fuchsia-500/80",
        avatarBg: "bg-violet-600 text-white",
        accentText: "text-violet-600 dark:text-violet-300",
        ringHover: "hover:border-violet-300 dark:hover:border-violet-500/50",
    },
    {
        banner: "from-emerald-600/90 via-teal-600/80 to-cyan-600/80",
        avatarBg: "bg-emerald-600 text-white",
        accentText: "text-emerald-700 dark:text-emerald-300",
        ringHover: "hover:border-emerald-300 dark:hover:border-emerald-500/50",
    },
    {
        banner: "from-blue-600/90 via-indigo-600/80 to-purple-600/80",
        avatarBg: "bg-blue-600 text-white",
        accentText: "text-blue-600 dark:text-blue-300",
        ringHover: "hover:border-blue-300 dark:hover:border-blue-500/50",
    },
];

const PURPOSE_META = {
    friends: { label: "Friends", icon: Heart },
    professional: { label: "Professional", icon: Briefcase },
    learning: { label: "Learning", icon: GraduationCap },
};

const getThemeForUser = (user) => {
    const seed = String(user?._id || user?.name || "nexora");
    let hash = 0;
    for (let i = 0; i < seed.length; i += 1) {
        hash = (hash * 31 + seed.charCodeAt(i)) % 997;
    }
    return CARD_THEMES[Math.abs(hash) % CARD_THEMES.length];
};

const formatDistanceLabel = (person) => {
    if (typeof person?.distanceKm === "number" && Number.isFinite(person.distanceKm)) {
        return person.distanceKm < 1
            ? "< 1 km away"
            : `${person.distanceKm.toFixed(1)} km away`;
    }
    if (typeof person?.distance === "number" && Number.isFinite(person.distance)) {
        const km = person.distance > 100 ? person.distance / 1000 : person.distance;
        return km < 1 ? "< 1 km away" : `${km.toFixed(1)} km away`;
    }
    if (person?.locationDetails?.city) {
        return person.locationDetails.area
            ? `${person.locationDetails.area}, ${person.locationDetails.city}`
            : person.locationDetails.city;
    }
    return null;
};

const UserProfileCard = ({
    person,
    currentUserInterests = [],
    connectionStatus,
    connectionId,
    isBusy = false,
    onViewProfile,
    onConnect,
    onAccept,
    onReject,
    onMessage,
}) => {
    const theme = useMemo(() => getThemeForUser(person), [person?._id, person?.name]);
    const initial = person?.name?.trim()?.charAt(0)?.toUpperCase() || "U";
    const distanceLabel = formatDistanceLabel(person);

    const { sortedInterests, sharedSet, sharedCount } = useMemo(() => {
        const normalizedMine = new Set(
            (currentUserInterests || [])
                .filter(Boolean)
                .map((item) => String(item).trim().toLowerCase())
        );

        const rawInterests = Array.isArray(person?.interests) ? person.interests : [];
        const matched = [];
        const others = [];
        const foundShared = new Set();

        rawInterests.forEach((interest) => {
            const key = String(interest).trim().toLowerCase();
            if (normalizedMine.has(key)) {
                matched.push(interest);
                foundShared.add(key);
            } else {
                others.push(interest);
            }
        });

        return {
            sortedInterests: [...matched, ...others],
            sharedSet: foundShared,
            sharedCount: matched.length,
        };
    }, [person?.interests, currentUserInterests]);

    const roleSubtitle = person?.professional?.role
        ? `${person.professional.role}${
              person.professional.company ? ` · ${person.professional.company}` : ""
          }`
        : person?.learning?.currentlyLearning?.[0]
        ? `Learning ${person.learning.currentlyLearning[0]}`
        : null;

    const purposes = Array.isArray(person?.discoveryPreferences?.purposes)
        ? person.discoveryPreferences.purposes
        : Array.isArray(person?.purposes)
        ? person.purposes
        : [];

    const visibleInterests = sortedInterests.slice(0, 4);
    const remainingInterests = Math.max(0, sortedInterests.length - visibleInterests.length);

    return (
        <article
            className={`group relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-xl dark:border-slate-800/80 dark:bg-[#0c1222] ${theme.ringHover}`}
        >
            {/* Creative Orbital Cover Strip */}
            <div
                className={`relative h-20 w-full overflow-hidden bg-gradient-to-r ${theme.banner}`}
            >
                {/* Decorative orbital arcs */}
                <svg
                    aria-hidden="true"
                    viewBox="0 0 260 90"
                    className="pointer-events-none absolute -right-6 -top-4 h-28 w-44 opacity-25"
                    fill="none"
                >
                    <circle cx="170" cy="45" r="34" stroke="white" strokeWidth="1.2" />
                    <circle
                        cx="170"
                        cy="45"
                        r="56"
                        stroke="white"
                        strokeWidth="1"
                        strokeDasharray="4 4"
                    />
                    <circle cx="136" cy="45" r="3.5" fill="white" />
                    <circle cx="212" cy="18" r="2.5" fill="white" />
                </svg>

                {/* Top-right floating badges (Match Tier or Proximity) */}
                <div className="absolute right-3 top-3 flex items-center gap-1.5">
                    {person?.matchTier ? (
                        <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md ${
                                person.matchTier === "Strong Match"
                                    ? "bg-emerald-950/65 text-emerald-200 ring-1 ring-emerald-300/40"
                                    : "bg-slate-950/55 text-indigo-100 ring-1 ring-white/25"
                            }`}
                        >
                            <Sparkles size={11} />
                            {person.matchTier}
                        </span>
                    ) : distanceLabel ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/50 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md ring-1 ring-white/20">
                            <MapPin size={11} />
                            {distanceLabel}
                        </span>
                    ) : null}
                </div>
            </div>

            {/* Card Body */}
            <div className="flex flex-1 flex-col px-5 pb-5">
                {/* Overlapping Avatar + Shared Interest Counter */}
                <div className="-mt-8 flex items-end justify-between gap-3">
                    <button
                        type="button"
                        onClick={() => onViewProfile?.(person)}
                        className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border-4 border-white shadow-md transition-transform duration-200 group-hover:scale-[1.03] dark:border-[#0c1222]"
                        aria-label={`View ${person?.name || "user"}'s profile`}
                    >
                        {person?.profilePic?.url ? (
                            <img
                                src={person.profilePic.url}
                                alt={person?.name || "User"}
                                className="h-full w-full object-cover"
                            />
                        ) : (
                            <div
                                className={`flex h-full w-full items-center justify-center text-xl font-bold ${theme.avatarBg}`}
                            >
                                {initial}
                            </div>
                        )}
                    </button>

                    <div className="mb-1 flex flex-wrap items-center justify-end gap-1.5">
                        {sharedCount > 0 && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-200">
                                <Sparkles size={11} />
                                {sharedCount} shared
                            </span>
                        )}
                        {person?.matchTier && distanceLabel && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                                <MapPin size={11} />
                                {distanceLabel}
                            </span>
                        )}
                    </div>
                </div>

                {/* Name, Role & Meta */}
                <div className="mt-3">
                    <div className="flex items-center gap-2">
                        <h3 className="truncate text-base font-bold text-slate-900">
                            {person?.name || "Nexora Member"}
                        </h3>
                        {person?.gender && (
                            <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium capitalize text-slate-500">
                                {person.gender}
                            </span>
                        )}
                    </div>

                    {roleSubtitle && (
                        <p className="mt-1 flex items-center gap-1.5 truncate text-xs font-medium text-slate-600">
                            <Briefcase size={12} className={`shrink-0 ${theme.accentText}`} />
                            <span className="truncate">{roleSubtitle}</span>
                        </p>
                    )}

                    {/* Purpose micro-chips */}
                    {purposes.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {purposes.slice(0, 3).map((purpose) => {
                                const meta = PURPOSE_META[purpose];
                                const Icon = meta?.icon || Compass;
                                return (
                                    <span
                                        key={purpose}
                                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium capitalize text-slate-600"
                                    >
                                        <Icon size={11} className={theme.accentText} />
                                        {meta?.label || purpose}
                                    </span>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Bio */}
                <p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-600">
                    {person?.bio ||
                        "Exploring new connections, ideas, and collaborations in Nexora."}
                </p>

                {/* Verifiable AI Match Reasons */}
                {person?.matchReasons?.length > 0 && (
                    <div className="mt-3.5 rounded-xl border border-indigo-100 bg-indigo-50/60 p-3">
                        <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-indigo-700">
                            <Sparkles size={12} />
                            Why you match
                        </p>
                        <ul className="mt-1 space-y-0.5 text-xs text-slate-700">
                            {person.matchReasons.slice(0, 2).map((reason) => (
                                <li key={reason} className="line-clamp-1">
                                    • {reason}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {/* Interests (Shared interests highlighted first) */}
                {visibleInterests.length > 0 && (
                    <div className="mt-3.5 flex flex-wrap gap-1.5">
                        {visibleInterests.map((interest) => {
                            const isShared = sharedSet.has(
                                String(interest).trim().toLowerCase()
                            );
                            return (
                                <span
                                    key={interest}
                                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${
                                        isShared
                                            ? "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200"
                                            : "bg-slate-100 text-slate-600"
                                    }`}
                                >
                                    {isShared && <Check size={11} />}
                                    {interest}
                                </span>
                            );
                        })}
                        {remainingInterests > 0 && (
                            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500">
                                +{remainingInterests}
                            </span>
                        )}
                    </div>
                )}

                {/* Action Footer */}
                <div className="mt-auto pt-5">
                    {connectionStatus === "received" ? (
                        <div className="space-y-2">
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => onAccept?.(person._id, connectionId)}
                                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {isBusy ? (
                                        <Loader2 size={14} className="animate-spin" />
                                    ) : (
                                        <Check size={14} />
                                    )}
                                    Accept
                                </button>
                                <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => onReject?.(person._id, connectionId)}
                                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    <X size={14} />
                                    Decline
                                </button>
                            </div>
                            <button
                                type="button"
                                onClick={() => onViewProfile?.(person)}
                                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                            >
                                <User size={13} />
                                View Profile
                            </button>
                        </div>
                    ) : (
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => onViewProfile?.(person)}
                                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                            >
                                <User size={14} />
                                Profile
                            </button>

                            {connectionStatus === "connected" ? (
                                <button
                                    type="button"
                                    onClick={() => onMessage?.(person)}
                                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-500"
                                >
                                    <MessageCircle size={14} />
                                    Message
                                </button>
                            ) : connectionStatus === "pending" ? (
                                <button
                                    type="button"
                                    disabled
                                    className="inline-flex flex-1 cursor-default items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-3.5 py-2.5 text-xs font-semibold text-slate-600"
                                >
                                    <Clock size={14} />
                                    Requested
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => onConnect?.(person._id)}
                                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {isBusy ? (
                                        <Loader2 size={14} className="animate-spin" />
                                    ) : (
                                        <UserPlus size={14} />
                                    )}
                                    {isBusy ? "Sending..." : "Connect"}
                                </button>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </article>
    );
};

export default UserProfileCard;