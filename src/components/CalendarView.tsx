import React, { useState, useMemo } from "react";
import { 
  ChevronLeft, 
  ChevronRight, 
  Plus, 
  Calendar as CalIcon, 
  ListTodo, 
  Clock, 
  CheckCircle,
  TrendingUp,
  SlidersHorizontal
} from "lucide-react";
import { Task, Category } from "../types";

interface CalendarViewProps {
  tasks: Task[];
  categories: Category[];
  onAddTaskOnDate: (dateStr: string) => void;
  onEditTask: (task: Task) => void;
  onToggleTask: (id: string) => void;
}

export default function CalendarView({
  tasks,
  categories,
  onAddTaskOnDate,
  onEditTask,
  onToggleTask
}: CalendarViewProps) {
  const [viewMode, setViewMode] = useState<"month" | "week">("month");
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDayStr, setSelectedDayStr] = useState<string | null>(
    new Date().toISOString().split("T")[0]
  );

  // Set next-previous actions based on active viewMode
  const handlePrevious = () => {
    const next = new Date(currentDate);
    if (viewMode === "month") {
      next.setMonth(next.getMonth() - 1);
    } else {
      next.setDate(next.getDate() - 7);
    }
    setCurrentDate(next);
  };

  const handleNext = () => {
    const next = new Date(currentDate);
    if (viewMode === "month") {
      next.setMonth(next.getMonth() + 1);
    } else {
      next.setDate(next.getDate() + 7);
    }
    setCurrentDate(next);
  };

  // Month date computations
  const monthData = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);

    const startWeekday = firstDayOfMonth.getDay(); // 0: Sun, 1: Mon, etc.
    const totalDays = lastDayOfMonth.getDate();

    const resultCells: (Date | null)[] = [];

    // Prepend padding empty cells
    for (let i = 0; i < startWeekday; i++) {
      resultCells.push(null);
    }

    // Append standard day dates
    for (let d = 1; d <= totalDays; d++) {
      resultCells.push(new Date(year, month, d));
    }

    return resultCells;
  }, [currentDate]);

  // Week date computations (centered on currentDate)
  const weekData = useMemo(() => {
    const startOfWeek = new Date(currentDate);
    const day = currentDate.getDay();
    // Shift date to Sunday
    startOfWeek.setDate(currentDate.getDate() - day);

    const weekDates: Date[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      weekDates.push(d);
    }
    return weekDates;
  }, [currentDate]);

  // Dynamic header month/year title
  const calendarTitle = useMemo(() => {
    return currentDate.toLocaleString([], { month: "long", year: "numeric" });
  }, [currentDate]);

  // Index tasks by date string (YYYY-MM-DD)
  const tasksByDate = useMemo(() => {
    const map: { [key: string]: Task[] } = {};
    tasks.forEach(t => {
      const dateKey = new Date(t.dueDate).toISOString().split("T")[0];
      if (!map[dateKey]) {
        map[dateKey] = [];
      }
      map[dateKey].push(t);
    });
    return map;
  }, [tasks]);

  // Currently selected date tasks list
  const selectedDayTasks = useMemo(() => {
    if (!selectedDayStr) return [];
    return tasksByDate[selectedDayStr] || [];
  }, [selectedDayStr, tasksByDate]);

  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return (
    <div className="flex-1 overflow-hidden h-screen bg-slate-50/60 dark:bg-slate-950/70 transition-colors duration-200 flex flex-col md:flex-row">
      
      {/* Left panel: Multi-mode schedules grid */}
      <div className="flex-1 p-8 overflow-y-auto flex flex-col gap-6">
        {/* Calendar Nav elements */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-850 pb-5">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white font-heading">
              Schedules Matrix
            </h2>
            <p className="text-xs text-slate-450 dark:text-slate-500 font-medium mt-1">
              Organize timelines through fluid monthly or weekly views.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* View Mode selective controls */}
            <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-900 p-1 rounded-xl">
              <button
                id="cal-view-month"
                onClick={() => setViewMode("month")}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  viewMode === "month"
                    ? "bg-white dark:bg-slate-800 shadow-xs text-indigo-600 dark:text-white"
                    : "text-slate-500 hover:text-slate-850 dark:hover:text-slate-300"
                }`}
              >
                Monthly Plan
              </button>
              <button
                id="cal-view-week"
                onClick={() => setViewMode("week")}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  viewMode === "week"
                    ? "bg-white dark:bg-slate-800 shadow-xs text-indigo-600 dark:text-white"
                    : "text-slate-500 hover:text-slate-850 dark:hover:text-slate-300"
                }`}
              >
                Weekly Routine
              </button>
            </div>

            {/* Stepper buttons */}
            <div className="flex items-center gap-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 p-1 rounded-xl shadow-xs">
              <button
                id="cal-step-prev"
                onClick={handlePrevious}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              
              <span className="text-xs font-bold px-2 text-slate-700 dark:text-slate-300 font-heading min-w-[110px] text-center">
                {calendarTitle}
              </span>

              <button
                id="cal-step-next"
                onClick={handleNext}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Calendar core display matrix */}
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850 rounded-3xl p-5 shadow-sm flex-1 flex flex-col min-h-[480px]">
          {/* Weekday guides */}
          <div className="grid grid-cols-7 border-b border-slate-50 dark:border-slate-850 pb-3 text-center">
            {weekdays.map(day => (
              <span key={day} className="text-xs font-bold text-slate-400 font-mono tracking-wider uppercase">
                {day}
              </span>
            ))}
          </div>

          {/* Day Cell grids */}
          {viewMode === "month" ? (
            <div className="grid grid-cols-7 flex-1 gap-1.5 mt-3 select-none">
              {monthData.map((dayRef, idx) => {
                if (dayRef === null) {
                  return (
                    <div 
                      key={`empty-${idx}`} 
                      className="bg-slate-50/30 dark:bg-slate-950/20 rounded-2xl border border-transparent" 
                    />
                  );
                }

                const dateStr = dayRef.toISOString().split("T")[0];
                const isToday = dateStr === new Date().toISOString().split("T")[0];
                const isSelected = selectedDayStr === dateStr;
                const cellTasks = tasksByDate[dateStr] || [];

                return (
                  <button
                    key={`day-${dateStr}`}
                    onClick={() => setSelectedDayStr(dateStr)}
                    className={`p-3 min-h-[70px] rounded-2xl border text-left flex flex-col justify-between transition-all relative group cursor-pointer ${
                      isSelected
                        ? "border-indigo-500 bg-indigo-50/10 dark:bg-indigo-950/20"
                        : isToday
                          ? "border-amber-400 bg-amber-50/10 dark:bg-amber-950/5 text-slate-800 dark:text-white"
                          : "border-slate-100 dark:border-slate-850 hover:border-slate-350 bg-white dark:bg-slate-900"
                    }`}
                  >
                    <span className={`text-xs font-bold ${
                      isSelected 
                        ? "text-indigo-600 dark:text-indigo-400 font-black" 
                        : "text-slate-700 dark:text-slate-300"
                    }`}>
                      {dayRef.getDate()}
                    </span>

                    {/* Task categories indicators dots or count label */}
                    {cellTasks.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2 max-w-full">
                        {cellTasks.slice(0, 3).map(t => (
                          <span 
                            key={t.id}
                            style={{ backgroundColor: t.category?.color || "#6366f1" }}
                            className="w-1.5 h-1.5 rounded-full shrink-0"
                            title={t.title}
                          />
                        ))}
                        {cellTasks.length > 3 && (
                          <span className="text-[8px] font-bold text-slate-400 font-mono leading-none">
                            +{cellTasks.length - 3}
                          </span>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            // Weekly grid mode (Displays 7 days in detail)
            <div className="grid grid-cols-7 flex-1 gap-2.5 mt-3 select-none">
              {weekData.map((dayRef) => {
                const dateStr = dayRef.toISOString().split("T")[0];
                const isToday = dateStr === new Date().toISOString().split("T")[0];
                const isSelected = selectedDayStr === dateStr;
                const cellTasks = tasksByDate[dateStr] || [];

                return (
                  <button
                    key={`week-day-${dateStr}`}
                    onClick={() => setSelectedDayStr(dateStr)}
                    className={`p-4 rounded-2xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                      isSelected
                        ? "border-indigo-500 bg-indigo-50/20 dark:bg-indigo-950/25"
                        : isToday
                          ? "border-amber-450 bg-amber-50/10 dark:bg-amber-950/5 text-slate-800 dark:text-white"
                          : "border-slate-100 dark:border-slate-850 hover:border-slate-300 bg-white dark:bg-slate-900"
                    }`}
                  >
                    <div className="flex flex-col">
                      <span className="text-[10px] font-bold text-slate-400 font-mono tracking-wider uppercase">
                        {dayRef.toLocaleDateString([], { weekday: "short" })}
                      </span>
                      <span className={`text-lg font-black mt-1 ${
                        isSelected ? "text-indigo-600 dark:text-indigo-400" : "text-slate-850 dark:text-slate-200"
                      }`}>
                        {dayRef.getDate()}
                      </span>
                    </div>

                    <div className="space-y-1.5 mt-4 w-full">
                      {cellTasks.slice(0, 4).map(t => (
                        <div 
                          key={t.id}
                          style={{ borderLeftColor: t.category?.color || "#505050" }}
                          className={`text-[10px] font-semibold text-slate-700 dark:text-slate-300 px-1.5 py-0.5 border-l-2 bg-slate-50 dark:bg-slate-950 rounded truncate ${
                            t.completed ? "line-through opacity-50" : ""
                          }`}
                        >
                          {t.title}
                        </div>
                      ))}
                      {cellTasks.length > 4 && (
                        <p className="text-[9px] font-mono font-bold text-slate-400 pl-1">
                          +{cellTasks.length - 4} more
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right panel: Side Drawer detailing Selected Date Schedules */}
      <div className="w-full md:w-96 border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col h-screen shrink-0 overflow-y-auto">
        {selectedDayStr ? (
          <div className="p-6 flex-1 flex flex-col gap-5">
            {/* Header day summary details */}
            <div className="flex items-center justify-between border-b border-slate-50 dark:border-slate-850 pb-4">
              <div>
                <h4 className="text-lg font-bold text-slate-900 dark:text-white font-heading">
                  {new Date(selectedDayStr + "T00:00:00").toLocaleDateString([], { 
                    weekday: "long"
                  })}
                </h4>
                <p className="text-xs text-slate-400 font-mono font-semibold mt-1">
                  {new Date(selectedDayStr + "T00:00:00").toLocaleDateString([], { 
                    month: "long", 
                    day: "numeric", 
                    year: "numeric" 
                  })}
                </p>
              </div>

              {/* Instant schedules creation targetted to clicked Date */}
              <button
                id="cal-create-task-btn"
                onClick={() => onAddTaskOnDate(selectedDayStr)}
                className="w-10 h-10 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center cursor-pointer shadow-md shadow-indigo-100 dark:shadow-none transition-all active:scale-95"
                title="Schedule priorities for this date"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>

            {/* List of Tasks scheduled */}
            <div className="flex-1 space-y-3.5">
              <p className="text-[10px] uppercase font-bold text-slate-400 font-mono tracking-widest flex items-center gap-1.5 mb-2">
                <ListTodo className="w-3.5 h-3.5" /> Scheduled Actions ({selectedDayTasks.length})
              </p>

              {selectedDayTasks.length === 0 ? (
                <div className="p-8 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl text-center">
                  <p className="text-xs text-slate-400 leading-snug">No scheduled priorities recorded on this date.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedDayTasks.map(task => {
                    const catColor = task.category?.color || "#505050";
                    return (
                      <div 
                        key={task.id}
                        className={`p-4 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-850 rounded-2xl flex items-start gap-3 relative overflow-hidden ${
                          task.completed ? "opacity-60" : ""
                        }`}
                      >
                        {/* Visual category sidebar overlay */}
                        <div 
                          style={{ backgroundColor: catColor }} 
                          className="absolute inset-y-0 left-0 w-1" 
                        />

                        {/* Interactive toggle */}
                        <button
                          id={`cal-task-toggle-${task.id}`}
                          onClick={() => onToggleTask(task.id)}
                          className={`w-4 h-4 rounded text-white shrink-0 mt-0.5 cursor-pointer flex items-center justify-center border transition-all ${
                            task.completed 
                              ? "bg-indigo-600 border-indigo-600" 
                              : "border-slate-350 dark:border-slate-750 bg-white"
                          }`}
                        >
                          {task.completed && <CheckCircle className="w-3.5 h-3.5" />}
                        </button>

                        <div className="flex-1 min-w-0">
                          <h5 className={`text-xs font-bold leading-normal truncate ${
                            task.completed ? "line-through text-slate-400" : "text-slate-850 dark:text-slate-200"
                          }`}>
                            {task.title}
                          </h5>
                          {task.description && (
                            <p className="text-[11px] text-slate-400 truncate mt-0.5">{task.description}</p>
                          )}

                          <div className="flex flex-wrap items-center gap-1.5 mt-2">
                            {task.reminderAt && (
                              <span className="inline-flex items-center gap-1 text-[9px] bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 px-1.5 py-0.5 rounded font-mono text-indigo-500 font-semibold truncate">
                                <Clock className="w-2.5 h-2.5" />
                                {new Date(task.reminderAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                              </span>
                            )}
                            {task.category && (
                              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded uppercase font-bold" style={{ backgroundColor: `${catColor}15`, color: catColor }}>
                                {task.category.name}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Slide shortcut editing */}
                        <button
                          id={`cal-task-edit-${task.id}`}
                          onClick={() => onEditTask(task)}
                          className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 transition-all cursor-pointer shrink-0"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Quick tips display */}
            <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-150 dark:border-slate-850 rounded-2xl">
              <span className="text-[10px] font-mono uppercase font-bold text-slate-400 tracking-wider">Interface Assist</span>
              <p className="text-[11px] text-slate-450 dark:text-slate-400 leading-snug mt-1">
                You can tap any month cell or week column to review detailed lists, or click the <strong className="text-indigo-600 dark:text-indigo-400 font-extrabold">+ icon</strong> to schedule a new task.
              </p>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-6 bg-slate-50/10">
            <CalIcon className="w-8 h-8 text-slate-300 mb-2" />
            <p className="text-xs text-slate-400">Click on any date to manage day metrics and schedule tasks.</p>
          </div>
        )}
      </div>

    </div>
  );
}
