import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import session from "express-session";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { 
  startDaemonPoller, 
  scheduleTriggerDevReminder, 
  cancelTriggerDevReminder, 
  getVapidPublicKey, 
  sendPushNotification 
} from "./src/server/scheduler.ts";

// Initialize Prisma
const prisma = new PrismaClient();

// Setup Express
const app = express();
const PORT = 3000;

// Enable JSON body parsing
app.use(express.json());

// Session middleware configuration
app.use(
  session({
    secret: process.env.SESSION_SECRET || "momentum-task-flow-session-key",
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: false, // Must be false in dev proxy environments
      maxAge: 1000 * 60 * 60 * 24 * 7, // 7 days
    },
  })
);

// Declare Session Type augmentation
declare module "express-session" {
  interface SessionData {
    userId?: string;
  }
}

// Authentication guard middleware
const requireAuth = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (!req.session || !req.session.userId) {
    res.status(401).json({ error: "Unauthorized access. Please log in first." });
    return;
  }
  next();
};

/**
 * ------------------- AUTHENTICATION ENDPOINTS -------------------
 */

// Signup Endpoint
app.post("/api/auth/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      res.status(400).json({ error: "Name, email, and password are required fields" });
      return;
    }

    if (password.length < 6) {
      res.status(400).json({ error: "Password must be at least 6 characters long" });
      return;
    }

    // Check email uniqueness
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    if (existingUser) {
      res.status(400).json({ error: "This email address is already registered" });
      return;
    }

    // Hash Password
    const passwordHash = bcrypt.hashSync(password, 10);

    // Create user and automatically seed default categories
    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: email.toLowerCase().trim(),
        passwordHash,
        categories: {
          create: [
            { name: "Work", color: "#6366f1", icon: "Briefcase" },
            { name: "Personal", color: "#a855f7", icon: "User" },
            { name: "Fitness", color: "#84cc16", icon: "Activity" },
            { name: "Education", color: "#3b82f6", icon: "BookOpen" },
            { name: "Health", color: "#ef4444", icon: "Heart" },
            { name: "Finance", color: "#10b981", icon: "Coins" },
          ],
        },
      },
      include: {
        categories: true,
      }
    });

    // Save session
    req.session.userId = user.id;

    res.status(201).json({
      message: "Registration successful",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
      },
    });
  } catch (error: any) {
    console.error("Signup error:", error);
    res.status(500).json({ error: "Server error occurred during sign up" });
  }
});

// Login Endpoint
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ error: "Email and password are required" });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    if (!user) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }

    const isMatch = bcrypt.compareSync(password, user.passwordHash);
    if (!isMatch) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }

    req.session.userId = user.id;

    res.status(200).json({
      message: "Login successful",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
      },
    });
  } catch (error: any) {
    console.error("Login Error:", error);
    res.status(500).json({ error: "Server error occurred during login" });
  }
});

// Logout Endpoint
app.post("/api/auth/logout", (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error("Logout error:", err);
      res.status(500).json({ error: "Could not log out" });
      return;
    }
    res.clearCookie("connect.sid");
    res.status(200).json({ message: "Successfully logged out" });
  });
});

// Session Check / Current User Endpoint
app.get("/api/auth/me", async (req, res) => {
  try {
    if (!req.session || !req.session.userId) {
      res.status(200).json({ user: null });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: req.session.userId },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
      },
    });

    res.status(200).json({ user });
  } catch (error: any) {
    console.error("Session check error:", error);
    res.status(500).json({ error: "Error checking session" });
  }
});

/**
 * ------------------- CATEGORIES ENDPOINTS -------------------
 */

// Get categories for logged-in user
app.get("/api/categories", requireAuth, async (req, res) => {
  try {
    const categories = await prisma.category.findMany({
      where: { userId: req.session.userId! },
      orderBy: { name: "asc" },
    });
    res.status(200).json(categories);
  } catch (error: any) {
    console.error("Fetch categories error:", error);
    res.status(500).json({ error: "Could not fetch categories" });
  }
});

// Create new category
app.post("/api/categories", requireAuth, async (req, res) => {
  try {
    const { name, color, icon } = req.body;
    if (!name || !color || !icon) {
      res.status(400).json({ error: "Name, color, and icon are required parameters" });
      return;
    }

    const newCategory = await prisma.category.create({
      data: {
        userId: req.session.userId!,
        name: name.trim(),
        color,
        icon,
      },
    });

    res.status(201).json(newCategory);
  } catch (error: any) {
    console.error("Create category error:", error);
    res.status(500).json({ error: "Could not create category" });
  }
});

