import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, Calendar as CalendarIcon, Bell, Repeat, Layers, Clock } from "lucide-react";
import { Category, Task } from "../types";

interface TaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  onSave: (taskData: {
    id?: string;
    title: string;
    description: string | null;
    categoryId: string | null;
    dueDate: string;
    reminderAt: string | null;
    recurring: boolean;
    recurrenceRule: string | null;
  }) => void;
  task: Task | null;
  initialDate: string | null;
}

export default function TaskModal({
  isOpen,
  onClose,
  categories,
  onSave,
  task,
  initialDate
}: TaskModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [reminderChecked, setReminderChecked] = useState(false);
  const [reminderAt, setReminderAt] = useState("");
  const [recurring, setRecurring] = useState(false);
  const [recurrenceRule, setRecurrenceRule] = useState("daily");
  
  // Custom Interval State
  const [customAmount, setCustomAmount] = useState(2);
  const [customUnit, setCustomUnit] = useState("days");

  // Load task fields if in edit mode
  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setDescription(task.description || "");
      setCategoryId(task.categoryId || "");
      
      // format dates (YYYY-MM-DD for date inputs, YYYY-MM-DDTHH:MM for datetime-local)
      const formattedDueDate = task.dueDate ? new Date(task.dueDate).toISOString().split("T")[0] : "";
      setDueDate(formattedDueDate);
      
      if (task.reminderAt) {
        setReminderChecked(true);
        const remDate = new Date(task.reminderAt);
        // format to Local DateTime String for input value
        const offset = remDate.getTimezoneOffset();
        const localRem = new Date(remDate.getTime() - offset * 60 * 1000);
        setReminderAt(localRem.toISOString().slice(0, 16));
      } else {
        setReminderChecked(false);
        setReminderAt("");
      }

      setRecurring(task.recurring);
      
      if (task.recurring && task.recurrenceRule) {
        if (task.recurrenceRule.startsWith("interval:")) {
          setRecurrenceRule("custom");
          const parts = task.recurrenceRule.split(":");
          setCustomAmount(parseInt(parts[1], 10) || 2);
          setCustomUnit(parts[2] || "days");
        } else {
          setRecurrenceRule(task.recurrenceRule);
        }
      } else {
        setRecurrenceRule("daily");
      }
    } else {
      // Clear fields for fresh Create Modal
      setTitle("");
      setDescription("");
      setCategoryId(categories.length > 0 ? categories[0].id : "");
      
      const prefillDate = initialDate || new Date().toISOString().split("T")[0];
      setDueDate(prefillDate);
      
      setReminderChecked(false);
      setReminderAt("");
      setRecurring(false);
      setRecurrenceRule("daily");
      setCustomAmount(2);
      setCustomUnit("days");
    }
  }, [task, isOpen, initialDate, categories]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !dueDate) return;

    let finalRecurrenceRule: string | null = null;
    if (recurring) {
      if (recurrenceRule === "custom") {
        finalRecurrenceRule = `interval:${customAmount}:${customUnit}`;
      } else {
        finalRecurrenceRule = recurrenceRule;
      }
    }

    onSave({
      id: task?.id,
      title: title.trim(),
      description: description.trim() || null,
      categoryId: categoryId || null,
      dueDate: new Date(dueDate).toISOString(),
      reminderAt: reminderChecked && reminderAt ? new Date(reminderAt).toISOString() : null,
      recurring,
      recurrenceRule: finalRecurrenceRule,
    });
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop animate */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm dark:bg-slate-950/60"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            transition={{ type: "spring", duration: 0.35 }}
            className="relative bg-white dark:bg-slate-900 w-full max-w-xl rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden z-10 flex flex-col max-h-[90vh]"
          >
            {/* Header */}
            <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50">
              <div>
                <h3 className="text-lg font-bold font-heading text-slate-900 dark:text-white">
                  {task ? "Edit Task" : "Schedule New Task"}
                </h3>
                <p className="text-xs text-slate-400 dark:text-slate-500 font-medium">
                  {task ? "Modify scheduling and reminder settings" : "Create standard or custom repeating workflows"}
                </p>
              </div>
              <button
                id="close-modal-btn"
                onClick={onClose}
                className="w-8 h-8 rounded-full flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-200 cursor-pointer transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 flex-1">
              {/* Task Title */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">
                  Task Title *
                </label>
                <input
                  id="task-title-input"
                  type="text"
                  required
                  placeholder="e.g., Weekly Financial Reconciliation"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-500 transition-colors placeholder:text-slate-400 dark:placeholder:text-slate-600"
                />
              </div>

              {/* Task Description */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">
                  Detailed Notes / checklist
                </label>
                <textarea
                  id="task-desc-input"
                  placeholder="Insert links, notes, bullet-points..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-500 transition-colors placeholder:text-slate-400 dark:placeholder:text-slate-600 resize-none"
                />
              </div>

              {/* Grid (Category & Due Date) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Category Selection */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5" /> Category
                  </label>
                  <select
                    id="task-category-select"
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-500 transition-colors cursor-pointer"
                  >
                    <option value="">No Category</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Due Date */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <CalendarIcon className="w-3.5 h-3.5" /> Due Date *
                  </label>
                  <input
                    id="task-duedate-input"
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-500 transition-colors cursor-pointer"
                  />
                </div>
              </div>

              {/* Set Notification Reminder */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800/80 space-y-3">
                <label className="flex items-center gap-3 cursor-pointer select-none">
                  <input
                    id="task-reminder-checkbox"
                    type="checkbox"
                    checked={reminderChecked}
                    onChange={(e) => setReminderChecked(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 dark:border-slate-700 dark:bg-slate-950"
                  />
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300 font-heading">
                    <Bell className="w-4 h-4 text-slate-400" />
                    Trigger Alarm / Notification Reminder
                  </div>
                </label>

                {reminderChecked && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-1.5 pt-1"
                  >
                    <label className="block text-[11px] font-medium text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                      Reminder Date &amp; Time
                    </label>
                    <input
                      id="task-reminder-time-input"
                      type="datetime-local"
                      required={reminderChecked}
                      value={reminderAt}
                      onChange={(e) => setReminderAt(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-500 transition-colors cursor-pointer"
                    />
                  </motion.div>
                )}
              </div>

              {/* Recurring Task Settings */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800/80 space-y-4">
                <label className="flex items-center gap-3 cursor-pointer select-none">
                  <input
                    id="task-recurring-checkbox"
                    type="checkbox"
                    checked={recurring}
                    onChange={(e) => setRecurring(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 dark:border-slate-700 dark:bg-slate-950"
                  />
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300 font-heading">
                    <Repeat className="w-4 h-4 text-slate-400 animate-spin-slow" />
                    Configure Recurring Event / Habit Tracker
                  </div>
                </label>

                {recurring && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-4 pt-1"
                  >
                    <div>
                      <label className="block text-[11px] font-medium text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2">
                        Recurrence Frequency
                      </label>
                      <select
                        id="task-rule-select"
                        value={recurrenceRule}
                        onChange={(e) => setRecurrenceRule(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-500 transition-colors cursor-pointer animate-fade-in"
                      >
                        <option value="daily">Daily Recurring</option>
                        <option value="weekly">Weekly Recurring</option>
                        <option value="monthly">Monthly Recurring</option>
                        <option value="yearly">Yearly Recurring</option>
                        <option value="custom">Custom interval...</option>
                      </select>
                    </div>

                    {recurrenceRule === "custom" && (
                      <motion.div
                        initial={{ opacity: 0, y: -5 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-3 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl flex items-center gap-3"
                      >
                        <span className="text-xs text-slate-500">Every</span>
                        <input
                          id="task-custom-amount-input"
                          type="number"
                          min="1"
                          max="99"
                          value={customAmount}
                          onChange={(e) => setCustomAmount(Math.max(1, parseInt(e.target.value, 10) || 1))}
                          className="w-16 px-2 py-1 text-center bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded text-slate-900 dark:text-white text-sm font-semibold focus:outline-none"
                        />
                        <select
                          id="task-custom-unit-select"
                          value={customUnit}
                          onChange={(e) => setCustomUnit(e.target.value)}
                          className="px-2 py-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded text-slate-900 dark:text-white text-sm font-semibold focus:outline-none cursor-pointer"
                        >
                          <option value="days">days</option>
                          <option value="weeks">weeks</option>
                          <option value="months">months</option>
                        </select>
                      </motion.div>
                    )}
                  </motion.div>
                )}
              </div>

              {/* Actions Footer */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3 bg-white dark:bg-slate-900">
                <button
                  id="cancel-modal-btn"
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-sm font-semibold transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  id="submit-modal-btn"
                  type="submit"
                  disabled={!title.trim() || !dueDate}
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-semibold transition-all shadow-md shadow-indigo-100 dark:shadow-none cursor-pointer flex items-center gap-1.5"
                >
                  <Clock className="w-4 h-4 shrink-0" />
                  {task ? "Save Changes" : "Establish Schedule"}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
