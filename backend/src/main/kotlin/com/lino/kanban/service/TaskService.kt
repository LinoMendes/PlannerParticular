package com.lino.kanban.service

import com.lino.kanban.dto.SubtaskRequest
import com.lino.kanban.dto.TaskRequest
import com.lino.kanban.model.Subtask
import com.lino.kanban.model.Task
import com.lino.kanban.model.TaskStatus
import com.lino.kanban.repository.CategoryRepository
import com.lino.kanban.repository.SubtaskRepository
import com.lino.kanban.repository.TaskRepository
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.web.server.ResponseStatusException
import java.time.LocalDateTime
import com.lino.kanban.dto.ResetHabitsResponse
import org.springframework.transaction.annotation.Transactional

@Service
class TaskService(
    private val taskRepository: TaskRepository,
    private val categoryRepository: CategoryRepository,
    private val subtaskRepository: SubtaskRepository
) {
    fun findAll(categoryId: Long?): List<Task> {
        return if (categoryId != null) {
            taskRepository.findByCategoryId(categoryId)
        } else {
            taskRepository.findAll()
        }
    }

    fun create(request: TaskRequest): Task {
        val category = categoryRepository.findById(request.categoryId)
            .orElseThrow { ResponseStatusException(HttpStatus.NOT_FOUND, "Categoria não encontrada.") }

        val task = Task(
            title = request.title.trim(),
            description = request.description?.trim(),
            category = category,
            status = request.status,
            dailyHabit = request.dailyHabit,
            completedAt = if (request.status == TaskStatus.DONE) LocalDateTime.now() else null
        )
        return taskRepository.save(task)
    }

    fun update(id: Long, request: TaskRequest): Task {
        val task = taskRepository.findById(id)
            .orElseThrow { ResponseStatusException(HttpStatus.NOT_FOUND, "Tarefa não encontrada.") }

        val category = categoryRepository.findById(request.categoryId)
            .orElseThrow { ResponseStatusException(HttpStatus.NOT_FOUND, "Categoria não encontrada.") }

        task.title = request.title.trim()
        task.description = request.description?.trim()
        task.category = category
        task.dailyHabit = request.dailyHabit
        updateStatusTimestamp(task, request.status)

        return taskRepository.save(task)
    }

    fun moveStatus(id: Long, newStatus: TaskStatus): Task {
        val task = taskRepository.findById(id)
            .orElseThrow { ResponseStatusException(HttpStatus.NOT_FOUND, "Tarefa não encontrada.") }

        updateStatusTimestamp(task, newStatus)
        return taskRepository.save(task)
    }

    fun delete(id: Long) {
        if (!taskRepository.existsById(id)) {
            throw ResponseStatusException(HttpStatus.NOT_FOUND, "Tarefa não encontrada.")
        }
        taskRepository.deleteById(id)
    }

    // --- Métodos de Subtarefas ---
    fun addSubtask(taskId: Long, request: SubtaskRequest): Subtask {
        val task = taskRepository.findById(taskId)
            .orElseThrow { ResponseStatusException(HttpStatus.NOT_FOUND, "Tarefa não encontrada.") }

        val subtask = Subtask(
            title = request.title.trim(),
            task = task
        )
        return subtaskRepository.save(subtask)
    }

    fun toggleSubtask(subtaskId: Long): Task {
        val subtask = subtaskRepository.findById(subtaskId)
            .orElseThrow { ResponseStatusException(HttpStatus.NOT_FOUND, "Subtarefa não encontrada.") }

        subtask.completed = !subtask.completed
        subtaskRepository.save(subtask)

        val task = subtask.task
        val allCompleted = task.subtasks.isNotEmpty() && task.subtasks.all { it.completed }

        if (task.status == TaskStatus.IN_PROGRESS && allCompleted) {
            updateStatusTimestamp(task, TaskStatus.DONE)
            return taskRepository.save(task)
        }

        return task
    }

    fun deleteSubtask(subtaskId: Long) {
        if (!subtaskRepository.existsById(subtaskId)) {
            throw ResponseStatusException(HttpStatus.NOT_FOUND, "Subtarefa não encontrada.")
        }
        subtaskRepository.deleteById(subtaskId)
    }

    private fun updateStatusTimestamp(task: Task, newStatus: TaskStatus) {
        task.status = newStatus
        task.completedAt = if (newStatus == TaskStatus.DONE) {
            task.completedAt ?: LocalDateTime.now()
        } else {
            null
        }
    }

    @Transactional
    fun resetDailyHabits(): ResetHabitsResponse {
        val habitsToReset = taskRepository.findByDailyHabitTrueAndStatusNot(TaskStatus.TODO)

        habitsToReset.forEach { task ->
            updateStatusTimestamp(task, TaskStatus.TODO)
            task.subtasks.forEach { subtask ->
                subtask.completed = false
            }
        }

        if (habitsToReset.isNotEmpty()) {
            taskRepository.saveAll(habitsToReset)
        }

        val count = habitsToReset.size
        val message = when (count) {
            0 -> "Nenhum hábito diário em andamento ou concluído para reiniciar."
            1 -> "1 hábito diário foi reiniciado para A Fazer."
            else -> "$count hábitos diários foram reiniciados para A Fazer."
        }

        return ResetHabitsResponse(resetCount = count, message = message)
    }
}