// Edit category
app.put("/api/categories/:id", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, color, icon } = req.body;

    // Verify ownership
    const category = await prisma.category.findFirst({
      where: { id, userId: req.session.userId! },
    });

    if (!category) {
      res.status(404).json({ error: "Category not found or access denied" });
      return;
    }

    const updatedCategory = await prisma.category.update({
      where: { id },
      data: {
        name: name ? name.trim() : category.name,
        color: color || category.color,
        icon: icon || category.icon,
      },
    });

    res.status(200).json(updatedCategory);
  } catch (error: any) {
    console.error("Edit category error:", error);
    res.status(500).json({ error: "Could not update category" });
  }
});

// Delete category
app.delete("/api/categories/:id", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;

    // Verify ownership
    const category = await prisma.category.findFirst({
      where: { id, userId: req.session.userId! },
    });

    if (!category) {
      res.status(404).json({ error: "Category not found or access denied" });
      return;
    }

    await prisma.category.delete({
      where: { id },
    });

    res.status(200).json({ message: "Category deleted successfully" });
  } catch (error: any) {
    console.error("Delete category error:", error);
    res.status(500).json({ error: "Could not delete category" });
  }
});

/**
 * ------------------- TASKS ENDPOINTS -------------------
 */

// Helper to compute next recurrence occurrence
function calculateNextRecurrence(currentDate: Date, rule: string): Date {
  const next = new Date(currentDate);

  if (rule === "daily") {
    next.setDate(next.getDate() + 1);
  } else if (rule === "weekly") {
    next.setDate(next.getDate() + 7);
  } else if (rule === "monthly") {
    next.setMonth(next.getMonth() + 1);
  } else if (rule === "yearly") {
    next.setFullYear(next.getFullYear() + 1);
  } else if (rule.startsWith("interval:")) {
    // Format: interval:X:days, interval:X:weeks, interval:X:months
    const parts = rule.split(":");
    const amount = parseInt(parts[1], 10) || 1;
    const unit = parts[2];

    if (unit === "days" || unit === "day") {
      next.setDate(next.getDate() + amount);
    } else if (unit === "weeks" || unit === "week") {
      next.setDate(next.getDate() + amount * 7);
    } else if (unit === "months" || unit === "month") {
      next.setMonth(next.getMonth() + amount);
    } else {
      next.setDate(next.getDate() + 1); // fallback
    }
  } else {
    next.setDate(next.getDate() + 1); // fallback
  }

  return next;
}

// Get tasks with filtering and search support
app.get("/api/tasks", requireAuth, async (req, res) => {
  try {
    const userId = req.session.userId!;
    const { categoryId, completed, search, overdue } = req.query;

    const whereClause: any = { userId };

    if (categoryId) {
      whereClause.categoryId = categoryId === "none" ? null : String(categoryId);
    }

    if (completed !== undefined) {
      whereClause.completed = completed === "true";
    }

    if (search) {
      const searchStr = String(search).toLowerCase();
      whereClause.OR = [
        { title: { contains: searchStr } },
        { description: { contains: searchStr } },
      ];
    }

    if (overdue === "true") {
      whereClause.completed = false;
      whereClause.dueDate = { lt: new Date() };
    }

    const tasks = await prisma.task.findMany({
      where: whereClause,
      include: {
        category: true,
      },
      orderBy: [
        { completed: "asc" },
        { dueDate: "asc" },
      ],
    });

    res.status(200).json(tasks);
  } catch (error: any) {
    console.error("Fetch tasks error:", error);
    res.status(500).json({ error: "Could not fetch tasks" });
  }
});

