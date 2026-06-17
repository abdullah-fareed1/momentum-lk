import React, { useState, useMemo } from "react";
import { 
  Plus, 
  Search, 
  Filter, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  Activity, 
  Trash2, 
  Edit3, 
  Calendar as CalendarIcon,
  Repeat,
  ChevronRight,
  TrendingUp,
  Inbox
} from "lucide-react";
import { Task, Category, DashboardStats } from "../types";

// Helper function to dynamically map category icons
export function renderCategoryIcon(iconName: string, className = "w-4 h-4") {
  switch (iconName) {
    case "Briefcase": return <Activity className={className} />;
    case "User": return <Inbox className={className} />;
    case "Activity": return <TrendingUp className={className} />;
    case "BookOpen": return <TrendingUp className={className} />; // simple mapping or fallback
    case "Heart": return <Activity className={className} />;
    case "Coins": return <TrendingUp className={className} />;
    default: return <Clock className={className} />;
  }
}

interface DashboardViewProps {
  tasks: Task[];
  categories: Category[];
  onCreateTask: () => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
  onToggleTask: (id: string) => void;
}

export default function DashboardView({
  tasks,
  categories,
  onCreateTask,
  onEditTask,
  onDeleteTask,
  onToggleTask
}: DashboardViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [completionFilter, setCompletionFilter] = useState("all"); // 'all', 'pending', 'completed'

  // Determine current local timeframe greeting
  const greeting = useMemo(() => {
    const hours = new Date().getHours();
    if (hours < 12) return "Good morning";
    if (hours < 18) return "Good afternoon";
    return "Good evening";
  }, []);

  // Compute stats metrics dynamically
  const stats = useMemo((): DashboardStats => {
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(t => t.completed).length;
    const pendingTasks = totalTasks - completedTasks;
    const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
    const recurringTasksCount = tasks.filter(t => t.recurring).length;
    
    const now = new Date();
    // Overdue includes tasks where due date is yesterday/prior and not completed
    const overdueTasksCount = tasks.filter(t => {
      if (t.completed) return false;
      const dDate = new Date(t.dueDate);
      // Strip hours to check pure complete days overdue
      return dDate.getTime() < now.setHours(0,0,0,0);
    }).length;

    return {
      totalTasks,
      completedTasks,
      pendingTasks,
      completionRate,
      recurringTasksCount,
      overdueTasksCount
    };
  }, [tasks]);

  // Handle local searching and filtering
  const filteredTasks = useMemo(() => {
    return tasks.filter(task => {
      // Search Title or Description
      const matchesSearch = 
        task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (task.description && task.description.toLowerCase().includes(searchQuery.toLowerCase()));

      // Category filter
      const matchesCategory = 
        selectedCategory === "all" || 
        task.categoryId === selectedCategory;

      // Completion filter
      const matchesCompletion = 
        completionFilter === "all" ||
        (completionFilter === "completed" && task.completed) ||
        (completionFilter === "pending" && !task.completed);

      return matchesSearch && matchesCategory && matchesCompletion;
    });
  }, [tasks, searchQuery, selectedCategory, completionFilter]);

  // Today's tasks grouping
  const statsGroup = useMemo(() => {
    const today = new Date().toISOString().split("T")[0];
    const todayTasksList = filteredTasks.filter(t => {
      const taskDay = new Date(t.dueDate).toISOString().split("T")[0];
      return taskDay === today;
    });

    // Group these by Category Name
    const groups: { [key: string]: Task[] } = {};
    todayTasksList.forEach(t => {
      const catName = t.category?.name || "General Priorities";
      if (!groups[catName]) {
        groups[catName] = [];
      }
      groups[catName].push(t);
    });

    return groups;
  }, [filteredTasks]);

  // Upcoming Tasks (Next 7 days, excluding today)
  const upcomingTasks = useMemo(() => {
    const todayStr = new Date().toISOString().split("T")[0];
    const next7Days = new Date();
    next7Days.setDate(next7Days.getDate() + 7);
    const endStr = next7Days.toISOString().split("T")[0];

    return filteredTasks.filter(t => {
      const taskDayStr = new Date(t.dueDate).toISOString().split("T")[0];
      return taskDayStr > todayStr && taskDayStr <= endStr && !t.completed;
    });
  }, [filteredTasks]);

  // Overdue Lists
  const overdueTasks = useMemo(() => {
    const now = new Date();
    return tasks.filter(t => {
      if (t.completed) return false;
      const dDate = new Date(t.dueDate);
      return dDate.getTime() < now.setHours(0,0,0,0);
    });
  }, [tasks]);

  return (
    <div className="flex-1 p-8 overflow-y-auto space-y-8 bg-slate-50/60 dark:bg-slate-950/70 transition-colors duration-200 h-screen">
      {/* Search and Quick Add Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-900 pb-5">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white font-heading tracking-tight leading-none">
            {greeting}
          </h2>
          <p className="text-sm text-slate-500 mt-1.5 font-medium">
            Make today productive by establishing precise schedules.
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          {/* Quick Input wrapper */}
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              id="search-task-query"
              type="text"
              placeholder="Search prioritization rules..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-4 py-2.5 w-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-all font-medium"
            />
          </div>

          <button
            id="make-task-btn-dashboard"
            onClick={onCreateTask}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl shadow-md shadow-indigo-100 dark:shadow-none hover:shadow-indigo-200 transition-all text-sm font-semibold font-heading flex items-center gap-1.5 cursor-pointer active:scale-95"
          >
            <Plus className="w-4.5 h-4.5" />
            Schedule Task
          </button>
        </div>
      </div>

      {/* Grid of Dashboard stats cards with bento layouts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total stats */}
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850 rounded-3xl flex items-center gap-4 shadow-sm hover:shadow-md transition-all">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <Inbox className="w-6 h-6" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Scheduled Actions</p>
            <h4 className="text-2xl font-black text-slate-800 dark:text-white mt-1 font-heading">{stats.totalTasks}</h4>
            <p className="text-[10px] text-slate-400 mt-0.5">{stats.pendingTasks} tasks pending action</p>
          </div>
        </div>

        {/* Completion stats */}
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850 rounded-3xl flex items-center gap-4 shadow-sm hover:shadow-md transition-all">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Completed Milestones</p>
            <h4 className="text-2xl font-black text-slate-800 dark:text-white mt-1 font-heading">{stats.completedTasks}</h4>
            <p className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-0.5 font-semibold">{stats.completionRate}% completion velocity</p>
          </div>
        </div>

        {/* Overdue Alert */}
        <div className={`p-5 bg-white dark:bg-slate-900 border rounded-3xl flex items-center gap-4 shadow-sm hover:shadow-md transition-all ${
          stats.overdueTasksCount > 0 
            ? "border-red-100 dark:border-red-950/30 bg-red-50/10 dark:bg-red-950/5" 
            : "border-slate-100 dark:border-slate-850"
        }`}>
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
            stats.overdueTasksCount > 0 
              ? "bg-red-100/70 dark:bg-red-950/50 text-red-600 dark:text-red-400" 
              : "bg-slate-100 dark:bg-slate-800 text-slate-450 dark:text-slate-500"
          }`}>
            <AlertTriangle className="w-6 h-6 animate-pulse" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Overdue Liabilities</p>
            <h4 className="text-2xl font-black text-slate-800 dark:text-white mt-1 font-heading">{stats.overdueTasksCount}</h4>
            <p className="text-[10px] text-slate-400 mt-0.5">
              {stats.overdueTasksCount > 0 
                ? "Immediate completion required" 
                : "All targets fully synchronized"
              }
            </p>
          </div>
        </div>

        {/* Custom Visual Rate Area Chart card */}
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850 rounded-3xl flex items-center gap-4 shadow-sm hover:shadow-md transition-all">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Repeat className="w-6 h-6 text-amber-500" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Recurring Routines</p>
            <h4 className="text-2xl font-black text-slate-800 dark:text-white mt-1 font-heading">{stats.recurringTasksCount}</h4>
            <p className="text-[10px] text-slate-400 mt-0.5">Active habit patterns active</p>
          </div>
        </div>
      </div>

      {/* Primary Panels Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left 2 columns: Task schedules, filters, entries */}
        <div className="lg:col-span-2 space-y-6">
          {/* Quick Filters banner */}
          <div className="bg-white dark:bg-slate-900 p-4 border border-slate-100 dark:border-slate-855 rounded-2xl flex flex-wrap items-center justify-between gap-4 shadow-sm">
            {/* Filter controls */}
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400" />
              <div className="flex items-center gap-1 ml-1 bg-slate-50 dark:bg-slate-950 p-1 rounded-xl border border-slate-100 dark:border-slate-850">
                <button
                  id="tab-filter-all"
                  onClick={() => setCompletionFilter("all")}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    completionFilter === "all"
                      ? "bg-white dark:bg-slate-800 shadow-sm text-slate-800 dark:text-white"
                      : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-350"
                  }`}
                >
                  All Tasks ({stats.totalTasks})
                </button>
                <button
                  id="tab-filter-pending"
                  onClick={() => setCompletionFilter("pending")}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    completionFilter === "pending"
                      ? "bg-white dark:bg-slate-800 shadow-sm text-slate-800 dark:text-white"
                      : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-350"
                  }`}
                >
                  Pending ({stats.pendingTasks})
                </button>
                <button
                  id="tab-filter-completed"
                  onClick={() => setCompletionFilter("completed")}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    completionFilter === "completed"
                      ? "bg-white dark:bg-slate-800 shadow-sm text-slate-800 dark:text-white"
                      : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-350"
                  }`}
                >
                  Completed ({stats.completedTasks})
                </button>
              </div>
            </div>

            {/* Category selection selector */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-slate-450 dark:text-slate-500">List:</span>
              <select
                id="filter-category-select-dashboard"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-150 dark:border-slate-800 rounded-xl text-xs text-slate-700 dark:text-slate-300 font-semibold focus:outline-none cursor-pointer"
              >
                <option value="all">All Categories</option>
                <option value="none">Uncategorized</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Today's Tasks Section */}
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-800 dark:text-white font-heading tracking-tight flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 block" />
              Today&apos;s Active Schedules
            </h3>

            {Object.keys(statsGroup).length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850 p-8 rounded-3xl text-center shadow-sm">
                <div className="w-12 h-12 rounded-full bg-slate-50 dark:bg-slate-800/40 text-slate-400 dark:text-slate-500 flex items-center justify-center mx-auto mb-3">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">No scheduled priority for today</h4>
                <p className="text-xs text-slate-400 mt-1 dark:text-slate-500">Create a task or change filters to arrange items.</p>
              </div>
            ) : (
              <div className="space-y-5">
                {(Object.entries(statsGroup) as [string, Task[]][]).map(([catName, taskList]) => {
                  const catColor = taskList[0].category?.color || "#94a3b8";
                  return (
                    <div key={catName} className="space-y-2">
                      <div className="flex items-center gap-2">
                        <span 
                          style={{ backgroundColor: catColor }}
                          className="w-2 h-2 rounded-full" 
                        />
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-widest font-mono">
                          {catName}
                        </span>
                        <div className="flex-1 h-px bg-slate-100 dark:bg-slate-850 ml-1" />
                      </div>

                      <div className="space-y-2.5">
                        {taskList.map(task => (
                          <div 
                            key={task.id} 
                            style={{ borderLeftColor: task.completed ? "transparent" : catColor }}
                            className={`px-5 py-4 bg-white dark:bg-slate-900 border border-l-3 border-transparent rounded-2xl flex items-center justify-between gap-4 shadow-sm hover:shadow-md transition-all ${
                              task.completed ? "opacity-60 bg-slate-50/50 dark:bg-slate-900/30" : ""
                            }`}
                          >
                            <div className="flex items-start gap-3.5 flex-1 min-w-0">
                              {/* Direct Checklist Toggle */}
                              <button
                                id={`task-toggle-${task.id}`}
                                onClick={() => onToggleTask(task.id)}
                                className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border mt-0.5 cursor-pointer transition-all ${
                                  task.completed 
                                    ? "bg-indigo-600 border-indigo-600 text-white" 
                                    : "border-slate-300 dark:border-slate-700 bg-white hover:border-indigo-400 dark:bg-slate-950"
                                }`}
                              >
                                {task.completed && <CheckCircle2 className="w-5.5 h-5.5" />}
                              </button>

                              <div className="flex-1 min-w-0">
                                <h4 className={`text-sm font-semibold tracking-tight text-slate-850 dark:text-slate-200 truncate font-heading ${
                                  task.completed ? "line-through text-slate-400 dark:text-slate-500" : ""
                                }`}>
                                  {task.title}
                                </h4>
                                {task.description && (
                                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 line-clamp-1 leading-snug">
                                    {task.description}
                                  </p>
                                )}
                                
                                {/* Info Row */}
                                <div className="flex flex-wrap items-center gap-2.5 mt-2">
                                  {task.reminderAt && (
                                    <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold bg-indigo-50/40 dark:bg-indigo-950/20 text-indigo-500 px-2 py-0.5 rounded-full font-mono">
                                      <Clock className="w-2.5 h-2.5" />
                                      {new Date(task.reminderAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                                    </span>
                                  )}
                                  
                                  {task.recurring && (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-amber-50 dark:bg-amber-950/20 text-yellow-600 dark:text-amber-400 px-2 py-0.5 rounded-full font-mono">
                                      <Repeat className="w-2.5 h-2.5" />
                                      {task.recurrenceRule || "daily"}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Actions Right */}
                            <div className="flex items-center gap-1.5">
                              <button
                                id={`task-edit-${task.id}`}
                                onClick={() => onEditTask(task)}
                                className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all cursor-pointer"
                                title="Edit scheduling parameters"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                id={`task-delete-${task.id}`}
                                onClick={() => onDeleteTask(task.id)}
                                className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all cursor-pointer"
                                title="Remove schedule"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Upcoming Section (Next 7 days) */}
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-800 dark:text-white font-heading tracking-tight flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500 block" />
              Upcoming (Next 7 Days)
            </h3>

            {upcomingTasks.length === 0 ? (
              <div className="bg-white dark:bg-slate-905 border border-dashed border-slate-200 dark:border-slate-800 p-6 rounded-2xl text-center">
                <p className="text-xs text-slate-400">No scheduled priorities coming up in the next week.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {upcomingTasks.map(task => {
                  const catColor = task.category?.color || "#94a3b8";
                  const dateStr = new Date(task.dueDate).toLocaleDateString([], { month: "short", day: "numeric" });
                  return (
                    <div 
                      key={task.id} 
                      className="p-4 bg-white dark:bg-slate-905 border border-slate-100 dark:border-slate-850 rounded-2xl flex items-start justify-between gap-3 shadow-sm hover:shadow-md transition-all"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 mb-1.5">
                          <span 
                            style={{ backgroundColor: catColor }}
                            className="w-1.5 h-1.5 rounded-full" 
                          />
                          <span className="text-[10px] font-semibold text-slate-450 dark:text-slate-500 truncate font-mono uppercase">
                            {task.category?.name || "General Priorities"}
                          </span>
                        </div>
                        <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">
                          {task.title}
                        </h4>
                        
                        <div className="flex items-center gap-1.5 mt-2.5 text-[10px] font-mono text-slate-400 dark:text-slate-500">
                          <CalendarIcon className="w-3 h-3 text-slate-400" />
                          <span>{dateStr}</span>
                          {task.recurring && (
                            <span className="flex items-center gap-0.5 text-amber-500 ml-1.5 font-bold">
                              <Repeat className="w-2.5 h-2.5" />
                              Cycle
                            </span>
                          )}
                        </div>
                      </div>
                      
                      <button
                        id={`task-toggle-upcoming-${task.id}`}
                        onClick={() => onToggleTask(task.id)}
                        className="w-7 h-7 rounded-lg flex items-center justify-center border border-slate-150 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-400 hover:text-indigo-600 transition-all cursor-pointer mt-0.5 shrink-0"
                        title="Mark Complete"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right 1 column: Overdue highlight card & custom completions statistics metric diagram */}
        <div className="space-y-6">
          {/* Overdue alert sidebar widget if entries exist */}
          {overdueTasks.length > 0 && (
            <div className="p-5 bg-red-50/50 dark:bg-red-950/15 border border-red-150/50 dark:border-red-900/40 rounded-3xl space-y-3.5 shadow-sm">
              <div className="flex items-center gap-2 text-red-700 dark:text-red-400">
                <AlertTriangle className="w-5 h-5 shrink-0 animate-bounce" />
                <h4 className="text-sm font-extrabold font-heading tracking-tight">Overdue Prioritizations</h4>
              </div>
              <p className="text-xs text-red-650/80 dark:text-red-400/80 leading-snug">
                These tasks missed their absolute due date and need immediate execution:
              </p>
              
              <div className="space-y-2 mt-2">
                {overdueTasks.slice(0, 3).map(ot => (
                  <div key={ot.id} className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-red-100 dark:border-red-950/40 flex items-center justify-between gap-2.5">
                    <div className="flex-1 min-w-0">
                      <h5 className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{ot.title}</h5>
                      <span className="text-[9px] font-semibold text-red-500 font-mono">
                        Due: {new Date(ot.dueDate).toLocaleDateString([], { month: "short", day: "numeric" })}
                      </span>
                    </div>
                    <button
                      id={`overdue-complete-${ot.id}`}
                      onClick={() => onToggleTask(ot.id)}
                      className="px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-[10px] font-black uppercase transition-all cursor-pointer shrink-0"
                    >
                      Review
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Area Chart / visual performance card using custom visual responsive SVG SVG lines */}
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850 rounded-3xl space-y-4 shadow-sm flex flex-col">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300 font-heading tracking-tight">Performance Stream</h4>
                <p className="text-[10px] text-slate-400 dark:text-slate-500">Milestone velocity analytics</p>
              </div>
              <TrendingUp className="w-4 h-4 text-emerald-500 shrink-0" />
            </div>

            {/* Premium custom canvas area graph using path nodes */}
            <div className="w-full h-40 bg-slate-50 dark:bg-slate-950 rounded-2xl flex items-end relative overflow-hidden p-1.5 my-1 border border-slate-100 dark:border-slate-850">
              {/* Dynamic stats overlay */}
              <div className="absolute top-3.5 left-4 z-10 flex flex-col">
                <span className="text-sm font-black font-mono text-indigo-600 dark:text-indigo-400">
                  {stats.completionRate}% Done
                </span>
                <span className="text-[9px] text-slate-400 uppercase font-mono tracking-wider font-bold">
                  Weekly Goal Met
                </span>
              </div>

              {/* Draw Custom Graph SVG */}
              <svg className="w-full h-full absolute inset-0 text-indigo-500 dark:text-indigo-600/40" viewBox="0 0 100 40" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366f1" stopOpacity="0.3"></stop>
                    <stop offset="100%" stopColor="#6366f1" stopOpacity="0.0"></stop>
                  </linearGradient>
                </defs>
                {/* Visual grid lines */}
                <line x1="0" y1="10" x2="100" y2="10" stroke="rgba(156,163,175,0.08)" strokeWidth="0.5" />
                <line x1="0" y1="20" x2="100" y2="20" stroke="rgba(156,163,175,0.08)" strokeWidth="0.5" />
                <line x1="0" y1="30" x2="100" y2="30" stroke="rgba(156,163,175,0.08)" strokeWidth="0.5" />

                {/* Draw gradient area */}
                <path 
                  d={`M0,40 L0,${35 - (stats.completionRate / 4)} L30,28 L60,${30 - (stats.completionRate/5)} L100,${32 - (stats.completionRate / 3.5)} L100,40 Z`} 
                  fill="url(#chartGrad)" 
                />
                
                {/* Draw line */}
                <path 
                  d={`M0,${35 - (stats.completionRate / 4)} L30,28 L60,${30 - (stats.completionRate/5)} L100,${32 - (stats.completionRate / 3.5)}`} 
                  fill="none" 
                  stroke="#6366f1" 
                  strokeWidth="1.5" 
                  strokeLinecap="round"
                />
              </svg>
              
              {/* Day markers along row bottom */}
              <div className="absolute bottom-2 inset-x-3.5 flex justify-between text-[8px] font-bold text-slate-400 font-mono dark:text-slate-600 z-10 select-none">
                <span>MON</span>
                <span>WED</span>
                <span>FRI</span>
                <span>SUN</span>
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-850 rounded-2xl flex items-center justify-between text-xs">
              <span className="text-slate-500 font-medium">Monthly streak:</span>
              <span className="font-bold text-indigo-600 dark:text-indigo-400 font-mono bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded-full text-[11px]">
                {Math.ceil(stats.completedTasks / 2) + 3} Complete
              </span>
            </div>
          </div>
          
          {/* Productivity Guidelines card */}
          <div className="p-5 border border-slate-150 dark:border-slate-850 rounded-3xl bg-slate-50/40 dark:bg-slate-900/50 space-y-3 shadow-xs">
            <h5 className="text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 font-mono">Routine Pro Tips</h5>
            <p className="text-[11px] text-slate-450 dark:text-slate-400 leading-relaxed font-sans">
              Configuring scheduled recurrence rules (like <strong>Custom interval Every 2 days</strong>) converts tasks to repeating habit cycles automatically on milestone completion!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
