import React, { useState, useEffect, useCallback } from "react";
import { 
  Clock, 
  Lock, 
  Mail, 
  User as UserIcon, 
  ArrowRight, 
  AlertCircle,
  Eye,
  EyeOff,
  Bell,
  CheckCircle2,
  Calendar,
  Sparkles,
  Layers,
  Activity,
  Briefcase,
  BookOpen,
  Heart,
  Coins,
  Menu
} from "lucide-react";
import { User, Category, Task, NotificationLog, ThemeMode, Note } from "./types";
import Sidebar from "./components/Sidebar";
import DashboardView from "./components/DashboardView";
import CalendarView from "./components/CalendarView";
import CategoriesView from "./components/CategoriesView";
import HistoryView from "./components/HistoryView";
import NotesView from "./components/NotesView";
import TaskModal from "./components/TaskModal";
import { subscribeToPushNotifications } from "./utils/push";

export default function App() {
  // Authentication & Profile states
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [authTab, setAuthTab] = useState<"login" | "signup">("login");
  const [showPassword, setShowPassword] = useState(false);

  // Form states
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Active Core Workspace Routing Tab
  const [activeTab, setActiveTab] = useState("dashboard");

  // Database categories, tasks, and notes storage
  const [categories, setCategories] = useState<Category[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [notificationHistory, setNotificationHistory] = useState<NotificationLog[]>([]);

  // Mobile sidebar open state
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Task Modal visibility and controls
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [prefilledDate, setPrefilledDate] = useState<string | null>(null);

  // Global Visual Themes state (light / dark)
  const [theme, setTheme] = useState<ThemeMode>("dark");

  // Native Browser Notification Permission level
  const [notificationPermission, setNotificationPermission] = useState<string>(
    typeof Notification !== "undefined" ? Notification.permission : "default"
  );

  /**
   * ------------------- THEME ENGINE ACCESSORS -------------------
   */
  useEffect(() => {
    // Read from localStorage otherwise default to Dark Mode
    const savedTheme = localStorage.getItem("momentum-theme") as ThemeMode | null;
    const initialTheme = savedTheme || "dark";
    setTheme(initialTheme);
    
    const root = window.document.documentElement;
    if (initialTheme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === "light" ? "dark" : "light";
    setTheme(nextTheme);
    localStorage.setItem("momentum-theme", nextTheme);
    
    const root = window.document.documentElement;
    if (nextTheme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  };

  /**
   * ------------------- DATA SYNC LAYERS (FETCH CHANNELS) -------------------
   */

  // Fetch current logged in user session on startup
  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.user) {
          setCurrentUser(data.user);
          // Auto load initial collections once authenticated
          loadWorkspaceCollections();
        }
      })
      .catch((err) => console.error("Session fetch failure:", err))
      .finally(() => setIsAuthLoading(false));
  }, []);

  const loadWorkspaceCollections = useCallback(() => {
    // Fetch categories
    fetch("/api/categories")
      .then(res => {
        if (res.status === 401) throw new Error("Unauth");
        return res.json();
      })
      .then(data => {
        if (Array.isArray(data)) setCategories(data);
      })
      .catch(err => console.log("Categories load error", err));

    // Fetch tasks
    fetch("/api/tasks")
      .then(res => {
        if (res.status === 401) throw new Error("Unauth");
        return res.json();
      })
      .then(data => {
        if (Array.isArray(data)) setTasks(data);
      })
      .catch(err => console.log("Tasks load error", err));

    // Fetch notes
    fetch("/api/notes")
      .then(res => {
        if (res.status === 401) throw new Error("Unauth");
        return res.json();
      })
      .then(data => {
        if (Array.isArray(data)) setNotes(data);
      })
      .catch(err => console.log("Notes load error", err));

    // Fetch history logs
    fetch("/api/notifications/history")
      .then(res => {
        if (res.status === 401) throw new Error("Unauth");
        return res.json();
      })
      .then(data => {
        if (Array.isArray(data)) setNotificationHistory(data);
      })
      .catch(err => console.log("Logs history fetch error", err));
  }, []);

  /**
   * ------------------- AUTHENTICATION LOGIC WRAPPERS -------------------
   */
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);
    setActionLoading(true);

    const endpoint = authTab === "signup" ? "/api/auth/signup" : "/api/auth/login";
    const payload = authTab === "signup" 
      ? { name: authName, email: authEmail, password: authPassword }
      : { email: authEmail, password: authPassword };

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      
      if (!res.ok) {
        setAuthError(data.error || "An authentication error occurred. Please try again.");
        return;
      }

      setAuthSuccess(data.message || "Authorized successfully.");
      
      // Delay slightly for visual comfort to transition active frame session
      setTimeout(() => {
        setCurrentUser(data.user);
        loadWorkspaceCollections();
        
        // Reset state
        setAuthName("");
        setAuthEmail("");
        setAuthPassword("");
        setAuthSuccess(null);
      }, 700);

    } catch (err) {
      console.error("Auth submit error:", err);
      setAuthError("Network error. Please verify the backend endpoint connects securely.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setCurrentUser(null);
      setCategories([]);
      setTasks([]);
      setNotificationHistory([]);
      setActiveTab("dashboard");
    } catch (err) {
      console.error("Could not complete signout cascade:", err);
    }
  };

  /**
   * ------------------- CATEGORIES ACTIONS CHANNEL -------------------
   */
  const handleCreateCategory = async (catData: { name: string; color: string; icon: string }) => {
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(catData)
      });

      if (res.ok) {
        loadWorkspaceCollections();
      }
    } catch (err) {
      console.error("Category creation failure:", err);
    }
  };

  const handleEditCategory = async (id: string, catData: { name: string; color: string; icon: string }) => {
    try {
      const res = await fetch(`/api/categories/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(catData)
      });

      if (res.ok) {
        loadWorkspaceCollections();
      }
    } catch (err) {
      console.error("Category modification failure:", err);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this category? All associated tasks will have their category removed safety.")) {
      return;
    }
    try {
      const res = await fetch(`/api/categories/${id}`, { method: "DELETE" });
      if (res.ok) {
        loadWorkspaceCollections();
      }
    } catch (err) {
      console.error("Category deletion failure:", err);
    }
  };

  /**
   * ------------------- TASKS CRUD ACTIONS CHANNEL -------------------
   */
  const handleSaveTask = async (taskData: {
    id?: string;
    title: string;
    description: string | null;
    categoryId: string | null;
    dueDate: string;
    reminderAt: string | null;
    recurring: boolean;
    recurrenceRule: string | null;
  }) => {
    const isEdit = !!taskData.id;
    const url = isEdit ? `/api/tasks/${taskData.id}` : "/api/tasks";
    const method = isEdit ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(taskData)
      });

      if (res.ok) {
        loadWorkspaceCollections();
        setIsTaskModalOpen(false);
        setEditingTask(null);
        setPrefilledDate(null);
      }
    } catch (err) {
      console.error("Task persistence error:", err);
    }
  };

  const handleToggleTaskCompletion = async (id: string) => {
    try {
      const res = await fetch(`/api/tasks/${id}/toggle`, { method: "PUT" });
      if (res.ok) {
        loadWorkspaceCollections();
      }
    } catch (err) {
      console.error("Toggle task completed state failure:", err);
    }
  };

  const handleReopenTask = async (id: string) => {
    try {
      const res = await fetch(`/api/tasks/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completed: false })
      });
      if (res.ok) {
        loadWorkspaceCollections();
      }
    } catch (err) {
      console.error("Reopen task failure:", err);
    }
  };

  const handleDeleteTask = async (id: string) => {
    try {
      const res = await fetch(`/api/tasks/${id}`, { method: "DELETE" });
      if (res.ok) {
        loadWorkspaceCollections();
      }
    } catch (err) {
      console.error("Task delete failure:", err);
    }
  };

  /**
   * ------------------- NOTES ACTIONS CHANNEL -------------------
   */
  const handleCreateNote = async (noteData: { title: string; content: string }) => {
    try {
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(noteData),
      });
      if (res.ok) {
        const note = await res.json();
        // Trigger background reload
        loadWorkspaceCollections();
        return note;
      }
    } catch (err) {
      console.error("Create note error:", err);
    }
    return null;
  };

  const handleUpdateNote = async (id: string, noteData: { title: string; content: string }) => {
    try {
      const res = await fetch(`/api/notes/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(noteData),
      });
      if (res.ok) {
        loadWorkspaceCollections();
      }
    } catch (err) {
      console.error("Update note error:", err);
    }
  };

  const handleDeleteNote = async (id: string) => {
    try {
      const res = await fetch(`/api/notes/${id}`, { method: "DELETE" });
      if (res.ok) {
        loadWorkspaceCollections();
      }
    } catch (err) {
      console.error("Delete note error:", err);
    }
  };

  const handleAddTaskOnSpecificDate = (dateStr: string) => {
    setEditingTask(null);
    setPrefilledDate(dateStr);
    setIsTaskModalOpen(true);
  };

  const handleTriggerEditTaskModal = (task: Task) => {
    setEditingTask(task);
    setPrefilledDate(null);
    setIsTaskModalOpen(true);
  };

  /**
   * ------------------- NOTIFICATIONS & ALARMS DISPATCH ENGINE -------------------
   */

  // Unified controller to request standard browser alert permission and subscribe user to Web Push
  const requestNotificationPermission = async () => {
    if (typeof window === "undefined") return;
    try {
      const res = await subscribeToPushNotifications();
      if (res.success) {
        setNotificationPermission("granted");
        console.log("[Push] Browser Web Push subscription established successfully.");
      } else {
        console.warn("[Push] Subscription failed:", res.error);
        // Fallback to standard requestPermission
        if ("Notification" in window) {
          const perm = await Notification.requestPermission();
          setNotificationPermission(perm);
        }
      }
    } catch (err) {
      console.error("[Push] Error during subscription registration:", err);
    }
  };

  // Auto-subscribe Web Push client on mounting if permission was previously granted
  useEffect(() => {
    if (currentUser && notificationPermission === "granted") {
      subscribeToPushNotifications().catch((err) => {
        console.warn("[Push] Background subscription re-sync deferred:", err);
      });
    }
  }, [currentUser, notificationPermission]);

  // Live checker effect running every 12 seconds to fetch ready alarms and notify user
  useEffect(() => {
    if (!currentUser) return; // Only process when user is active

    const checkPendingReminders = async () => {
      try {
        const res = await fetch("/api/notifications/pending");
        if (!res.ok) return;
        const pendingTasks: Task[] = await res.json();

        if (pendingTasks.length > 0) {
          pendingTasks.forEach((task) => {
            // 1. Dispatch native browser notification
            if (Notification.permission === "granted") {
              const textContent = task.description || "Establish active schedules.";
              const bodyMsg = task.category 
                ? `[${task.category.name}] — ${textContent}`
                : textContent;

              new Notification(`Momentum Alarm: ${task.title}`, {
                body: bodyMsg,
                icon: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='192' height='192' viewBox='0 0 24 24' fill='none' stroke='%236366f1' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><circle cx='12' cy='12' r='10'/><polyline points='12 6 12 12 16 14'/></svg>"
              });
            } else {
              console.log("Notification dismissed (Permission required). Alert:", task.title);
            }

            // 2. Report completed alarm logs to Express database immediately to guarantee transactional locks, preventing duplicates
            fetch("/api/notifications/log", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ taskId: task.id })
            }).then(() => {
              // Reload notification logs silently
              fetch("/api/notifications/history")
                .then(r => r.json())
                .then(history => {
                  if (Array.isArray(history)) setNotificationHistory(history);
                });
            });
          });
        }
      } catch (err) {
        console.warn("Polling checking cycle warning:", err);
      }
    };

    // run checklist on load
    checkPendingReminders();

    // trigger periodic monitor checks
    const intervalId = setInterval(checkPendingReminders, 12000);
    return () => clearInterval(intervalId);
  }, [currentUser]);

  /**
   * ------------------- VIEW ROUTING DISPATCHER -------------------
   */
  const renderActiveScreen = () => {
    switch (activeTab) {
      case "dashboard":
        return (
          <DashboardView
            tasks={tasks}
            categories={categories}
            onCreateTask={() => {
              setEditingTask(null);
              setPrefilledDate(null);
              setIsTaskModalOpen(true);
            }}
            onEditTask={handleTriggerEditTaskModal}
            onDeleteTask={handleDeleteTask}
            onToggleTask={handleToggleTaskCompletion}
          />
        );
      case "calendar":
        return (
          <CalendarView
            tasks={tasks}
            categories={categories}
            onAddTaskOnDate={handleAddTaskOnSpecificDate}
            onEditTask={handleTriggerEditTaskModal}
            onToggleTask={handleToggleTaskCompletion}
          />
        );
      case "categories":
        return (
          <CategoriesView
            categories={categories}
            onCreateCategory={handleCreateCategory}
            onEditCategory={handleEditCategory}
            onDeleteCategory={handleDeleteCategory}
          />
        );
      case "notes":
        return (
          <NotesView
            notes={notes}
            onCreateNote={handleCreateNote}
            onUpdateNote={handleUpdateNote}
            onDeleteNote={handleDeleteNote}
          />
        );
      case "completed":
        return (
          <HistoryView
            tasks={tasks}
            categories={categories}
            notificationHistory={notificationHistory}
            onReopenTask={handleReopenTask}
            onDeleteTask={handleDeleteTask}
          />
        );
      default:
        return (
          <div className="flex-1 p-8 text-center text-slate-500">
            Screen reference not found.
          </div>
        );
    }
  };

  /**
   * ------------------- MAIN VIEW GATEKEEPER -------------------
   */
  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center font-sans">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-indigo-900/30 animate-spin-slow">
            <Clock className="w-6 h-6" />
          </div>
          <p className="text-xs text-slate-500 font-mono tracking-wider uppercase font-semibold">
            Activating Scheduled Matrices...
          </p>
        </div>
      </div>
    );
  }

  // Not authenticated? Show Premium Landing & Access Panels
  if (!currentUser) {
    return (
      <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-slate-950 font-sans selection:bg-indigo-500 selection:text-white">
        
        {/* Left Side: Brand Visual Promotion Card */}
        <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-slate-900 via-slate-950 to-indigo-950 relative overflow-hidden border-r border-slate-900">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(99,102,241,0.12),transparent_50%)]" />
          
          <div className="flex items-center gap-3.5 z-10">
            <div className="w-10 h-10 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg">
              <Clock className="w-5.5 h-5.5 animate-spin-slow" />
            </div>
            <div>
              <span className="text-lg font-black text-white font-heading tracking-tight">Momentum</span>
              <p className="text-[9px] text-indigo-400 font-mono tracking-widest uppercase font-bold">Workspace Engine</p>
            </div>
          </div>

          <div className="z-10 max-w-md space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-900/40 border border-indigo-500/25 text-indigo-300 rounded-full text-xs font-mono font-bold">
              <Sparkles className="w-3.5 h-3.5" /> High-Performance Release
            </div>
            <h2 className="text-4xl font-extrabold text-white font-heading tracking-tight leading-[1.12]">
              Elevate scheduled workflows with pure momentum.
            </h2>
            <p className="text-slate-400 text-sm leading-relaxed font-medium">
              Synchronize checklists, track repeating habit parameters, configure dynamic multi-day calendar matrix arrays, and trigger instant notification alarms securely.
            </p>
          </div>

          <div className="z-10 border-t border-slate-900 pt-6 flex items-center justify-between text-xs font-mono text-slate-500">
            <span>PROJECT: MOMENTUM TASK ENGINE</span>
            <span>SECURE ENCRYPTION ACTIVE</span>
          </div>
        </div>

        {/* Right Side: Authentications Access Dashboard */}
        <div className="flex items-center justify-center p-6 sm:p-12 relative">
          <div className="w-full max-w-md space-y-8 bg-slate-900 p-8 rounded-3xl border border-slate-850 shadow-2xl relative z-10">
            <div className="text-center">
              <h3 className="text-2xl font-bold tracking-tight text-white font-heading">
                {authTab === "login" ? "Sign In" : "Sign Up"}
              </h3>
              <p className="text-xs text-slate-400 mt-2 font-medium">
                {authTab === "login" 
                  ? "Enter your credentials to access your workspace" 
                  : "Create a new account to start tracking your schedule"
                }
              </p>
            </div>

            {/* Error / Success banners */}
            {authError && (
              <div className="p-4 bg-red-950/30 border border-red-900/30 text-red-400 rounded-2xl flex items-start gap-2.5 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="leading-normal">{authError}</span>
              </div>
            )}
            
            {authSuccess && (
              <div className="p-4 bg-emerald-950/30 border border-emerald-900/30 text-emerald-400 rounded-2xl flex items-start gap-2.5 text-xs">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="leading-normal">{authSuccess}</span>
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {authTab === "signup" && (
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 font-mono">
                    Full Name
                  </label>
                  <div className="relative">
                    <UserIcon className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                    <input
                      id="signup-name-field"
                      type="text"
                      required
                      placeholder="e.g. Liam Sterling"
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-indigo-500 transition-colors placeholder:text-slate-600"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 font-mono">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                  <input
                    id="auth-email-field"
                    type="email"
                    required
                    placeholder="e.g. sterling@momentum-app.com"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-indigo-500 transition-colors placeholder:text-slate-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 font-mono">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-350 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
                  </button>
                  <input
                    id="auth-password-field"
                    type={showPassword ? "text" : "password"}
                    required
                    placeholder="Minimum 6 characters"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    className="w-full pl-10 pr-10 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-indigo-500 transition-colors placeholder:text-slate-600"
                  />
                </div>
              </div>

              <button
                id="auth-submit-btn"
                type="submit"
                disabled={actionLoading}
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white rounded-xl text-sm font-semibold tracking-tight transition-all shadow-md mt-6 flex items-center justify-center gap-1.5 cursor-pointer relative"
              >
                {actionLoading ? (
                  <span>Please wait...</span>
                ) : (
                  <>
                    <span>{authTab === "login" ? "Sign In" : "Sign Up"}</span>
                    <ArrowRight className="w-4.5 h-4.5" />
                  </>
                )}
              </button>
            </form>

            <div className="text-center pt-2 border-t border-slate-850">
              <button
                id="toggle-auth-tab"
                onClick={() => {
                  setAuthTab(authTab === "login" ? "signup" : "login");
                  setAuthError(null);
                  setAuthSuccess(null);
                }}
                className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold cursor-pointer underline underline-offset-4"
              >
                {authTab === "login" 
                  ? "Don't have an account? Sign Up" 
                  : "Already have an account? Sign In"
                }
              </button>
            </div>
          </div>
        </div>

      </div>
    );
  }

  // Authenticated State Layout Panel
  return (
    <div className="flex h-screen overflow-hidden bg-white dark:bg-slate-950 font-sans transition-colors duration-200">
      
      {/* Mobile Sidebar Backdrop Cover */}
      {isSidebarOpen && (
        <div 
          onClick={() => setIsSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-xs md:hidden"
        />
      )}

      {/* Mobile Sidebar Hamburger Trigger */}
      <button
        id="sidebar-mobile-hamburger"
        onClick={() => setIsSidebarOpen(true)}
        className="md:hidden fixed bottom-6 right-6 z-30 p-3 rounded-2xl bg-indigo-600 dark:bg-indigo-600 text-white shadow-xl hover:scale-105 active:scale-95 transition-all cursor-pointer flex items-center justify-center border border-indigo-500"
        title="Open Navigation Menu"
      >
        <Menu className="w-6 h-6" />
      </button>

      {/* Sidebar layouts navigation */}
      <Sidebar
        user={currentUser}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onLogout={handleLogout}
        theme={theme}
        toggleTheme={toggleTheme}
        notificationPermission={notificationPermission}
        requestNotificationPermission={requestNotificationPermission}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      {/* Main interactive viewport panels render */}
      <main className="flex-1 overflow-hidden relative">
        {renderActiveScreen()}
      </main>

      {/* Reusable scheduler and editor modals */}
      <TaskModal
        isOpen={isTaskModalOpen}
        onClose={() => {
          setIsTaskModalOpen(false);
          setEditingTask(null);
          setPrefilledDate(null);
        }}
        categories={categories}
        onSave={handleSaveTask}
        task={editingTask}
        initialDate={prefilledDate}
      />

    </div>
  );
}
