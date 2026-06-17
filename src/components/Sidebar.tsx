import React, { useState } from "react";
import { 
  Clock, 
  Calendar, 
  ListTodo, 
  Layers, 
  CheckCircle2, 
  LogOut, 
  Sun, 
  Moon, 
  Bell, 
  BellOff, 
  User as UserIcon,
  Check,
  BookOpen,
  X
} from "lucide-react";
import { User, ThemeMode } from "../types";

interface SidebarProps {
  user: User;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onLogout: () => void;
  theme: ThemeMode;
  toggleTheme: () => void;
  notificationPermission: string;
  requestNotificationPermission: () => void;
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({
  user,
  activeTab,
  setActiveTab,
  onLogout,
  theme,
  toggleTheme,
  notificationPermission,
  requestNotificationPermission,
  isOpen,
  onClose
}: SidebarProps) {
  const [testStatus, setTestStatus] = useState<{
    type: "idle" | "loading" | "success" | "error";
    message?: string;
  }>({ type: "idle" });

  const menuItems = [
    { id: "dashboard", label: "Dashboard", icon: Clock },
    { id: "calendar", label: "Calendar", icon: Calendar },
    { id: "notes", label: "Notes Journal", icon: BookOpen },
    { id: "categories", label: "Categories", icon: Layers },
    { id: "completed", label: "Completed Hub", icon: CheckCircle2 },
  ];

  return (
    <div className={`fixed inset-y-0 left-0 z-50 md:static w-80 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col h-screen overflow-y-auto shrink-0 transition-transform duration-300 ease-in-out ${
      isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
    }`}>
      {/* Brand logo */}
      <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-indigo-200 dark:shadow-none">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold font-heading text-slate-900 dark:text-white tracking-tight flex items-center gap-1.5">
              Momentum
            </h1>
            <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400 dark:text-slate-500 font-medium">
              Task & Habits Flow
            </p>
          </div>
        </div>

        {/* Mobile close button */}
        <button
          id="sidebar-mobile-close"
          onClick={onClose}
          className="md:hidden p-2 rounded-xl text-slate-400 hover:text-slate-650 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          title="Close Sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* User Session card */}
      <div className="p-4 mx-4 mt-5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800/80">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-100 dark:bg-indigo-900/40 rounded-xl flex items-center justify-center text-indigo-600 dark:text-indigo-400">
            <UserIcon className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate font-heading">
              {user.name}
            </h2>
            <p className="text-xs text-slate-400 dark:text-slate-500 truncate">
              {user.email}
            </p>
          </div>
        </div>
      </div>

      {/* Main Navigation */}
      <nav className="p-4 flex-1 space-y-1">
        <p className="px-3 text-[10px] font-semibold text-slate-400 dark:text-slate-500 tracking-wider uppercase mb-2">
          Workspace
        </p>
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              id={`nav-btn-${item.id}`}
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                onClose();
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-150 group cursor-pointer ${
                isActive
                  ? "bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              <Icon className={`w-4 h-4 transition-transform duration-150 group-hover:scale-105 ${
                isActive ? "text-indigo-600 dark:text-indigo-400" : "text-slate-400 dark:text-slate-500 group-hover:text-slate-600 dark:group-hover:text-slate-400"
              }`} />
              <span className="flex-1 text-left">{item.label}</span>
              {isActive && (
                <div className="w-1.5 h-1.5 bg-indigo-600 dark:bg-indigo-400 rounded-full" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Notifications trigger widget */}
      <div className="px-4 mb-4">
        {notificationPermission !== "granted" ? (
          <button
            id="notifications-optin-btn"
            onClick={requestNotificationPermission}
            className="w-full flex flex-col items-center gap-1.5 p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/30 text-left hover:bg-amber-100/60 dark:hover:bg-amber-950/30 transition-all text-amber-800 dark:text-amber-300 cursor-pointer"
          >
            <div className="flex items-center gap-2 w-full">
              <Bell className="w-4 h-4 animate-bounce text-amber-500 shrink-0" />
              <span className="text-xs font-semibold tracking-tight">Enable Reminders</span>
            </div>
            <p className="text-[11px] text-amber-700/80 dark:text-amber-400/80 leading-snug">
              Allow browser push alerts for scheduled task intervals.
            </p>
          </button>
        ) : (
          <div className="p-3 bg-indigo-50/50 dark:bg-slate-800/30 border border-indigo-50/30 dark:border-slate-850 rounded-2xl flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </div>
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400 font-medium">Push Synced</span>
              </div>
              <span className="text-[10px] bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 font-semibold px-2 py-0.5 rounded-full flex items-center gap-1">
                <Check className="w-2.5 h-2.5" /> Ready
              </span>
            </div>
            <button
              onClick={async () => {
                setTestStatus({ type: "loading" });
                try {
                  const res = await fetch("/api/notifications/test-push", { method: "POST" });
                  const data = await res.json().catch(() => ({}));
                  if (res.ok && data.success) {
                    setTestStatus({
                      type: "success",
                      message: "Push alert dispatched successfully!"
                    });
                  } else {
                    const errMsg = data.error || "Failed. Browser blocked Web Push inside iframe context.";
                    setTestStatus({
                      type: "error",
                      message: errMsg
                    });
                  }
                } catch (e: any) {
                  setTestStatus({
                    type: "error",
                    message: e.message || "Failed to trigger push notification test."
                  });
                }
              }}
              disabled={testStatus.type === "loading"}
              className="text-[10px] w-full text-center py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300 font-semibold rounded-lg cursor-pointer transition-all active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {testStatus.type === "loading" ? "Dispatching..." : "Test Alert Signal"}
            </button>
            {testStatus.type !== "idle" && (
              <div className={`p-2 rounded-xl text-[10px] leading-normal font-medium max-h-36 overflow-y-auto ${
                testStatus.type === "success"
                  ? "bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 border border-emerald-100/30"
                  : testStatus.type === "error"
                  ? "bg-rose-50 dark:bg-rose-955/20 text-rose-700 dark:text-rose-400 border border-rose-100/30"
                  : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
              }`}>
                {testStatus.message}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer / Controls */}
      <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50">
        {/* Theme select controller */}
        <button
          id="theme-toggler"
          onClick={toggleTheme}
          title={theme === "light" ? "Switch to Dark Mode" : "Switch to Light Mode"}
          className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-850 flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-750 cursor-pointer transition-all active:scale-95"
        >
          {theme === "light" ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4 text-amber-400" />}
        </button>

        {/* Logout */}
        <button
          id="logout-btn"
          onClick={onLogout}
          className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 hover:border-red-100 dark:hover:border-red-900/30 text-xs font-semibold font-heading tracking-tight transition-all active:scale-95 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5 shrink-0" />
          Log Out
        </button>
      </div>
    </div>
  );
}
