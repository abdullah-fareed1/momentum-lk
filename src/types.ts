export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface Category {
  id: string;
  userId: string;
  name: string;
  color: string; // Tailwind color class or Hex color
  icon: string;  // Lucide icon name
  createdAt: string;
}

export interface Task {
  id: string;
  userId: string;
  categoryId: string | null;
  title: string;
  description: string | null;
  dueDate: string;      // ISO format or simple date string
  reminderAt: string | null;
  completed: boolean;
  recurring: boolean;
  recurrenceRule: string | null; // e.g. "daily", "weekly", "monthly", "yearly", "interval:X:days", etc
  createdAt: string;
  updatedAt: string;
  category?: Category | null;
}

export interface NotificationLog {
  id: string;
  userId: string;
  taskId: string | null;
  sentAt: string;
  createdAt: string;
  task?: Task | null;
}

export interface Note {
  id: string;
  userId: string;
  title: string;
  content: string;
  updatedAt: string;
  createdAt: string;
}

export type ThemeMode = "light" | "dark";

export interface DashboardStats {
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  completionRate: number; // Percentage
  recurringTasksCount: number;
  overdueTasksCount: number;
}
