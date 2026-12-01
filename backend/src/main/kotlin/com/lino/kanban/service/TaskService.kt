package com.lino.kanban.service

import com.lino.kanban.dto.*
import com.lino.kanban.model.HabitLog
import com.lino.kanban.model.Subtask
import com.lino.kanban.model.Task
import com.lino.kanban.model.TaskStatus
import com.lino.kanban.repository.CategoryRepository
import com.lino.kanban.repository.HabitLogRepository
import com.lino.kanban.repository.SubtaskRepository
import com.lino.kanban.repository.TaskRepository
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.server.ResponseStatusException
import java.time.LocalDate
import java.time.LocalDateTime

@Service
class TaskService(
    private val taskRepository: TaskRepository,
    private val categoryRepository: CategoryRepository,
    private val subtaskRepository: SubtaskRepository,
    private val habitLogRepository: HabitLogRepository
) {
    fun findAll(categoryId: Long?): List<Task> {
        return if (categoryId != null) {
            taskRepository.findByCategoryId(categoryId)
        } else {
            taskRepository.findAll()
        }
    }

    @Transactional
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
        val saved = taskRepository.save(task)
        syncHabitLog(saved, request.status)
        return saved
    }

    @Transactional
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

        val saved = taskRepository.save(task)
        syncHabitLog(saved, request.status)
        return saved
    }

    @Transactional
    fun moveStatus(id: Long, newStatus: TaskStatus): Task {
        val task = taskRepository.findById(id)
            .orElseThrow { ResponseStatusException(HttpStatus.NOT_FOUND, "Tarefa não encontrada.") }

        updateStatusTimestamp(task, newStatus)
        val saved = taskRepository.save(task)
        syncHabitLog(saved, newStatus)
        return saved
    }

    @Transactional
    fun resetDailyHabits(): ResetHabitsResponse {
        val habitsToReset = taskRepository.findByDailyHabitTrueAndStatusIn(
            listOf(TaskStatus.IN_PROGRESS, TaskStatus.DONE)
        )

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

    @Transactional
    fun delete(id: Long) {
        if (!taskRepository.existsById(id)) {
            throw ResponseStatusException(HttpStatus.NOT_FOUND, "Tarefa não encontrada.")
        }
        habitLogRepository.deleteByTaskId(id)
        taskRepository.deleteById(id)
    }

    // --- Subtarefas ---
    fun addSubtask(taskId: Long, request: SubtaskRequest): Subtask {
        val task = taskRepository.findById(taskId)
            .orElseThrow { ResponseStatusException(HttpStatus.NOT_FOUND, "Tarefa não encontrada.") }

        val subtask = Subtask(
            title = request.title.trim(),
            task = task
        )
        return subtaskRepository.save(subtask)
    }

    @Transactional
    fun toggleSubtask(subtaskId: Long): Task {
        val subtask = subtaskRepository.findById(subtaskId)
            .orElseThrow { ResponseStatusException(HttpStatus.NOT_FOUND, "Subtarefa não encontrada.") }

        subtask.completed = !subtask.completed
        subtaskRepository.save(subtask)

        val task = subtask.task
        val allCompleted = task.subtasks.isNotEmpty() && task.subtasks.all { it.completed }

        if (task.status == TaskStatus.IN_PROGRESS && allCompleted) {
            updateStatusTimestamp(task, TaskStatus.DONE)
            val saved = taskRepository.save(task)
            syncHabitLog(saved, TaskStatus.DONE)
            return saved
        }

        return task
    }

    fun deleteSubtask(subtaskId: Long) {
        if (!subtaskRepository.existsById(subtaskId)) {
            throw ResponseStatusException(HttpStatus.NOT_FOUND, "Subtarefa não encontrada.")
        }
        subtaskRepository.deleteById(subtaskId)
    }

    // --- Métricas & Streaks ---
    fun getMetrics(): MetricsResponse {
        val allTasks = taskRepository.findAll()
        val categories = categoryRepository.findAll()
        val today = LocalDate.now()

        // Garante que hábitos já marcados como DONE hoje tenham log registrado
        allTasks.filter { it.dailyHabit && it.status == TaskStatus.DONE }.forEach { task ->
            val taskId = task.id
            if (taskId != null && !habitLogRepository.existsByTaskIdAndCompletedDate(taskId, today)) {
                habitLogRepository.save(HabitLog(task = task, completedDate = today))
            }
        }

        val allDatesDesc = habitLogRepository.findAllDistinctDatesDesc()
        val globalCurrentStreak = calculateCurrentStreak(allDatesDesc, today)
        val globalBestStreak = calculateBestStreak(allDatesDesc)
        val last7DaysCount = habitLogRepository.countByCompletedDateGreaterThanEqual(today.minusDays(6))

        val activeHabits = allTasks.filter { it.dailyHabit && it.status != TaskStatus.BACKLOG }
        val todayCompleted = activeHabits.count { it.status == TaskStatus.DONE }

        val categoryMetrics = categories.map { cat ->
            val catTasks = allTasks.filter { it.category.id == cat.id && it.status != TaskStatus.BACKLOG }
            val doneCount = catTasks.count { it.status == TaskStatus.DONE }
            val rate = if (catTasks.isEmpty()) 0 else ((doneCount * 100.0) / catTasks.size).toInt()
            CategoryMetricDto(
                categoryId = cat.id ?: 0L,
                categoryName = cat.name,
                color = cat.color,
                totalTasks = catTasks.size,
                completedTasks = doneCount,
                completionRate = rate
            )
        }

        val habitStreaks = activeHabits.map { habit ->
            val hId = habit.id ?: 0L
            val dates = habitLogRepository.findDistinctDatesByTaskIdDesc(hId)
            HabitStreakDto(
                taskId = hId,
                title = habit.title,
                categoryName = habit.category.name,
                categoryColor = habit.category.color,
                currentStreak = calculateCurrentStreak(dates, today),
                completedToday = habit.status == TaskStatus.DONE
            )
        }.sortedByDescending { it.currentStreak }

        return MetricsResponse(
            globalCurrentStreak = globalCurrentStreak,
            globalBestStreak = globalBestStreak,
            totalHabitsCompletedLast7Days = last7DaysCount,
            todayCompletedCount = todayCompleted,
            todayTotalHabits = activeHabits.size,
            categoryMetrics = categoryMetrics,
            habitStreaks = habitStreaks
        )
    }

    private fun syncHabitLog(task: Task, status: TaskStatus) {
        val taskId = task.id ?: return
        if (!task.dailyHabit) return

        val today = LocalDate.now()
        if (status == TaskStatus.DONE) {
            if (!habitLogRepository.existsByTaskIdAndCompletedDate(taskId, today)) {
                habitLogRepository.save(HabitLog(task = task, completedDate = today))
            }
        } else {
            habitLogRepository.deleteByTaskIdAndCompletedDate(taskId, today)
        }
    }

    private fun calculateCurrentStreak(datesDesc: List<LocalDate>, today: LocalDate): Int {
        if (datesDesc.isEmpty()) return 0
        var expectedDate = if (datesDesc.first() == today) today else today.minusDays(1)
        if (datesDesc.first() != expectedDate) return 0

        var streak = 0
        for (date in datesDesc) {
            if (date == expectedDate) {
                streak++
                expectedDate = expectedDate.minusDays(1)
            } else if (date.isBefore(expectedDate)) {
                break
            }
        }
        return streak
    }

    private fun calculateBestStreak(datesDesc: List<LocalDate>): Int {
        if (datesDesc.isEmpty()) return 0
        val asc = datesDesc.sorted()
        var best = 1
        var current = 1
        for (i in 1 until asc.size) {
            if (asc[i] == asc[i - 1].plusDays(1)) {
                current++
                if (current > best) best = current
            } else {
                current = 1
            }
        }
        return best
    }

    private fun updateStatusTimestamp(task: Task, newStatus: TaskStatus) {
        task.status = newStatus
        task.completedAt = if (newStatus == TaskStatus.DONE) {
            task.completedAt ?: LocalDateTime.now()
        } else {
            null
        }
    }
}