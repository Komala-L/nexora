import { useEffect, useState } from "react";
import {
    Compass,
    Home,
    LogOut,
    MessageCircle,
    Settings,
    User,
    UserPlus,
    Users,
    Sparkles,
} from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { getReceivedConnectionRequestCount } from "../../services/connection.service.js";
import { socket } from "../../socket/socket";

const navigationItems = [
    {
        label: "Home",
        path: "/home",
        icon: Home,
    },
    {
        label: "Discover",
        path: "/discover",
        icon: Compass,
    },
    {
        label: "Orbit AI", 
        path: "/orbit-ai", 
        icon: Sparkles
    },
    {
        label: "Connections",
        path: "/connections",
        icon: Users,
    },
    {
        label: "Messages",
        path: "/messages",
        icon: MessageCircle,
    },
    {
        label: "Requests",
        path: "/requests",
        icon: UserPlus,
    },
    {
        label: "Profile",
        path: "/profile",
        icon: User,
    },
    {
        label: "Settings",
        path: "/settings",
        icon: Settings,
    },
];

const Sidebar = () => {
    const { user, isLoading: authLoading, logout } = useAuth();
    const navigate = useNavigate();
    const [isLoggingOut, setIsLoggingOut] = useState(false);

    const handleLogout = async () => {
        if (isLoggingOut) return;

        setIsLoggingOut(true);

        try {
            await logout();
            navigate("/login", { replace: true });
        } catch (error) {
            console.error("Failed to log out:", error);
        } finally {
            setIsLoggingOut(false);
        }
    };

    const [requestCount, setRequestCount] = useState(0);
    const userName = user?.name || "User";
    const userInitial = userName.charAt(0).toUpperCase();
    const profilePicUrl = user?.profilePic?.url;

    useEffect(() => {
        if (authLoading || !user) {
            return;
        }

        const fetchRequestCount = async () => {
            try {
                const data =
                    await getReceivedConnectionRequestCount();

                setRequestCount(
                    data.data?.count || 0
                );
            } catch (error) {
                console.error(
                    "Failed to fetch connection request count:",
                    error
                );
            }
        };

        fetchRequestCount();
    }, [authLoading, user]);

    useEffect(() => {
        if (authLoading || !user) {
            return;
        }

        const refreshRequestCount = async () => {
            try {
                const data =
                    await getReceivedConnectionRequestCount();

                setRequestCount(
                    data.data?.count || 0
                );
            } catch (error) {
                console.error(
                    "Failed to refresh connection request count:",
                    error
                );
            }
        };

        const handleRequestReceived = () => {
            refreshRequestCount();
        };

        const handleRequestRemoved = () => {
            refreshRequestCount();
        };

        socket.on(
            "connection-request-received",
            handleRequestReceived
        );

        socket.on(
            "connection-request-removed",
            handleRequestRemoved
        );

        return () => {
            socket.off(
                "connection-request-received",
                handleRequestReceived
            );

            socket.off(
                "connection-request-removed",
                handleRequestRemoved
            );
        };
    }, [authLoading, user]);

    return (
        <aside className="hidden w-60 shrink-0 border-r border-slate-200 bg-white lg:flex lg:flex-col"> 
            {/* Brand */}
            <div className="flex h-20 items-center px-6">
                <div className="flex items-center gap-2">
                    <img
                        src="/images/nexora-logo.png"
                        alt="Nexora logo"
                        className="h-10 w-10 shrink-0 object-contain"
                    />

                    <span className="text-lg font-bold tracking-[0.16em] text-slate-900">
                        NEXORA
                    </span>
                </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 px-4 py-5">
                <div className="space-y-2">
                    {navigationItems.map((item) => {
                        const Icon = item.icon;

                        return (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                className={({ isActive }) =>
                                    `flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition ${
                                        isActive
                                            ? "bg-indigo-600 text-white shadow-sm"
                                            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                                    }`
                                }
                            >
                                <Icon size={18} strokeWidth={2} />

                                <span className="flex-1">
                                    {item.label}
                                </span>

                                {item.label === "Requests" &&
                                    requestCount > 0 && (
                                        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-indigo-100 px-1.5 text-xs font-semibold text-indigo-700">
                                            {requestCount}
                                        </span>
                                    )}
                            </NavLink>
                        );
                    })}
                </div>
            </nav>
            
            {/* User Mini Profile and Logout */}
            <div className="border-t border-slate-200 p-4">
                <NavLink
                    to="/profile"
                    className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 transition hover:bg-slate-100"
                >
                    {profilePicUrl ? (
                        <img
                            src={profilePicUrl}
                            alt={`${userName}'s profile`}
                            className="h-10 w-10 shrink-0 rounded-full object-cover"
                        />
                    ) : (
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-semibold text-indigo-700">
                            {userInitial}
                        </div>
                    )}

                    <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                            {userName}
                        </p>

                        <p className="text-xs text-slate-500">
                            View profile
                        </p>
                    </div>
                </NavLink>

                <button
                    type="button"
                    onClick={handleLogout}
                    disabled={isLoggingOut}
                    className="mt-3 flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                    <LogOut size={18} strokeWidth={2} />

                    <span>
                        {isLoggingOut ? "Logging out..." : "Logout"}
                    </span>
                </button>
            </div>
        </aside>
    );
};

export default Sidebar;