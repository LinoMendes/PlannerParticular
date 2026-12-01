package com.lino.kanban.repository

import com.lino.kanban.model.Task
import com.lino.kanban.model.TaskStatus
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.stereotype.Repository

@Repository
interface TaskRepository : JpaRepository<Task, Long> {
    fun findByCategoryId(categoryId: Long): List<Task>
    fun findByStatus(status: TaskStatus): List<Task>
    fun existsByCategoryId(categoryId: Long): Boolean
    fun findByDailyHabitTrueAndStatusNot(status: TaskStatus): List<Task>
    fun findByDailyHabitTrueAndStatusIn(statuses: List<TaskStatus>): List<Task>
}