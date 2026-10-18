# Diagrama Entidad-Relación

El siguiente DER representa el modelo persistido por Sequelize. `isVisible` de
`Comment` no es una columna: es un atributo virtual calculado a partir de
`createdAt` y de `COMMENT_EXPIRATION_MONTHS`.

Las relaciones muchos-a-muchos se muestran con su tabla intermedia (`Post_Tags`
y `Follow`), que es lo que existe realmente en la base de datos.

```mermaid
erDiagram
    User ||--o{ Post : publica
    User ||--o{ Comment : escribe
    Post ||--o{ Comment : recibe
    Post ||--o{ Post_Images : contiene
    Post ||--o{ Post_Tags : "tiene"
    Tag ||--o{ Post_Tags : "clasifica"
    User ||--o{ Follow : "sigue (followerId)"
    User ||--o{ Follow : "es seguido (followedId)"

    User {
        INTEGER id PK
        STRING nickName UK
        DATETIME createdAt
        DATETIME updatedAt
    }
    Post {
        INTEGER id PK
        TEXT description
        DATETIME publishedAt
        INTEGER userId FK
    }
    Post_Images {
        INTEGER id PK
        STRING url
        STRING publicId "nullable; Cloudinary asset ID; null for local images"
        INTEGER postId FK
    }
    Comment {
        INTEGER id PK
        TEXT content
        DATETIME createdAt
        BOOLEAN isVisible "virtual"
        DATETIME updatedAt
        INTEGER userId FK
        INTEGER postId FK
    }
    Tag {
        INTEGER id PK
        STRING name UK
    }
    Post_Tags {
        INTEGER postId PK,FK
        INTEGER tagId PK,FK
        DATETIME createdAt
        DATETIME updatedAt
    }
    Follow {
        INTEGER followerId PK,FK
        INTEGER followedId PK,FK
    }
```

## Decisiones del modelo

- `User.nickName` y `Tag.name` son únicos para evitar identidades
  duplicadas. Las etiquetas se normalizan a minúsculas en las operaciones que
  las crean o asocian.
- `Post.userId`, `Comment.userId`, `Comment.postId` y `Post_Images.postId` son
  obligatorios. Las asociaciones usan borrado en cascada para no dejar filas
  huérfanas.
- `Post` y `Tag` tienen una relación muchos-a-muchos que se resuelve con la
  tabla intermedia `Post_Tags`. Su clave primaria compuesta (`postId`,
  `tagId`) impide asignar dos veces la misma etiqueta a una publicación.
- `Follow` es la tabla intermedia de la relación autorreferenciada
  muchos-a-muchos de usuarios: `followerId` es quien sigue y `followedId` es
  quien es seguido. Su clave primaria compuesta evita duplicados y la
  validación impide que un usuario se siga a sí mismo.
- `Comment.isVisible` se calcula en tiempo de lectura; no se persiste, por lo
  que cambiar la cantidad de meses configurada no requiere migrar datos.
- Los comentarios con más de `COMMENT_EXPIRATION_MONTHS` meses de antigüedad
  se ocultan en las consultas, pero no se eliminan de la base.