// Create new task
app.post("/api/tasks", requireAuth, async (req, res) => {
  try {
    const { title, description, categoryId, dueDate, reminderAt, recurring, recurrenceRule } = req.body;

    if (!title || !dueDate) {
      res.status(400).json({ error: "Title and due date are required fields" });
      return;
    }

    const newTask = await prisma.task.create({
      data: {
        userId: req.session.userId!,
        title: title.trim(),
        description: description ? description.trim() : null,
        categoryId: categoryId || null,
        dueDate: new Date(dueDate),
        reminderAt: reminderAt ? new Date(reminderAt) : null,
        recurring: !!recurring,
        recurrenceRule: recurring ? recurrenceRule || "daily" : null,
      },
      include: {
        category: true,
      }
    });

    // Schedule Trigger.dev reminder
    if (newTask.reminderAt) {
      await scheduleTriggerDevReminder(newTask);
    }

    res.status(201).json(newTask);
  } catch (error: any) {
    console.error("Create task error:", error);
    res.status(500).json({ error: "Could not create task" });
  }
});

// Update an existing task or complete it (which triggers recurring tasks creation!)
app.put("/api/tasks/:id", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, categoryId, dueDate, reminderAt, completed, recurring, recurrenceRule } = req.body;

    // Verify parent user ownership
    const task = await prisma.task.findFirst({
      where: { id, userId: req.session.userId! },
    });

    if (!task) {
      res.status(404).json({ error: "Task not found or access denied" });
      return;
    }

    const newlyCompleted = completed === true && !task.completed;
    const updatedCompleted = completed !== undefined ? !!completed : task.completed;

    // Update current task
    const updatedTask = await prisma.task.update({
      where: { id },
      data: {
        title: title !== undefined ? title.trim() : task.title,
        description: description !== undefined ? description : task.description,
        categoryId: categoryId !== undefined ? (categoryId || null) : task.categoryId,
        dueDate: dueDate !== undefined ? new Date(dueDate) : task.dueDate,
        reminderAt: reminderAt !== undefined ? (reminderAt ? new Date(reminderAt) : null) : task.reminderAt,
        completed: updatedCompleted,
        recurring: recurring !== undefined ? !!recurring : task.recurring,
        recurrenceRule: recurring !== undefined ? (recurring ? recurrenceRule || "daily" : null) : task.recurrenceRule,
      },
      include: {
        category: true,
      }
    });

    // Re-schedule reminder at task trigger update
    if (updatedTask.completed) {
      await cancelTriggerDevReminder(id);
    } else if (updatedTask.reminderAt) {
      await scheduleTriggerDevReminder(updatedTask);
    } else {
      await cancelTriggerDevReminder(id);
    }

    // RECURRING LOGIC: If task was just marked complete, and is configured for recurrence:
    if (newlyCompleted && updatedTask.recurring) {
      const activeRule = updatedTask.recurrenceRule || "daily";
      const nextDueDate = calculateNextRecurrence(updatedTask.dueDate, activeRule);
      
      let nextReminderAt = null;
      if (updatedTask.reminderAt) {
        // Shift reminder by same offset difference
        const offset = updatedTask.reminderAt.getTime() - updatedTask.dueDate.getTime();
        nextReminderAt = new Date(nextDueDate.getTime() + offset);
      }

      const nextTask = await prisma.task.create({
        data: {
          userId: updatedTask.userId,
          title: updatedTask.title,
          description: updatedTask.description,
          categoryId: updatedTask.categoryId,
          dueDate: nextDueDate,
          reminderAt: nextReminderAt,
          recurring: true,
          recurrenceRule: activeRule,
          completed: false, // Starts as fresh incomplete task
        },
      });

      // Auto schedule next recurrence task
      if (nextTask.reminderAt) {
        await scheduleTriggerDevReminder(nextTask);
      }
    }

    res.status(200).json(updatedTask);
  } catch (error: any) {
    console.error("Update task error:", error);
    res.status(500).json({ error: "Could not update task" });
  }
});

