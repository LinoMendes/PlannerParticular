package com.lino.kanban.model

import jakarta.persistence.*

@Entity
@Table(name = "categories")
data class Category(
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    val id: Long? = null,

    @Column(nullable = false, unique = true, length = 60)
    var name: String,

    @Column(nullable = false, length = 20)
    var color: String = "#3B82F6" // Ex: código hexadecimal para a cor da etiqueta no Kanban
)