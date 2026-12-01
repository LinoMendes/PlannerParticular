import React, { useEffect, useState } from 'react';
import {
  Plus,
  Trash2,
  Edit3,
  Tag,
  Repeat,
  CheckCircle2,
  Circle,
  Clock,
  AlertCircle,
  X,
  GripVertical,
  LayoutDashboard,
  BarChart2,
  Settings,
  Calendar,
  Filter,
  Check,
  RotateCcw,
  Lightbulb,
  Flame,
  Trophy,
  Target,
  TrendingUp,
} from 'lucide-react';
import { kanbanApi } from './services/api';
import type { Category, MetricsResponse, Task, TaskRequest, TaskStatus } from './types/kanban';

const COLUMNS: {
  status: TaskStatus;
  title: string;
  icon: React.ReactNode;
  badgeBg: string;
  textAccent: string;
  borderColor: string;
}[] = [
  {
    status: 'BACKLOG',
    title: 'Backlog',
    icon: <Lightbulb className="w-4 h-4 text-purple-400" />,
    badgeBg: 'bg-purple-950/55 text-purple-400 border border-purple-900/30',
    textAccent: 'text-purple-400',
    borderColor: 'border-purple-950/40',
  },
  {
    status: 'TODO',
    title: 'A Fazer',
    icon: <Circle className="w-4 h-4 text-slate-400" />,
    badgeBg: 'bg-slate-800 text-slate-400',
    textAccent: 'text-slate-200',
    borderColor: 'border-slate-800/80',
  },
  {
    status: 'IN_PROGRESS',
    title: 'Em Andamento',
    icon: <Clock className="w-4 h-4 text-blue-400" />,
    badgeBg: 'bg-blue-950/55 text-blue-400 border border-blue-900/30',
    textAccent: 'text-blue-400',
    borderColor: 'border-blue-950/40',
  },
  {
    status: 'DONE',
    title: 'Concluído',
    icon: <CheckCircle2 className="w-4 h-4 text-emerald-400" />,
    badgeBg: 'bg-emerald-950/55 text-emerald-400 border border-emerald-900/30',
    textAccent: 'text-emerald-400',
    borderColor: 'border-emerald-950/40',
  },
];

const PRESET_COLORS = ['#EF4444', '#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899'];

