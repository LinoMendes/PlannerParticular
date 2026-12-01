package com.lino.kanban.model

import jakarta.persistence.*
import java.time.LocalDate

@Entity
@Table(
    name = "habit_logs",
    uniqueConstraints = [UniqueConstraint(columnNames = ["task_id", "completed_date"])]
)
class HabitLog(
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    val id: Long? = null,

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "task_id", nullable = false)
    var task: Task,

    @Column(name = "completed_date", nullable = false)
    var completedDate: LocalDate = LocalDate.now()
)