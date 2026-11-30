package com.lino.kanban.repository

import com.lino.kanban.model.Subtask
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.stereotype.Repository

@Repository
interface SubtaskRepository : JpaRepository<Subtask, Long>