export function App() {
  const [activeTab, setActiveTab] = useState<'BOARD' | 'METRICS'>('BOARD');
  const [categories, setCategories] = useState<Category[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [metrics, setMetrics] = useState<MetricsResponse | null>(null);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<number | undefined>(undefined);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isResettingHabits, setIsResettingHabits] = useState(false);
  const [loading, setLoading] = useState(true);

  const [newSubtaskTitles, setNewSubtaskTitles] = useState<Record<number, string>>({});
  const [draggedTaskId, setDraggedTaskId] = useState<number | null>(null);

  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [taskForm, setTaskForm] = useState<TaskRequest>({
    title: '',
    description: '',
    categoryId: 0,
    status: 'TODO',
    dailyHabit: false,
  });

  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryColor, setNewCategoryColor] = useState(PRESET_COLORS[1]);

  const loadData = async () => {
    try {
      setLoading(true);
      setErrorMessage(null);
      const [cats, tks, mtr] = await Promise.all([
        kanbanApi.getCategories(),
        kanbanApi.getTasks(selectedCategoryFilter),
        kanbanApi.getMetrics(),
      ]);
      setCategories(cats);
      setTasks(tks);
      setMetrics(mtr);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Erro ao conectar com o servidor.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedCategoryFilter]);

  const handleResetHabits = async () => {
    try {
      setIsResettingHabits(true);
      setErrorMessage(null);
      setSuccessMessage(null);
      const result = await kanbanApi.resetDailyHabits();
      setSuccessMessage(result.message);
      await loadData();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Erro ao reiniciar hábitos diários.');
    } finally {
      setIsResettingHabits(false);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setErrorMessage(null);
      await kanbanApi.createCategory({ name: newCategoryName, color: newCategoryColor });
      setNewCategoryName('');
      setIsCategoryModalOpen(false);
      await loadData();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Erro ao criar categoria.');
    }
  };

  const handleDeleteCategory = async (id: number) => {
    try {
      setErrorMessage(null);
      await kanbanApi.deleteCategory(id);
      if (selectedCategoryFilter === id) {
        setSelectedCategoryFilter(undefined);
      } else {
        await loadData();
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Erro ao excluir categoria.');
    }
  };

  const openCreateTaskModal = (defaultStatus: TaskStatus = 'TODO') => {
    if (categories.length === 0) {
      setErrorMessage('Crie pelo menos uma categoria antes de adicionar tarefas.');
      setIsCategoryModalOpen(true);
      return;
    }
    setEditingTask(null);
    setTaskForm({
      title: '',
      description: '',
      categoryId: selectedCategoryFilter ?? categories[0].id,
      status: defaultStatus,
      dailyHabit: false,
    });
    setIsTaskModalOpen(true);
  };

  const openEditTaskModal = (task: Task) => {
    setEditingTask(task);
    setTaskForm({
      title: task.title,
      description: task.description ?? '',
      categoryId: task.category.id,
      status: task.status,
      dailyHabit: task.dailyHabit,
    });
    setIsTaskModalOpen(true);
  };

  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setErrorMessage(null);
      if (editingTask) {
        await kanbanApi.updateTask(editingTask.id, taskForm);
      } else {
        await kanbanApi.createTask(taskForm);
      }
      setIsTaskModalOpen(false);
      await loadData();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Erro ao salvar tarefa.');
    }
  };

  const handleDeleteTask = async (id: number) => {
    try {
      setErrorMessage(null);
      await kanbanApi.deleteTask(id);
      await loadData();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Erro ao excluir tarefa.');
    }
  };

  const handleAddSubtask = async (e: React.FormEvent, taskId: number) => {
    e.preventDefault();
    const title = (newSubtaskTitles[taskId] || '').trim();
    if (!title) return;

    try {
      setErrorMessage(null);
      const created = await kanbanApi.addSubtask(taskId, title);
      setTasks((prev) =>
        prev.map((t) =>
          t.id === taskId ? { ...t, subtasks: [...(t.subtasks || []), created] } : t
        )
      );
      setNewSubtaskTitles((prev) => ({ ...prev, [taskId]: '' }));
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Erro ao adicionar subtarefa.');
    }
  };

  const handleToggleSubtask = async (taskId: number, subtaskId: number) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        const updatedSubtasks = t.subtasks.map((s) =>
          s.id === subtaskId ? { ...s, completed: !s.completed } : s
        );
        const allCompleted =
          updatedSubtasks.length > 0 && updatedSubtasks.every((s) => s.completed);
        const shouldAutoComplete = t.status === 'IN_PROGRESS' && allCompleted;
        return {
          ...t,
          subtasks: updatedSubtasks,
          status: shouldAutoComplete ? 'DONE' : t.status,
        };
      })
    );

    try {
      await kanbanApi.toggleSubtask(subtaskId);
      await loadData();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Erro ao atualizar subtarefa.');
      await loadData();
    }
  };

  const handleDeleteSubtask = async (taskId: number, subtaskId: number) => {
    try {
      setErrorMessage(null);
      await kanbanApi.deleteSubtask(subtaskId);
      setTasks((prev) =>
        prev.map((t) =>
          t.id === taskId
            ? { ...t, subtasks: t.subtasks.filter((s) => s.id !== subtaskId) }
            : t
        )
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Erro ao remover subtarefa.');
    }
  };

  const handleDropOnColumn = async (targetStatus: TaskStatus) => {
    if (draggedTaskId === null) return;
    const task = tasks.find((t) => t.id === draggedTaskId);
    setDraggedTaskId(null);

    if (!task || task.status === targetStatus) return;

    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, status: targetStatus } : t))
    );

    try {
      await kanbanApi.moveTask(task.id, targetStatus);
      await loadData();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Erro ao mover tarefa.');
      await loadData();
    }
  };

  const todayCompletionPercent =
    metrics && metrics.todayTotalHabits > 0
      ? Math.round((metrics.todayCompletedCount / metrics.todayTotalHabits) * 100)
      : 0;

  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-blue-600/30">
      {/* Sidebar - Menu Lateral Carbon */}
      <aside className="hidden md:flex flex-col w-64 bg-slate-900 border-r border-slate-800/80 p-5 shrink-0 justify-between">
        <div className="space-y-6">
          <div className="flex items-center gap-2.5 px-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center font-bold text-white shadow-lg shadow-blue-500/20">
              K
            </div>
            <div>
              <h1 className="font-bold tracking-tight text-white text-sm leading-none">Kanban</h1>
              <span className="text-[10px] text-slate-500 font-medium">Controle de Hábitos</span>
            </div>
          </div>

          <nav className="space-y-1.5">
            <button
              onClick={() => setActiveTab('BOARD')}
              className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-lg font-medium text-xs transition cursor-pointer ${
                activeTab === 'BOARD'
                  ? 'bg-slate-800/80 text-blue-400 border border-slate-700/50'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/30'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              Quadro Geral
            </button>
            <button
              onClick={() => setActiveTab('METRICS')}
              className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-lg font-medium text-xs transition cursor-pointer ${
                activeTab === 'METRICS'
                  ? 'bg-slate-800/80 text-emerald-400 border border-slate-700/50'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/30'
              }`}
            >
              <BarChart2 className="w-4 h-4" />
              Métricas & Streaks
            </button>
          </nav>
        </div>

        <div className="border-t border-slate-800/60 pt-4 space-y-4">
          <button
            onClick={() => setIsCategoryModalOpen(true)}
            className="flex items-center gap-3 w-full px-3 py-2 text-slate-400 hover:text-slate-200 text-xs transition cursor-pointer"
          >
            <Settings className="w-4 h-4" />
            Gerenciar Categorias
          </button>
          <div className="flex items-center gap-3 px-3 py-1">
            <div className="w-7 h-7 rounded-full bg-slate-800 flex items-center justify-center text-xs font-bold text-slate-300">
              LM
            </div>
            <div className="text-[11px] leading-tight">
              <p className="font-semibold text-slate-300">Lino Mendes</p>
              <p className="text-slate-500">Desenvolvedor</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 flex flex-col min-w-0 bg-slate-950">
        {/* Top App Bar */}
        <header className="border-b border-slate-900 bg-slate-900/40 backdrop-blur-md px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 sticky top-0 z-30">
          <div className="space-y-1">
            <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
              {activeTab === 'BOARD' ? 'Quadro de Rotina Diária' : 'Métricas & Consistência'}
            </h2>
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Calendar className="w-3.5 h-3.5 text-blue-400" />
              <span>Segunda-feira, 30 de Novembro de 2026</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Botões de navegação para telas menores */}
            <div className="flex md:hidden rounded-lg bg-slate-900 p-0.5 border border-slate-800">
              <button
                onClick={() => setActiveTab('BOARD')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                  activeTab === 'BOARD' ? 'bg-blue-600 text-white' : 'text-slate-400'
                }`}
              >
                Quadro
              </button>
              <button
                onClick={() => setActiveTab('METRICS')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                  activeTab === 'METRICS' ? 'bg-emerald-600 text-white' : 'text-slate-400'
                }`}
              >
                Métricas
              </button>
            </div>

            <button
              onClick={handleResetHabits}
              disabled={isResettingHabits}
              title="Reiniciar todos os hábitos diários para A Fazer"
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-emerald-950/50 hover:bg-emerald-900/50 border border-emerald-500/30 text-emerald-300 text-xs font-medium transition cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${isResettingHabits ? 'animate-spin' : ''}`} />
              Novo Dia
            </button>
            <button
              onClick={() => setIsCategoryModalOpen(true)}
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 text-xs font-medium transition cursor-pointer"
            >
              <Tag className="w-3.5 h-3.5 text-slate-400" />
              Categorias
            </button>
            <button
              onClick={() => openCreateTaskModal('TODO')}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition cursor-pointer shadow-lg shadow-blue-500/10 border border-blue-500/20"
            >
              <Plus className="w-4 h-4" />
              Criar Tarefa
            </button>
          </div>
        </header>

        <div className="flex-1 p-6 space-y-5 overflow-y-auto max-w-[1600px] w-full mx-auto">
          {/* Alerta de Erros */}
          {errorMessage && (
            <div className="flex items-center justify-between bg-red-950/40 border border-red-500/30 text-red-200 px-4 py-3 rounded-xl text-xs">
              <div className="flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                <span>{errorMessage}</span>
              </div>
              <button
                onClick={() => setErrorMessage(null)}
                className="text-red-400 hover:text-red-300 p-0.5 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Banner de Sucesso */}
          {successMessage && (
            <div className="flex items-center justify-between bg-emerald-950/40 border border-emerald-500/30 text-emerald-200 px-4 py-3 rounded-xl text-xs">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{successMessage}</span>
              </div>
              <button
                onClick={() => setSuccessMessage(null)}
                className="text-emerald-400 hover:text-emerald-300 p-0.5 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {loading ? (
            <div className="flex flex-col items-center justify-center py-32 space-y-2">
              <div className="w-6 h-6 border-2 border-slate-500 border-t-blue-500 rounded-full animate-spin"></div>
              <p className="text-xs text-slate-500 font-medium">Carregando dados...</p>
            </div>
          ) : activeTab === 'METRICS' && metrics ? (
            /* ==================== ABA MÉTRICAS & STREAKS ==================== */
            <div className="space-y-6">
              {/* Cards Principais (KPIs) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-5 space-y-2">
                  <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
                    <span>Sequência Atual (Streak)</span>
                    <Flame className="w-4 h-4 text-red-400" />
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold text-white">
                      {metrics.globalCurrentStreak}
                    </span>
                    <span className="text-xs text-slate-400">
                      {metrics.globalCurrentStreak === 1 ? 'dia consecutivo' : 'dias consecutivos'}
                    </span>
                  </div>
                </div>

                <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-5 space-y-2">
                  <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
                    <span>Melhor Recorde</span>
                    <Trophy className="w-4 h-4 text-blue-400" />
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold text-white">
                      {metrics.globalBestStreak}
                    </span>
                    <span className="text-xs text-slate-400">
                      {metrics.globalBestStreak === 1 ? 'dia' : 'dias'}
                    </span>
                  </div>
                </div>

                <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-5 space-y-2">
                  <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
                    <span>Hábitos Concluídos Hoje</span>
                    <Target className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold text-white">
                      {metrics.todayCompletedCount}/{metrics.todayTotalHabits}
                    </span>
                    <span className="text-xs text-emerald-400 font-semibold">
                      ({todayCompletionPercent}%)
                    </span>
                  </div>
                </div>

                <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-5 space-y-2">
                  <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
                    <span>Check-ins (Últimos 7 dias)</span>
                    <TrendingUp className="w-4 h-4 text-blue-400" />
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold text-white">
                      {metrics.totalHabitsCompletedLast7Days}
                    </span>
                    <span className="text-xs text-slate-400">conclusões</span>
                  </div>
                </div>
              </div>

              {/* Grade Inferior: Desempenho por Categoria & Streaks por Hábito */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Progresso por Categoria */}
                <section className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-5 space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-slate-300">
                    Taxa de Conclusão por Categoria
                  </h3>

                  {metrics.categoryMetrics.length === 0 ? (
                    <p className="text-xs text-slate-500">Nenhuma categoria cadastrada.</p>
                  ) : (
                    <div className="space-y-4">
                      {metrics.categoryMetrics.map((cat) => (
                        <div key={cat.categoryId} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2">
                              <span
                                className="w-2.5 h-2.5 rounded-full"
                                style={{ backgroundColor: cat.color }}
                              />
                              <span className="font-semibold text-slate-200">
                                {cat.categoryName}
                              </span>
                            </div>
                            <span className="text-slate-400 font-medium">
                              {cat.completedTasks}/{cat.totalTasks} ({cat.completionRate}%)
                            </span>
                          </div>
                          <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800/60">
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{
                                width: `${cat.completionRate}%`,
                                backgroundColor: cat.color,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Consistência por Hábito Diário */}
                <section className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-5 space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-slate-300">
                    Consistência dos Hábitos Diários
                  </h3>

                  {metrics.habitStreaks.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      Marque tarefas como &ldquo;Hábito diário recorrente&rdquo; para acompanhar
                      sua sequência aqui.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {metrics.habitStreaks.map((habit) => (
                        <div
                          key={habit.taskId}
                          className="flex items-center justify-between bg-slate-950/80 border border-slate-800/60 rounded-lg px-4 py-3"
                        >
                          <div className="space-y-1 min-w-0 pr-3">
                            <div className="flex items-center gap-2">
                              <span
                                className="px-2 py-0.5 rounded text-[10px] font-bold uppercase"
                                style={{
                                  backgroundColor: `${habit.categoryColor}18`,
                                  color: habit.categoryColor,
                                }}
                              >
                                {habit.categoryName}
                              </span>
                              {habit.completedToday && (
                                <span className="text-[10px] text-emerald-400 font-semibold">
                                  ✓ Concluído hoje
                                </span>
                              )}
                            </div>
                            <p className="text-sm font-medium text-slate-200 truncate">
                              {habit.title}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 shrink-0">
                            <Flame
                              className={`w-4 h-4 ${
                                habit.currentStreak > 0 ? 'text-red-400' : 'text-slate-600'
                              }`}
                            />
                            <span className="text-xs font-bold text-white">
                              {habit.currentStreak}d
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </div>
          ) : (
            /* ==================== ABA QUADRO KANBAN ==================== */
            <>
              {/* Filtros de Categorias */}
              <div className="flex flex-wrap items-center gap-1.5">
                <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 mr-1.5 uppercase tracking-wider">
                  <Filter className="w-3 h-3" />
                  Filtrar
                </div>

                <button
                  onClick={() => setSelectedCategoryFilter(undefined)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                    selectedCategoryFilter === undefined
                      ? 'bg-slate-100 text-slate-950'
                      : 'bg-slate-900/60 border border-slate-800 text-slate-400 hover:text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  Todos ({tasks.length})
                </button>

                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() =>
                      setSelectedCategoryFilter(
                        selectedCategoryFilter === cat.id ? undefined : cat.id
                      )
                    }
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition cursor-pointer border ${
                      selectedCategoryFilter === cat.id
                        ? 'bg-slate-800 text-white border-slate-600'
                        : 'bg-slate-900/40 text-slate-300 border-slate-800/80 hover:border-slate-700/80 hover:bg-slate-900/65'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: cat.color }}
                    />
                    {cat.name}
                  </button>
                ))}
              </div>

              {/* 4 Colunas: Backlog, A Fazer, Em Andamento, Concluído */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 items-start">
                {COLUMNS.map((col) => {
                  const columnTasks = tasks.filter((t) => t.status === col.status);

                  return (
                    <section
                      key={col.status}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => handleDropOnColumn(col.status)}
                      className={`bg-slate-900/40 border ${col.borderColor} rounded-xl p-4 flex flex-col min-h-[560px] relative transition-colors duration-200`}
                    >
                      <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800/40">
                        <div className="flex items-center gap-2">
                          {col.icon}
                          <h3 className="font-semibold text-xs uppercase tracking-widest text-slate-300">
                            {col.title}
                          </h3>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${col.badgeBg}`}
                          >
                            {columnTasks.length}
                          </span>
                        </div>
                        <button
                          onClick={() => openCreateTaskModal(col.status)}
                          className="p-1 text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 rounded transition cursor-pointer"
                          title={`Adicionar em ${col.title}`}
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="space-y-3 flex-1">
                        {columnTasks.map((task) => {
                          const subtasks = task.subtasks || [];
                          const completedCount = subtasks.filter((s) => s.completed).length;

                          return (
                            <article
                              key={task.id}
                              draggable
                              onDragStart={() => setDraggedTaskId(task.id)}
                              className="group bg-slate-900 border border-slate-800/60 hover:border-slate-700/60 hover:shadow-lg rounded-xl p-4 shadow-sm transition-all cursor-grab active:cursor-grabbing hover:bg-slate-900/90 relative"
                            >
                              <div className="flex items-center justify-between gap-2 mb-2.5">
                                <span
                                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider"
                                  style={{
                                    backgroundColor: `${task.category.color}14`,
                                    color: task.category.color,
                                    border: `1px solid ${task.category.color}25`,
                                  }}
                                >
                                  {task.category.name}
                                </span>

                                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition duration-150">
                                  <button
                                    onClick={() => openEditTaskModal(task)}
                                    className="p-1 text-slate-400 hover:text-blue-400 rounded cursor-pointer"
                                    title="Editar tarefa"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteTask(task.id)}
                                    className="p-1 text-slate-400 hover:text-red-400 rounded cursor-pointer"
                                    title="Excluir tarefa"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>

                              <div className="flex gap-2">
                                <div className="text-slate-600 mt-0.5 shrink-0 select-none">
                                  <GripVertical className="w-3.5 h-3.5 text-slate-500/40 group-hover:text-slate-400/60 transition" />
                                </div>
                                <div className="space-y-1 w-full">
                                  <h4 className="font-semibold text-slate-100 text-sm leading-snug tracking-tight">
                                    {task.title}
                                  </h4>
                                  {task.description && (
                                    <p className="text-xs text-slate-400 font-normal leading-relaxed line-clamp-2">
                                      {task.description}
                                    </p>
                                  )}
                                </div>
                              </div>

                              {/* Checklist de Subtarefas */}
                              <div className="mt-3.5 pt-2.5 border-t border-slate-800/50 space-y-2">
                                {subtasks.length > 0 && (
                                  <div className="flex items-center justify-between text-[10px] text-slate-500 font-medium">
                                    <span>Subtarefas</span>
                                    <span
                                      className={
                                        completedCount === subtasks.length
                                          ? 'text-emerald-400 font-bold'
                                          : ''
                                      }
                                    >
                                      {completedCount}/{subtasks.length}
                                    </span>
                                  </div>
                                )}

                                {subtasks.length > 0 && (
                                  <ul className="space-y-1.5">
                                    {subtasks.map((sub) => (
                                      <li
                                        key={sub.id}
                                        className="group/sub flex items-center justify-between gap-2 text-xs"
                                      >
                                        <button
                                          type="button"
                                          onClick={() => handleToggleSubtask(task.id, sub.id)}
                                          className="flex items-center gap-2 text-left flex-1 min-w-0 cursor-pointer"
                                        >
                                          <span
                                            className={`w-3.5 h-3.5 rounded-full flex items-center justify-center shrink-0 border transition ${
                                              sub.completed
                                                ? 'bg-emerald-500 border-emerald-500 text-slate-950'
                                                : 'border-slate-600 hover:border-blue-400 bg-slate-950'
                                            }`}
                                          >
                                            {sub.completed && (
                                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                                            )}
                                          </span>
                                          <span
                                            className={`truncate transition ${
                                              sub.completed
                                                ? 'line-through text-slate-500'
                                                : 'text-slate-300 hover:text-white'
                                            }`}
                                          >
                                            {sub.title}
                                          </span>
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() => handleDeleteSubtask(task.id, sub.id)}
                                          className="opacity-0 group-hover/sub:opacity-100 text-slate-600 hover:text-red-400 p-0.5 cursor-pointer transition"
                                          title="Remover subtarefa"
                                        >
                                          <X className="w-3 h-3" />
                                        </button>
                                      </li>
                                    ))}
                                  </ul>
                                )}

                                <form
                                  onSubmit={(e) => handleAddSubtask(e, task.id)}
                                  className="flex items-center gap-1.5 pt-0.5"
                                >
                                  <span className="w-1.5 h-1.5 rounded-full bg-slate-700 shrink-0 ml-1" />
                                  <input
                                    type="text"
                                    value={newSubtaskTitles[task.id] || ''}
                                    onChange={(e) =>
                                      setNewSubtaskTitles((prev) => ({
                                        ...prev,
                                        [task.id]: e.target.value,
                                      }))
                                    }
                                    placeholder="Adicionar subtarefa..."
                                    className="w-full bg-transparent text-[11px] text-slate-300 placeholder:text-slate-600 focus:outline-none py-0.5"
                                  />
                                </form>
                              </div>

                              {task.dailyHabit && (
                                <div className="mt-3 pt-2.5 border-t border-slate-800/40 flex items-center justify-between text-[10px] text-indigo-400 font-semibold tracking-wide uppercase">
                                  <div className="flex items-center gap-1.5">
                                    <Repeat className="w-3 h-3 text-indigo-400/80" />
                                    <span>Hábito Diário</span>
                                  </div>
                                  {task.completedAt && (
                                    <span className="text-[9px] text-emerald-400/70 border border-emerald-500/20 px-1.5 py-0.2 rounded bg-emerald-950/20">
                                      Feito hoje
                                    </span>
                                  )}
                                </div>
                              )}
                            </article>
                          );
                        })}

                        {columnTasks.length === 0 && (
                          <div className="h-32 border-2 border-dashed border-slate-800/20 rounded-xl flex items-center justify-center text-[11px] text-slate-600 font-medium">
                            Solte um cartão aqui
                          </div>
                        )}
                      </div>
                    </section>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </main>

      {/* Modal: Criar / Editar Tarefa */}
      {isTaskModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800/60 rounded-xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-1">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                {editingTask ? 'Editar Tarefa' : 'Nova Tarefa / Ideia'}
              </h3>
              <button
                onClick={() => setIsTaskModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer p-0.5 rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTask} className="space-y-4">
              <div>
                <label className="block text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-1.5">
                  Título *
                </label>
                <input
                  type="text"
                  required
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                  placeholder="Ex: Estudar 30 min de listening em inglês"
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800/60 text-sm focus:outline-none focus:border-blue-500/80 transition text-slate-100 placeholder:text-slate-600 font-medium"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-1.5">
                  Descrição
                </label>
                <textarea
                  rows={3}
                  value={taskForm.description ?? ''}
                  onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                  placeholder="Detalhes, links ou metas específicas..."
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800/60 text-sm focus:outline-none focus:border-blue-500/80 transition text-slate-100 placeholder:text-slate-600 leading-relaxed font-normal"
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-1.5">
                    Categoria *
                  </label>
                  <select
                    value={taskForm.categoryId}
                    onChange={(e) =>
                      setTaskForm({ ...taskForm, categoryId: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800/60 text-sm focus:outline-none focus:border-blue-500/80 transition text-slate-300 font-semibold cursor-pointer"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-1.5">
                    Coluna
                  </label>
                  <select
                    value={taskForm.status}
                    onChange={(e) =>
                      setTaskForm({ ...taskForm, status: e.target.value as TaskStatus })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800/60 text-sm focus:outline-none focus:border-blue-500/80 transition text-slate-300 font-semibold cursor-pointer"
                  >
                    <option value="BACKLOG">Backlog (Ideias)</option>
                    <option value="TODO">A Fazer</option>
                    <option value="IN_PROGRESS">Em Andamento</option>
                    <option value="DONE">Concluído</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer pt-1 hover:text-white select-none">
                <input
                  type="checkbox"
                  checked={taskForm.dailyHabit}
                  onChange={(e) => setTaskForm({ ...taskForm, dailyHabit: e.target.checked })}
                  className="rounded border-slate-800 bg-slate-950 text-blue-600 focus:ring-0 w-4 h-4"
                />
                <span className="font-medium text-slate-300">
                  Marcar como hábito diário recorrente
                </span>
              </label>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-800/60">
                <button
                  type="button"
                  onClick={() => setIsTaskModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-400 hover:text-white cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition cursor-pointer shadow-lg shadow-blue-500/10 border border-blue-500/20"
                >
                  Salvar Tarefa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Gerenciar Categorias */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800/60 rounded-xl w-full max-w-md p-6 space-y-4.5 shadow-2xl">
            <div className="flex items-center justify-between pb-1">
              <h3 className="text-base font-bold text-white">Gerenciar Categorias</h3>
              <button
                onClick={() => setIsCategoryModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer p-0.5 rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCategory} className="space-y-4">
              <div>
                <label className="block text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-1.5">
                  Nome da Categoria
                </label>
                <input
                  type="text"
                  required
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="Ex: Inglês, Saúde, Treino..."
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800/60 text-sm focus:outline-none focus:border-blue-500/80 transition text-slate-100 placeholder:text-slate-600 font-medium"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-2">
                  Selecione uma Cor
                </label>
                <div className="flex items-center gap-3">
                  {PRESET_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setNewCategoryColor(color)}
                      className={`w-7 h-7 rounded-full cursor-pointer transition ${
                        newCategoryColor === color
                          ? 'ring-2 ring-white scale-110 shadow-lg'
                          : 'opacity-60 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition cursor-pointer shadow-lg shadow-blue-500/10 border border-blue-500/20"
              >
                Adicionar Categoria
              </button>
            </form>

            <div className="border-t border-slate-800/60 pt-4 space-y-2.5">
              <p className="text-[10px] uppercase font-bold tracking-widest text-slate-400">
                Categorias Cadastradas
              </p>
              <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between bg-slate-950 px-3.5 py-2.5 rounded-lg border border-slate-800/40"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span className="text-sm font-semibold text-slate-200">{cat.name}</span>
                    </div>
                    <button
                      onClick={() => handleDeleteCategory(cat.id)}
                      className="text-slate-500 hover:text-red-400 p-1 cursor-pointer transition"
                      title="Excluir categoria"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;