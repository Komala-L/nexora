import { Moon, Sun } from "lucide-react";
import { useTheme } from "../context/ThemeContext";

const ThemeToggle = ({ variant = "icon", className = "" }) => {
    const { isDark, toggleTheme } = useTheme();

    if (variant === "full") {
        return (
            <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
                className={`flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/70 hover:text-indigo-700 ${className}`}
            >
                <span className="flex items-center gap-2.5">
                    {isDark ? (
                        <Sun size={17} className="text-amber-400" />
                    ) : (
                        <Moon size={17} className="text-indigo-600" />
                    )}
                    <span>{isDark ? "Light Mode" : "Dark Mode"}</span>
                </span>
                <span className="rounded-md bg-slate-200/70 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                    {isDark ? "Dark" : "Light"}
                </span>
            </button>
        );
    }

    return (
        <button
            type="button"
            onClick={toggleTheme}
            title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-2xs transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-600 ${className}`}
        >
            {isDark ? (
                <Sun size={18} className="text-amber-400" />
            ) : (
                <Moon size={18} className="text-indigo-600" />
            )}
        </button>
    );
};

export default ThemeToggle;