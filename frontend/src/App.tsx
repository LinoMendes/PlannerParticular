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
} from 'lucide-react';
import { kanbanApi } from './services/api';
import type { Category, Task, TaskRequest, TaskStatus } from './types/kanban';

const COLUMNS: { status: TaskStatus; title: string; icon: React.ReactNode; borderColor: string }[] = [
  {
    status: 'TODO',
    title: 'A Fazer',
    icon: <Circle className="w-4 h-4 text-slate-400" />,
    borderColor: 'border-slate-700',
  },
  {
    status: 'IN_PROGRESS',
    title: 'Em Andamento',
    icon: <Clock className="w-4 h-4 text-amber-400" />,
    borderColor: 'border-amber-500/40',
  },
  {
    status: 'DONE',
    title: 'Concluído',
    icon: <CheckCircle2 className="w-4 h-4 text-emerald-400" />,
    borderColor: 'border-emerald-500/40',
  },
];

const PRESET_COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

export function App() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<number | undefined>(undefined);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Estado do Drag and Drop
  const [draggedTaskId, setDraggedTaskId] = useState<number | null>(null);

  // Estado do Modal de Tarefa (Criar / Editar)
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [taskForm, setTaskForm] = useState<TaskRequest>({
    title: '',
    description: '',
    categoryId: 0,
    status: 'TODO',
    dailyHabit: false,
  });

  // Estado do Modal de Nova Categoria
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryColor, setNewCategoryColor] = useState(PRESET_COLORS[0]);

  const loadData = async () => {
    try {
      setLoading(true);
      setErrorMessage(null);
      const [cats, tks] = await Promise.all([
        kanbanApi.getCategories(),
        kanbanApi.getTasks(selectedCategoryFilter),
      ]);
      setCategories(cats);
      setTasks(tks);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Erro ao conectar com o servidor.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedCategoryFilter]);

  // --- Handlers de Categoria ---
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

  // --- Handlers de Tarefa ---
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
      setTasks((prev) => prev.filter((t) => t.id !== id));
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Erro ao excluir tarefa.');
    }
  };

  // --- Drag and Drop ---
  const handleDropOnColumn = async (targetStatus: TaskStatus) => {
    if (draggedTaskId === null) return;
    const task = tasks.find((t) => t.id === draggedTaskId);
    setDraggedTaskId(null);

    if (!task || task.status === targetStatus) return;

    // Atualização otimista na UI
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

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Cabeçalho */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Kanban de Rotina Diária
            </h1>
            <p className="text-sm text-slate-400">
              Gerencie suas metas, estudos e hábitos com persistência em PostgreSQL
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsCategoryModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium transition cursor-pointer"
            >
              <Tag className="w-4 h-4" />
              Categorias
            </button>
            <button
              onClick={() => openCreateTaskModal('TODO')}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition cursor-pointer shadow-lg shadow-blue-600/20"
            >
              <Plus className="w-4 h-4" />
              Nova Tarefa
            </button>
          </div>
        </header>

        {/* Barra de Alerta de Erros (vinda do GlobalExceptionHandler) */}
        {errorMessage && (
          <div className="flex items-center justify-between bg-red-950/70 border border-red-500/50 text-red-200 px-4 py-3 rounded-lg text-sm">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button onClick={() => setErrorMessage(null)} className="text-red-300 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Filtros por Categoria */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setSelectedCategoryFilter(undefined)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
              selectedCategoryFilter === undefined
                ? 'bg-white text-slate-900'
                : 'bg-slate-900 text-slate-400 hover:bg-slate-800'
            }`}
          >
            Todas ({tasks.length})
          </button>

          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() =>
                setSelectedCategoryFilter(selectedCategoryFilter === cat.id ? undefined : cat.id)
              }
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition cursor-pointer border ${
                selectedCategoryFilter === cat.id
                  ? 'bg-slate-800 text-white border-slate-500'
                  : 'bg-slate-900/70 text-slate-300 border-slate-800 hover:border-slate-700'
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

        {/* Colunas do Quadro Kanban */}
        {loading ? (
          <div className="text-center py-20 text-slate-500">Carregando quadro...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {COLUMNS.map((col) => {
              const columnTasks = tasks.filter((t) => t.status === col.status);

              return (
                <section
                  key={col.status}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDropOnColumn(col.status)}
                  className={`bg-slate-900/60 border ${col.borderColor} rounded-xl p-4 flex flex-col min-h-[520px]`}
                >
                  {/* Título da Coluna */}
                  <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800/80">
                    <div className="flex items-center gap-2">
                      {col.icon}
                      <h2 className="font-semibold text-sm uppercase tracking-wider text-slate-200">
                        {col.title}
                      </h2>
                      <span className="ml-1 px-2 py-0.5 text-xs rounded-full bg-slate-800 text-slate-400">
                        {columnTasks.length}
                      </span>
                    </div>
                    <button
                      onClick={() => openCreateTaskModal(col.status)}
                      title="Adicionar nesta coluna"
                      className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Lista de Cartões */}
                  <div className="space-y-3 flex-1">
                    {columnTasks.map((task) => (
                      <article
                        key={task.id}
                        draggable
                        onDragStart={() => setDraggedTaskId(task.id)}
                        className="group bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-lg p-3.5 shadow-sm transition cursor-grab active:cursor-grabbing"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span
                            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium"
                            style={{
                              backgroundColor: `${task.category.color}20`,
                              color: task.category.color,
                            }}
                          >
                            {task.category.name}
                          </span>

                          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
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

                        <div className="mt-2 flex items-start gap-1.5">
                          <GripVertical className="w-4 h-4 text-slate-600 mt-0.5 shrink-0" />
                          <div>
                            <h3 className="font-medium text-slate-100 text-sm leading-snug">
                              {task.title}
                            </h3>
                            {task.description && (
                              <p className="mt-1 text-xs text-slate-400 line-clamp-2">
                                {task.description}
                              </p>
                            )}
                          </div>
                        </div>

                        {task.dailyHabit && (
                          <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-center gap-1.5 text-[11px] text-indigo-400">
                            <Repeat className="w-3 h-3" />
                            <span>Hábito diário</span>
                          </div>
                        )}
                      </article>
                    ))}

                    {columnTasks.length === 0 && (
                      <div className="h-32 border-2 border-dashed border-slate-800/70 rounded-lg flex items-center justify-center text-xs text-slate-600">
                        Arraste um cartão para cá
                      </div>
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal: Criar / Editar Tarefa */}
      {isTaskModalOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">
                {editingTask ? 'Editar Tarefa' : 'Nova Tarefa'}
              </h3>
              <button
                onClick={() => setIsTaskModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTask} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Título *</label>
                <input
                  type="text"
                  required
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                  placeholder="Ex: Estudar 30 min de listening em inglês"
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Descrição</label>
                <textarea
                  rows={3}
                  value={taskForm.description ?? ''}
                  onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                  placeholder="Detalhes, links ou metas específicas..."
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Categoria *</label>
                  <select
                    value={taskForm.categoryId}
                    onChange={(e) =>
                      setTaskForm({ ...taskForm, categoryId: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm focus:outline-none focus:border-blue-500"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Coluna</label>
                  <select
                    value={taskForm.status}
                    onChange={(e) =>
                      setTaskForm({ ...taskForm, status: e.target.value as TaskStatus })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm focus:outline-none focus:border-blue-500"
                  >
                    <option value="TODO">A Fazer</option>
                    <option value="IN_PROGRESS">Em Andamento</option>
                    <option value="DONE">Concluído</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={taskForm.dailyHabit}
                  onChange={(e) => setTaskForm({ ...taskForm, dailyHabit: e.target.checked })}
                  className="rounded border-slate-700 bg-slate-950 text-blue-600"
                />
                <span>Marcar como hábito diário recorrente</span>
              </label>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsTaskModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-sm text-slate-400 hover:text-white cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium cursor-pointer"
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
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-md p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Gerenciar Categorias</h3>
              <button
                onClick={() => setIsCategoryModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCategory} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Nova Categoria
                </label>
                <input
                  type="text"
                  required
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="Ex: Inglês, Saúde, Treino..."
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Cor</label>
                <div className="flex items-center gap-2">
                  {PRESET_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setNewCategoryColor(color)}
                      className={`w-7 h-7 rounded-full cursor-pointer transition ${
                        newCategoryColor === color ? 'ring-2 ring-white scale-110' : 'opacity-70'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium cursor-pointer"
              >
                Adicionar Categoria
              </button>
            </form>

            <div className="border-t border-slate-800 pt-4 space-y-2 max-h-48 overflow-y-auto">
              <p className="text-xs font-medium text-slate-400">Categorias Cadastradas</p>
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="flex items-center justify-between bg-slate-950 px-3 py-2 rounded-lg border border-slate-800/80"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="text-sm">{cat.name}</span>
                  </div>
                  <button
                    onClick={() => handleDeleteCategory(cat.id)}
                    className="text-slate-500 hover:text-red-400 p-1 cursor-pointer"
                    title="Excluir categoria"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;