// Toggle complete shortcut
app.put("/api/tasks/:id/toggle", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;

    const task = await prisma.task.findFirst({
      where: { id, userId: req.session.userId! },
    });

    if (!task) {
      res.status(404).json({ error: "Task not found" });
      return;
    }

    const nextCompletedState = !task.completed;

    // Update current task
    const updatedTask = await prisma.task.update({
      where: { id },
      data: { completed: nextCompletedState },
      include: { category: true }
    });

    // Update reminder schedules on toggle
    if (nextCompletedState) {
      await cancelTriggerDevReminder(id);
    } else if (updatedTask.reminderAt) {
      await scheduleTriggerDevReminder(updatedTask);
    }

    // RECURRING LOGIC: If newly completed and configured as recurring
    if (nextCompletedState && task.recurring) {
      const activeRule = task.recurrenceRule || "daily";
      const nextDueDate = calculateNextRecurrence(task.dueDate, activeRule);
      
      let nextReminderAt = null;
      if (task.reminderAt) {
        const offset = task.reminderAt.getTime() - task.dueDate.getTime();
        nextReminderAt = new Date(nextDueDate.getTime() + offset);
      }

      const nextTask = await prisma.task.create({
        data: {
          userId: task.userId,
          title: task.title,
          description: task.description,
          categoryId: task.categoryId,
          dueDate: nextDueDate,
          reminderAt: nextReminderAt,
          recurring: true,
          recurrenceRule: activeRule,
          completed: false,
        },
      });

      // Schedule next reminder item
      if (nextTask.reminderAt) {
        await scheduleTriggerDevReminder(nextTask);
      }
    }

    res.status(200).json(updatedTask);
  } catch (error: any) {
    console.error("Toggle task error:", error);
    res.status(500).json({ error: "Could not toggle task state" });
  }
});

// Delete task
app.delete("/api/tasks/:id", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;

    const task = await prisma.task.findFirst({
      where: { id, userId: req.session.userId! },
    });

    if (!task) {
      res.status(404).json({ error: "Task not found or access denied" });
      return;
    }

    // Cancel Trigger.dev schedule before removal
    await cancelTriggerDevReminder(id);

    await prisma.task.delete({
      where: { id },
    });

    res.status(200).json({ message: "Task removed successfully" });
  } catch (error: any) {
    console.error("Delete task error:", error);
    res.status(500).json({ error: "Could not delete task" });
  }
});

/**
 * ------------------- REMINDER & NOTIFICATION LOG ENDPOINTS -------------------
 */

// Fetch tasks that need reminders (reminderAt <= now, not yet notified)
app.get("/api/notifications/pending", requireAuth, async (req, res) => {
  try {
    const userId = req.session.userId!;
    const now = new Date();

    // Fetch tasks where reminderAt is in the past, completed is false,
    // and no notification logs exist for this task.
    const pendingTasks = await prisma.task.findMany({
      where: {
        userId,
        completed: false,
        reminderAt: {
          lte: now,
        },
        notifications: {
          none: {} // Checks that there is no existing notification log
        },
      },
      include: {
        category: true,
      },
    });

    res.status(200).json(pendingTasks);
  } catch (error: any) {
    console.error("Pending reminders query error:", error);
    res.status(500).json({ error: "Could not fetch pending reminders" });
  }
});

// Log that a notification has been sent/notified to prevent duplicates
app.post("/api/notifications/log", requireAuth, async (req, res) => {
  try {
    const { taskId } = req.body;
    if (!taskId) {
      res.status(400).json({ error: "taskId is required" });
      return;
    }

    const log = await prisma.notificationLog.create({
      data: {
        userId: req.session.userId!,
        taskId,
        sentAt: new Date(),
      },
    });

    res.status(201).json(log);
  } catch (error: any) {
    console.error("Log notification error:", error);
    res.status(500).json({ error: "Could not log notification action" });
  }
});

// Get historical notification logs for the user
app.get("/api/notifications/history", requireAuth, async (req, res) => {
  try {
    const history = await prisma.notificationLog.findMany({
      where: { userId: req.session.userId! },
      include: {
        task: true,
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    res.status(200).json(history);
  } catch (error: any) {
    console.error("Fetch notification logs error:", error);
    res.status(500).json({ error: "Could not fetch notifications history log" });
  }
});

/**
 * ------------------- NOTES ENDPOINTS -------------------
 */

// Fetch all notes
app.get("/api/notes", requireAuth, async (req, res) => {
  try {
    const notes = await prisma.note.findMany({
      where: { userId: req.session.userId! },
      orderBy: { updatedAt: "desc" },
    });
    res.status(200).json(notes);
  } catch (error: any) {
    console.error("Fetch notes error:", error);
    res.status(500).json({ error: "Could not fetch notes" });
  }
});

// Create note
app.post("/api/notes", requireAuth, async (req, res) => {
  try {
    const { title, content } = req.body;
    const note = await prisma.note.create({
      data: {
        userId: req.session.userId!,
        title: title || "Untitled Note",
        content: content || "",
      },
    });
    res.status(201).json(note);
  } catch (error: any) {
    console.error("Create note error:", error);
    res.status(500).json({ error: "Could not create note" });
  }
});

// Update note
app.put("/api/notes/:id", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { title, content } = req.body;

    const existing = await prisma.note.findFirst({
      where: { id, userId: req.session.userId! },
    });

    if (!existing) {
      res.status(404).json({ error: "Note not found or unauthorized" });
      return;
    }

    const updated = await prisma.note.update({
      where: { id },
      data: {
        title: title !== undefined ? title : existing.title,
        content: content !== undefined ? content : existing.content,
      },
    });

    res.status(200).json(updated);
  } catch (error: any) {
    console.error("Update note error:", error);
    res.status(500).json({ error: "Could not update note" });
  }
});

// Delete note
app.delete("/api/notes/:id", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;

    const existing = await prisma.note.findFirst({
      where: { id, userId: req.session.userId! },
    });

    if (!existing) {
      res.status(404).json({ error: "Note not found or unauthorized" });
      return;
    }

    await prisma.note.delete({
      where: { id },
    });

    res.status(200).json({ message: "Note deleted successfully" });
  } catch (error: any) {
    console.error("Delete note error:", error);
    res.status(500).json({ error: "Could not delete note" });
  }
});

