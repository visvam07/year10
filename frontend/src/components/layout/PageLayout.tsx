import { Link, Outlet, useLocation } from "react-router-dom";
import { useAuthStore } from "../../stores/authStore";
import { XPBar } from "../gamification/XPBar";

const studentNav = [
  { path: "/", label: "Dashboard", icon: "home" },
  { path: "/learn", label: "Learn", icon: "book" },
  { path: "/leaderboard", label: "Leaderboard", icon: "trophy" },
  { path: "/profile", label: "Profile", icon: "user" },
];

const adminNav = [
  { path: "/", label: "Dashboard", icon: "home" },
  { path: "/admin/students", label: "Students", icon: "users" },
  { path: "/learn", label: "Curriculum", icon: "book" },
];

export function PageLayout() {
  const location = useLocation();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const navItems = user?.role === "admin" ? adminNav : studentNav;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top navbar */}
      <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <span className="text-2xl font-bold text-primary">MathsApp</span>
          </Link>

          <div className="flex items-center gap-4">
            {user?.role === "student" && <XPBar />}
            <span className="text-sm text-gray-600">{user?.display_name}</span>
            <button
              onClick={logout}
              className="text-sm text-gray-500 hover:text-gray-700 px-3 py-1 rounded-md hover:bg-gray-100"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar for desktop */}
        <nav className="hidden md:flex w-56 bg-white border-r border-gray-200 min-h-[calc(100vh-4rem)] flex-col p-4 gap-1">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                location.pathname === item.path
                  ? "bg-primary text-white"
                  : "text-gray-700 hover:bg-gray-100"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Main content */}
        <main className="flex-1 p-6 max-w-6xl mx-auto w-full">
          <Outlet />
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 flex justify-around py-2 z-50">
        {navItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`flex flex-col items-center gap-1 px-3 py-1 text-xs ${
              location.pathname === item.path
                ? "text-primary font-semibold"
                : "text-gray-500"
            }`}
          >
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
