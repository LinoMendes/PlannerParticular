package com.lino.kanban.dto

import com.lino.kanban.model.TaskStatus
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Size

data class CategoryRequest(
    @field:NotBlank(message = "O nome da categoria é obrigatório")
    @field:Size(max = 60, message = "Máximo de 60 caracteres")
    val name: String,

    @field:NotBlank(message = "A cor é obrigatória")
    val color: String = "#3B82F6"
)

data class TaskRequest(
    @field:NotBlank(message = "O título da tarefa é obrigatório")
    @field:Size(max = 150, message = "Máximo de 150 caracteres")
    val title: String,

    val description: String? = null,

    @field:NotNull(message = "A categoria é obrigatória")
    val categoryId: Long,

    val status: TaskStatus = TaskStatus.TODO,

    val dailyHabit: Boolean = false
)

data class MoveTaskRequest(
    @field:NotNull(message = "O novo status é obrigatório")
    val status: TaskStatus
)

data class ErrorResponse(
    val status: Int,
    val message: String,
    val errors: Map<String, String>? = null
)

data class SubtaskRequest(
    @field:NotBlank(message = "O título da subtarefa é obrigatório")
    @field:Size(max = 150, message = "Máximo de 150 caracteres")
    val title: String
)

data class ResetHabitsResponse(
    val resetCount: Int,
    val message: String
)

data class CategoryMetricDto(
    val categoryId: Long,
    val categoryName: String,
    val color: String,
    val totalTasks: Int,
    val completedTasks: Int,
    val completionRate: Int
)

data class HabitStreakDto(
    val taskId: Long,
    val title: String,
    val categoryName: String,
    val categoryColor: String,
    val currentStreak: Int,
    val completedToday: Boolean
)

data class MetricsResponse(
    val globalCurrentStreak: Int,
    val globalBestStreak: Int,
    val totalHabitsCompletedLast7Days: Long,
    val todayCompletedCount: Int,
    val todayTotalHabits: Int,
    val categoryMetrics: List<CategoryMetricDto>,
    val habitStreaks: List<HabitStreakDto>
)