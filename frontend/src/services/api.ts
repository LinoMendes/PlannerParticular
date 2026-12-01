import type { Category, CategoryRequest, MetricsResponse, Subtask, Task, TaskRequest, TaskStatus } from '../types/kanban';

const API_BASE_URL = 'http://localhost:8080/api';

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(errorData?.message || `Erro HTTP: ${response.status}`);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return response.json();
}

export const kanbanApi = {
  // Categorias
  getCategories: () =>
    fetch(`${API_BASE_URL}/categories`).then((res) => handleResponse<Category[]>(res)),

  createCategory: (data: CategoryRequest) =>
    fetch(`${API_BASE_URL}/categories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then((res) => handleResponse<Category>(res)),

  deleteCategory: (id: number) =>
    fetch(`${API_BASE_URL}/categories/${id}`, {
      method: 'DELETE',
    }).then((res) => handleResponse<void>(res)),

  // Tarefas
  getTasks: (categoryId?: number) => {
    const url = categoryId
      ? `${API_BASE_URL}/tasks?categoryId=${categoryId}`
      : `${API_BASE_URL}/tasks`;
    return fetch(url).then((res) => handleResponse<Task[]>(res));
  },

  createTask: (data: TaskRequest) =>
    fetch(`${API_BASE_URL}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then((res) => handleResponse<Task>(res)),

  updateTask: (id: number, data: TaskRequest) =>
    fetch(`${API_BASE_URL}/tasks/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then((res) => handleResponse<Task>(res)),

  moveTask: (id: number, status: TaskStatus) =>
    fetch(`${API_BASE_URL}/tasks/${id}/move`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    }).then((res) => handleResponse<Task>(res)),

  deleteTask: (id: number) =>
    fetch(`${API_BASE_URL}/tasks/${id}`, {
      method: 'DELETE',
    }).then((res) => handleResponse<void>(res)),

  // Subtarefas
  addSubtask: (taskId: number, title: string) =>
    fetch(`${API_BASE_URL}/tasks/${taskId}/subtasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title }),
    }).then((res) => handleResponse<Subtask>(res)),

 toggleSubtask: (subtaskId: number) =>
    fetch(`${API_BASE_URL}/tasks/subtasks/${subtaskId}/toggle`, {
      method: 'PATCH',
    }).then((res) => handleResponse<Task>(res)),

  deleteSubtask: (subtaskId: number) =>
    fetch(`${API_BASE_URL}/tasks/subtasks/${subtaskId}`, {
      method: 'DELETE',
    }).then((res) => handleResponse<void>(res)),

  resetDailyHabits: () =>
    fetch(`${API_BASE_URL}/tasks/reset-habits`, {
      method: 'PATCH',
    }).then((res) => handleResponse<{ resetCount: number; message: string }>(res)),
  
  getMetrics: () =>
    fetch(`${API_BASE_URL}/tasks/metrics`).then((res) => handleResponse<MetricsResponse>(res)),
    
};