package com.lino.kanban.repository

import com.lino.kanban.model.HabitLog
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.stereotype.Repository
import java.time.LocalDate

@Repository
interface HabitLogRepository : JpaRepository<HabitLog, Long> {
    fun existsByTaskIdAndCompletedDate(taskId: Long, completedDate: LocalDate): Boolean
    fun deleteByTaskIdAndCompletedDate(taskId: Long, completedDate: LocalDate)
    fun deleteByTaskId(taskId: Long)

    @Query("SELECT DISTINCT h.completedDate FROM HabitLog h ORDER BY h.completedDate DESC")
    fun findAllDistinctDatesDesc(): List<LocalDate>

    @Query("SELECT DISTINCT h.completedDate FROM HabitLog h WHERE h.task.id = :taskId ORDER BY h.completedDate DESC")
    fun findDistinctDatesByTaskIdDesc(taskId: Long): List<LocalDate>

    fun countByCompletedDateGreaterThanEqual(startDate: LocalDate): Long
}