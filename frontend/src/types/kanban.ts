export type TaskStatus = 'BACKLOG' | 'TODO' | 'IN_PROGRESS' | 'DONE';

export interface Category {
  id: number;
  name: string;
  color: string;
}

export interface Subtask {
  id: number;
  title: string;
  completed: boolean;
}

export interface Task {
  id: number;
  title: string;
  description?: string | null;
  category: Category;
  status: TaskStatus;
  dailyHabit: boolean;
  createdAt: string;
  completedAt?: string | null;
  subtasks: Subtask[];
}

export interface TaskRequest {
  title: string;
  description?: string;
  categoryId: number;
  status: TaskStatus;
  dailyHabit: boolean;
}

export interface CategoryRequest {
  name: string;
  color: string;
}

export interface CategoryMetric {
  categoryId: number;
  categoryName: string;
  color: string;
  totalTasks: number;
  completedTasks: number;
  completionRate: number;
}

export interface HabitStreak {
  taskId: number;
  title: string;
  categoryName: string;
  categoryColor: string;
  currentStreak: number;
  completedToday: boolean;
}

export interface MetricsResponse {
  globalCurrentStreak: number;
  globalBestStreak: number;
  totalHabitsCompletedLast7Days: number;
  todayCompletedCount: number;
  todayTotalHabits: number;
  categoryMetrics: CategoryMetric[];
  habitStreaks: HabitStreak[];
}