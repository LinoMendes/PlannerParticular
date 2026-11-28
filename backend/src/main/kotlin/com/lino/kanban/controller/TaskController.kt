package com.lino.kanban.controller

import com.lino.kanban.dto.MoveTaskRequest
import com.lino.kanban.dto.TaskRequest
import com.lino.kanban.model.Task
import com.lino.kanban.service.TaskService
import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.web.bind.annotation.*

@RestController
@RequestMapping("/api/tasks")
class TaskController(private val taskService: TaskService) {

    @GetMapping
    fun getAll(@RequestParam(required = false) categoryId: Long?): List<Task> =
        taskService.findAll(categoryId)

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    fun create(@Valid @RequestBody request: TaskRequest): Task =
        taskService.create(request)

    @PutMapping("/{id}")
    fun update(@PathVariable id: Long, @Valid @RequestBody request: TaskRequest): Task =
        taskService.update(id, request)

    @PatchMapping("/{id}/move")
    fun move(@PathVariable id: Long, @Valid @RequestBody request: MoveTaskRequest): Task =
        taskService.moveStatus(id, request.status)

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun delete(@PathVariable id: Long) = taskService.delete(id)
}