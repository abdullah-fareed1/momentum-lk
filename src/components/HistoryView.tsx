import React, { useState, useMemo } from "react";
import { 
  CheckCircle2, 
  Trash2, 
  Search, 
  RotateCcw, 
  Calendar as CalendarIcon,
  Layers,
  Inbox,
  Clock,
  History
} from "lucide-react";
import { Task, Category, NotificationLog } from "../types";

interface HistoryViewProps {
  tasks: Task[];
  categories: Category[];
  notificationHistory: NotificationLog[];
  onReopenTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
}

export default function HistoryView({
  tasks,
  categories,
  notificationHistory,
  onReopenTask,
  onDeleteTask
}: HistoryViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");

  // Filter completed tasks
  const completedTasks = useMemo(() => {
    return tasks.filter(t => t.completed);
  }, [tasks]);

  // Handle filtrations on completed tasks
  const filteredCompletedTasks = useMemo(() => {
    return completedTasks.filter(task => {
      const matchesSearch = 
        task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (task.description && task.description.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesCategory = 
        selectedCategory === "all" || 
        task.categoryId === selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }, [completedTasks, searchQuery, selectedCategory]);

  return (
    <div className="flex-1 p-8 overflow-y-auto bg-slate-50/60 dark:bg-slate-950/70 transition-colors duration-200 h-screen flex flex-col md:flex-row gap-6">

      {/* Left Columns: Completed tasks list */}
      <div className="flex-1 space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white font-heading">
            Completed Hub Archive
          </h2>
          <p className="text-xs text-slate-450 dark:text-slate-500 font-medium mt-1">
            Review history logs, reopen completed targets, or flush previous records.
          </p>
        </div>

        {/* Searching and Category filters */}
        <div className="bg-white dark:bg-slate-900 p-4 border border-slate-100 dark:border-slate-850 rounded-2xl flex flex-col sm:flex-row gap-3 shadow-xs">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-450" />
            <input
              id="history-search-input"
              type="text"
              placeholder="Search finished priority records..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-4 py-2 w-full bg-slate-50/50 dark:bg-slate-950/80 border border-slate-205 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-450 dark:text-slate-500 font-medium">Group:</span>
            <select
              id="history-filter-cat"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3.5 py-2 bg-slate-50/50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-700 dark:text-slate-300 font-semibold focus:outline-none cursor-pointer"
            >
              <option value="all">All Categories</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Listing cards */}
        {filteredCompletedTasks.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-105 dark:border-slate-850 p-12 rounded-3xl text-center shadow-xs">
            <div className="w-12 h-12 rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-indigo-500 flex items-center justify-center mx-auto mb-3">
              <Inbox className="w-6 h-6" />
            </div>
            <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">No completed items found</h4>
            <p className="text-xs text-slate-400 mt-1 dark:text-slate-500">Check filters or complete pending priorities in the Dashboard.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredCompletedTasks.map(task => {
              const catColor = task.category?.color || "#64748b";
              const compDateStr = task.updatedAt 
                ? new Date(task.updatedAt).toLocaleDateString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })
                : "Just Now";

              return (
                <div 
                  key={task.id}
                  className="p-4 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850 rounded-2xl flex items-center justify-between gap-4 shadow-xs"
                >
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-emerald-50 dark:bg-emerald-950/45 text-emerald-600 dark:text-emerald-450 flex items-center justify-center shrink-0 mt-0.5">
                      <CheckCircle2 className="w-4.5 h-4.5" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200 line-through truncate font-heading">
                        {task.title}
                      </h4>
                      
                      <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[10px] font-mono text-slate-400 dark:text-slate-500">
                        <Clock className="w-3 h-3 text-slate-400" />
                        <span>Completed: {compDateStr}</span>

                        {task.category && (
                          <span className="flex items-center gap-1 font-bold uppercase ml-1.5" style={{ color: catColor }}>
                            <Layers className="w-2.5 h-2.5" /> {task.category.name}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5">
                    {/* Instant Reopen capability */}
                    <button
                      id={`task-reopen-${task.id}`}
                      onClick={() => onReopenTask(task.id)}
                      className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-850 text-slate-550 dark:text-slate-400 hover:text-indigo-600 hover:bg-indigo-50/20 text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1 shrink-0"
                      title="Reinstate schedule"
                    >
                      <RotateCcw className="w-3 h-3" /> Reopen
                    </button>

                    <button
                      id={`task-purge-${task.id}`}
                      onClick={() => onDeleteTask(task.id)}
                      className="p-1.5 rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/25 transition-all cursor-pointer shrink-0"
                      title="Delete log entry permanently"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Right panel: Recent Operations Timeline */}
      <div className="w-full md:w-96 border border-slate-205 dark:border-slate-850 bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-sm flex flex-col h-fit shrink-0">
        <div className="flex items-center gap-2 border-b border-slate-50 dark:border-slate-850 pb-4 mb-4">
          <History className="w-4 h-4 text-indigo-500 shrink-0" />
          <h4 className="text-sm font-bold text-slate-705 dark:text-slate-300 font-heading">
            Operational Log History
          </h4>
        </div>

        {notificationHistory.length === 0 ? (
          <div className="py-8 text-center border border-dashed border-slate-100 dark:border-slate-800 rounded-2xl">
            <p className="text-xs text-slate-400 leading-snug">No alarm triggers or alert entries registered yet.</p>
          </div>
        ) : (
          <div className="relative border-l border-slate-100 dark:border-slate-850 pl-4 py-2 space-y-6">
            {notificationHistory.slice(0, 8).map((log) => {
              const triggeredTime = new Date(log.sentAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
              return (
                <div key={log.id} className="relative group">
                  {/* Timeline bullet indicator */}
                  <div className="absolute -left-[21px] top-1.5 w-2.5 h-2.5 bg-indigo-500 rounded-full border border-white dark:border-slate-900" />
                  
                  <div className="flex-1 min-w-0">
                    <span className="text-[9px] font-bold text-slate-400 font-mono tracking-wider block">
                      ALARM INITIATED AT {triggeredTime}
                    </span>
                    <h5 className="text-xs font-bold text-slate-700 dark:text-slate-350 truncate mt-0.5">
                      {log.task ? log.task.title : "Deleted scheduled prioritize"}
                    </h5>
                    <p className="text-[10px] text-slate-400 leading-normal mt-0.5 dark:text-slate-500">
                      Instant browser alert push logged successfully. Duplicate guards active.
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="p-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-150 dark:border-slate-850 rounded-2xl mt-5">
          <span className="text-[9px] font-mono uppercase font-bold text-slate-400">Guarded Engine</span>
          <p className="text-[11px] text-slate-450 dark:text-slate-400 leading-snug mt-1">
            This workspace tracks all scheduled reminders securely and prevents duplicates using transactional locks.
          </p>
        </div>
      </div>

    </div>
  );
}
