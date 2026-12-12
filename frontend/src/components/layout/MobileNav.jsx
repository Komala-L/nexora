import { Compass, Home, MessageCircle, User, UserPlus, Sparkles } from "lucide-react";
import { NavLink } from "react-router-dom";
import ThemeToggle from "../ThemeToggle";

const mobileNavItems = [
    { label: "Home", path: "/home", icon: Home },
    { label: "Discover", path: "/discover", icon: Compass },
    { label: "Messages", path: "/messages", icon: MessageCircle },
    { label: "Orbit AI", path: "/orbit-ai", icon: Sparkles },
    { label: "Profile", path: "/profile", icon: User },
];

const MobileNav = () => {
    return (
        <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur lg:hidden">
            <div className="grid grid-cols-5">
                {mobileNavItems.map(({ label, path, icon: Icon }) => (
                    <NavLink
                        key={path}
                        to={path}
                        className={({ isActive }) =>
                            `flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium transition ${
                                isActive
                                    ? "text-indigo-600"
                                    : "text-slate-500 hover:text-slate-900"
                            }`
                        }
                    >
                        <Icon className="h-5 w-5" />
                        <span>{label}</span>
                        <ThemeToggle/>
                    </NavLink>
                ))}
            </div>
        </nav>
    );
};

export default MobileNav;