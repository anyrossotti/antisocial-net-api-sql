# Diagrama Entidad-Relación

El siguiente DER representa el modelo persistido por Sequelize. `esVisible` de
`Comment` no es una columna: es un atributo virtual calculado a partir de
`fecha` y de `COMMENT_EXPIRATION_MONTHS`.

```mermaid
erDiagram
    User ||--o{ Post : publica
    User ||--o{ Comment : escribe
    Post ||--o{ Comment : recibe
    Post ||--o{ Post_Images : contiene
    Post }o--o{ Tag : clasifica
    User }o--o{ User : sigue

    User {
        INTEGER id PK
        STRING nickName UK
        DATETIME createdAt
        DATETIME updatedAt
    }
    Post {
        INTEGER id PK
        TEXT descripcion
        DATETIME fechaPublicacion
        INTEGER userId FK
    }
    Post_Images {
        INTEGER id PK
        STRING url
        INTEGER postId FK
    }
    Comment {
        INTEGER id PK
        TEXT contenido
        DATETIME fecha
        BOOLEAN esVisible "virtual"
        INTEGER userId FK
        INTEGER postId FK
    }
    Tag {
        INTEGER id PK
        STRING nombre UK
    }
    Post_Tags {
        INTEGER postId PK,FK
        INTEGER tagId PK,FK
    }
    Follow {
        INTEGER followerId PK,FK
        INTEGER followedId PK,FK
    }
```

## Decisiones del modelo

- `User.nickName` y `Tag.nombre` son únicos para evitar identidades
  duplicadas. Las etiquetas se normalizan a minúsculas en las operaciones que
  las crean o asocian.
- `Post.userId`, `Comment.userId`, `Comment.postId` y `Post_Images.postId` son
  obligatorios. Las asociaciones usan borrado en cascada para no dejar filas
  huérfanas.
- `Post` y `Tag` tienen una relación muchos-a-muchos mediante `Post_Tags`.
- `Follow` modela la relación autorreferenciada muchos-a-muchos de usuarios.
  Su clave primaria compuesta evita duplicados y la validación impide que un
  usuario se siga a sí mismo.
- `Comment.esVisible` se calcula en tiempo de lectura; no se persiste, por lo
  que cambiar la cantidad de meses configurada no requiere migrar datos.
