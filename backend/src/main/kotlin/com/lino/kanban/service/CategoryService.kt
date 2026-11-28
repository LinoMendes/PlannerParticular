package com.lino.kanban.service

import com.lino.kanban.dto.CategoryRequest
import com.lino.kanban.model.Category
import com.lino.kanban.repository.CategoryRepository
import com.lino.kanban.repository.TaskRepository
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.web.server.ResponseStatusException

@Service
class CategoryService(
    private val categoryRepository: CategoryRepository,
    private val taskRepository: TaskRepository
) {
    fun findAll(): List<Category> = categoryRepository.findAll()

    fun create(request: CategoryRequest): Category {
        if (categoryRepository.existsByNameIgnoreCase(request.name.trim())) {
            throw ResponseStatusException(HttpStatus.CONFLICT, "Já existe uma categoria com esse nome.")
        }
        val category = Category(
            name = request.name.trim(),
            color = request.color
        )
        return categoryRepository.save(category)
    }

    fun update(id: Long, request: CategoryRequest): Category {
        val category = categoryRepository.findById(id)
            .orElseThrow { ResponseStatusException(HttpStatus.NOT_FOUND, "Categoria não encontrada.") }

        category.name = request.name.trim()
        category.color = request.color
        return categoryRepository.save(category)
    }

    fun delete(id: Long) {
        if (!categoryRepository.existsById(id)) {
            throw ResponseStatusException(HttpStatus.NOT_FOUND, "Categoria não encontrada.")
        }
        if (taskRepository.existsByCategoryId(id)) {
            throw ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Não é possível excluir uma categoria que possui tarefas vinculadas."
            )
        }
        categoryRepository.deleteById(id)
    }
}