/**
 * ------------------- WEB PUSH NOTIFICATION ENDPOINTS -------------------
 */
app.get("/api/notifications/vapid-public-key", (req, res) => {
  res.json({ publicKey: getVapidPublicKey() });
});

app.post("/api/notifications/subscribe", requireAuth, async (req, res) => {
  try {
    const { subscription } = req.body;
    if (!subscription || !subscription.endpoint) {
      res.status(400).json({ error: "Invalid subscription payload" });
      return;
    }

    const { endpoint, keys } = subscription;
    if (!keys || !keys.p256dh || !keys.auth) {
      res.status(400).json({ error: "Missing subscription keys" });
      return;
    }

    const existing = await prisma.pushSubscription.findUnique({
      where: { endpoint }
    });

    if (existing) {
      const updated = await prisma.pushSubscription.update({
        where: { endpoint },
        data: {
          userId: req.session.userId!,
          p256dh: keys.p256dh,
          auth: keys.auth
        }
      });
      res.json({ message: "Push subscription synchronized", subscription: updated });
    } else {
      const created = await prisma.pushSubscription.create({
        data: {
          userId: req.session.userId!,
          endpoint,
          p256dh: keys.p256dh,
          auth: keys.auth
        }
      });
      res.status(201).json({ message: "Push subscription registered", subscription: created });
    }
  } catch (error: any) {
    console.error("Failed registering device subscription:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

app.post("/api/notifications/unsubscribe", requireAuth, async (req, res) => {
  try {
    const { endpoint } = req.body;
    if (!endpoint) {
      res.status(400).json({ error: "Endpoint identifier is required" });
      return;
    }

    await prisma.pushSubscription.deleteMany({
      where: {
        endpoint,
        userId: req.session.userId!
      }
    });

    res.json({ message: "Push subscription revoked successfully" });
  } catch (error: any) {
    console.error("Failed erasing subscription details:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

app.post("/api/notifications/test-push", requireAuth, async (req, res) => {
  try {
    const result = await sendPushNotification(
      req.session.userId!,
      "Momentum Notifications Online",
      "Dynamic browser notifications are connected! Rest, schedule reminders, and receive alerts seamlessly.",
      "/tasks"
    );
    if (!result.success || result.sentCount === 0) {
      res.status(400).json({
        success: false,
        error: "No active push subscriptions found on server. This is typical when testing inside an embedded preview pane (iframe) since standard browsers block Web Push registrations inside cross-origin iframes. Please open this app in a new tab using the external window button at the top-right of the preview, and allow notifications there!",
        result
      });
      return;
    }
    res.json({ success: true, result });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed dispatching test notification" });
  }
});

/**
 * ------------------- VITE & STATIC FILES SERVING -------------------
 */

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // In production, serve the compiled vite bundle files natively
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`\n===========================================`);
    console.log(`🚀 Momentum full-stack server running on http://localhost:${PORT}`);
    console.log(`📂 Database: Neon PostgreSQL Relational Engine Active`);
    console.log(`===========================================\n`);

    // Start background daemon poller for system-wide durability
    startDaemonPoller();
  });
}

startServer();
