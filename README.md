# UnaHur Anti-Social Net

API REST para una red social donde usuarios publican contenido, agregan
imágenes y etiquetas, y comentan publicaciones. El proyecto está desarrollado
con Node.js, Express, Sequelize y Joi, y usa una base de datos relacional.

## Índice

1. [Tecnologías y alcance](#tecnologías-y-alcance)
2. [Instalación y ejecución](#instalación-y-ejecución)
3. [Configuración](#configuración)
4. [Modelo de datos](#modelo-de-datos)
5. [Reglas de negocio y validaciones](#reglas-de-negocio-y-validaciones)
6. [Documentación de la API](#documentación-de-la-api)
7. [Endpoints](#endpoints)
8. [Respuestas y errores](#respuestas-y-errores)
9. [Colección Postman](#colección-postman)
10. [Estructura del proyecto](#estructura-del-proyecto)

## Tecnologías y alcance

| Área | Tecnología |
| --- | --- |
| Runtime | Node.js |
| Servidor HTTP | Express 4 |
| Persistencia relacional | Sequelize 6 |
| Base de datos por defecto | SQLite (`sqlite3`) |
| Validación | Joi, mediante middlewares de Express |
| Configuración | dotenv |
| Almacenamiento de imágenes | Carpeta local `uploads/` por defecto o Cloudinary |
| Documentación interactiva | OpenAPI 3.0, Swagger UI |
| Recepción de archivos | Multer |
| Desarrollo | Nodemon |

El MVP permite gestionar usuarios, publicaciones, imágenes por URL,
comentarios y etiquetas. También incluye documentación OpenAPI en YAML y una colección Postman.

Además del alcance obligatorio, el proyecto implementa los dos bonus:

- Carga de imágenes en `uploads/` o Cloudinary, además de imágenes por URL.
- Seguimiento entre usuarios, con consultas de seguidores y seguidos.

La API no implementa autenticación. Cuando una operación necesita identificar
al usuario que la realiza, recibe su ID en la ruta o en el cuerpo de la
solicitud.

## Instalación y ejecución

Se requiere Node.js 18 o superior y npm. Desde la raíz del repositorio:

```bash
npm install
```

Copiá el archivo de ejemplo de variables de entorno si querés personalizar la configuración:

```powershell
Copy-Item .env.example .env
```

Iniciá el servidor:

```bash
# Ejecución normal
npm start

# Desarrollo con reinicio automático ante cambios
npm run dev
```

Por defecto, el servidor escucha en `http://localhost:3000`. Antes de sincronizar los modelos, el servidor renombra las columnas del esquema anterior que estaban en español y conserva las fechas originales de los comentarios en `createdAt`. Luego `sync({ force: false })` crea las tablas faltantes sin borrar las existentes.

La base SQLite se crea por defecto en `src/db/unahur_social.sqlite`; el directorio se crea automáticamente y los
archivos de base locales están excluidos de Git.

## Configuración

Las variables se leen desde `.env` en la raíz del repositorio. La configuración de base de datos está en `src/config/database.js`.

| Variable | Valor por defecto | Descripción |
| --- | --- | --- |
| `PORT` | `3000` | Puerto HTTP del servidor. |
| `COMMENT_EXPIRATION_MONTHS` | `3` | Máxima antigüedad visible de comentarios, en meses calendario. Debe ser un entero seguro mayor o igual a cero. |
| `DB_DIALECT` | `sqlite` | Dialecto de Sequelize. |
| `DB_STORAGE` | `src/db/unahur_social.sqlite` | Ruta del archivo de SQLite, relativa a la raíz del proyecto. Solo aplica a SQLite. |
| `DB_HOST` | `localhost` | Host de la base de datos para motores cliente-servidor. |
| `DB_PORT` | *(sin definir)* | Puerto del motor. Si se define, debe estar entre 1 y 65535. |
| `DB_NAME` | `unahur_social` | Nombre de la base de datos. |
| `DB_USER` | *(vacío)* | Usuario de la base de datos. |
| `DB_PASSWORD` | *(vacío)* | Contraseña de la base de datos. |
| `DB_LOGGING` | habilitado | Establecer en `false` para desactivar el registro de escrituras SQL. |
| `IMAGE_STORAGE` | `local` | Almacenamiento de imágenes: `local` o `cloudinary`. Cualquier otro valor impide iniciar el servidor. |
| `UPLOAD_DIRECTORY` | `uploads/` | Directorio local para las imágenes subidas, relativo a la raíz del repositorio. |
| `CLOUDINARY_CLOUD_NAME` | *(vacío)* | Nombre del cloud de Cloudinary; solo se usa si `IMAGE_STORAGE=cloudinary`. |
| `CLOUDINARY_API_KEY` | *(vacío)* | Clave API de Cloudinary; solo se usa si `IMAGE_STORAGE=cloudinary`. |
| `CLOUDINARY_API_SECRET` | *(vacío)* | Secreto API de Cloudinary; solo se usa si `IMAGE_STORAGE=cloudinary`. |

Ejemplo para la configuración por defecto:

```env
PORT=3000
DB_DIALECT=sqlite
DB_STORAGE=src/db/unahur_social.sqlite
COMMENT_EXPIRATION_MONTHS=3
IMAGE_STORAGE=local
```

La carga acepta JPEG, PNG, GIF y WebP de hasta 5 MB; el servidor valida el contenido y guarda la imagen según `IMAGE_STORAGE`. En modo `local`, escribe el archivo en `uploads/` con un nombre aleatorio y devuelve una URL `/uploads/...`; `publicId` queda en `null`. En modo `cloudinary`, usa Cloudinary y guarda su URL segura y su identificador remoto. Para ese modo, completá las tres variables de Cloudinary con los valores de tu panel; si falta alguna, el servidor no inicia.
Las imágenes agregadas por URL siguen funcionando sin cambios.

Para usar otro motor compatible con Sequelize, instalá su driver y configurá `DB_DIALECT` junto con los datos de conexión (`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` y `DB_PASSWORD`). No es necesario cambiar los modelos ni los
controladores. Por ejemplo, para PostgreSQL se necesita `pg`; para MySQL, `mysql2`. `DB_STORAGE` solo se usa con SQLite.

El registro SQL muestra las sentencias que modifican datos (`INSERT`, `UPDATE`, `DELETE` y `REPLACE`) y omite las lecturas. Estas sentencias pueden incluir valores enviados a la base de datos; desactivá `DB_LOGGING` si no
querés mostrarlos.

## Modelo de datos

El diagrama entidad-relación y las decisiones del modelo están documentados en [docs/DER.md](docs/DER.md). También está disponible la imagen del [diagrama DER](docs/DER.png).

| Entidad | Descripción y relaciones principales |
| --- | --- |
| `User` | Usuario identificado por un `nickName` único. Tiene publicaciones y comentarios, y participa en relaciones de seguimiento. |
| `Post` | Publicación con `description` obligatoria y fecha `publishedAt`. Pertenece a un usuario y puede tener imágenes, comentarios y etiquetas. |
| `Post_Images` | Imagen asociada a una publicación. Almacena su URL y un `publicId` remoto; en imágenes locales `publicId` es `null`. |
| `Comment` | Comentario de un usuario sobre una publicación, con `content` y `createdAt`. |
| `Tag` | Etiqueta reutilizable en distintas publicaciones. Su campo `name` es único. |
| `Post_Tags` | Asociación muchos-a-muchos entre publicaciones y etiquetas. |
| `Follow` | Asociación autorreferenciada muchos-a-muchos que relaciona al usuario seguidor con el usuario seguido. |

Las claves foráneas requeridas preservan la integridad de las relaciones. Las eliminaciones de usuarios o publicaciones limpian sus registros dependientes.
`Comment.isVisible` no es una columna persistida: es un atributo virtual de Sequelize calculado con `createdAt` y `COMMENT_EXPIRATION_MONTHS`.

## Reglas de negocio y validaciones

- `User.nickName` es obligatorio y único.
- `nickName` en los endpoints de usuario y `name` en los endpoints de etiqueta admiten hasta 255 caracteres.
- Las publicaciones requieren una descripción no vacía. Las imágenes y tags son opcionales al crear una publicación.
- Las URLs de imagen deben usar `http` o `https` y tener como máximo 255 caracteres. Se pueden asociar al crear la publicación o después, y luego agregar o quitar.
- Para crear un comentario, deben existir tanto el usuario como la publicación.
- Los nombres de etiquetas se normalizan a minúsculas en las operaciones que las crean o asocian. Una etiqueta se puede reutilizar en varias publicaciones.
- Un comentario es visible si su `createdAt` es igual o posterior al límite obtenido al restar `COMMENT_EXPIRATION_MONTHS` meses calendario a la fecha actual. Se oculta en las consultas de publicaciones y comentarios, pero no se elimina de la base de datos. El cálculo ajusta el día cuando el mes de destino es más corto. Un comentario vencido no se puede consultar ni actualizar: ambas operaciones responden `404` con `Comentario no encontrado`.
  Sí se puede eliminar mediante `DELETE`.
- Los esquemas Joi validan cuerpos y parámetros de ruta antes de ejecutar los controladores. Los IDs de ruta deben ser enteros positivos.
- Los objetos Joi no permiten propiedades adicionales. Los textos se recortan antes de validar cuando el esquema define `trim()`.
- El bonus de seguimiento no permite que un usuario se siga a sí mismo ni que se duplique una relación. Si se elimina cualquiera de los usuarios, la relación se elimina en cascada.
- El bonus de carga acepta JPEG, PNG, GIF y WebP de hasta 5 MB. El contenido del archivo se verifica además del tipo MIME declarado. En modo `local` se guarda en `uploads/`; en modo `cloudinary` se guarda en Cloudinary. Al borrar imágenes, publicaciones o usuarios, también se elimina el archivo local o remoto correspondiente.

### Reglas de entrada Joi

| Solicitud | Campos | Validación |
| --- | --- | --- |
| Crear o actualizar usuario | `nickName` | Texto obligatorio; se recortan espacios, no puede quedar vacío y admite hasta 255 caracteres. |
| Crear publicación | `description` | Texto obligatorio; se recortan espacios y no puede quedar vacío. |
| Crear publicación | `images` | Opcional; array de URLs `http` o `https` de hasta 255 caracteres cada una. |
| Crear publicación | `tags` | Opcional; array de textos no vacíos después de recortar espacios. |
| Actualizar publicación | `description` | Texto obligatorio; se recortan espacios y no puede quedar vacío. |
| Agregar imagen por URL | `url` | URL `http` o `https` obligatoria, de hasta 255 caracteres. |
| Crear comentario | `content`, `userId` | Contenido no vacío y `userId` entero positivo; ambos obligatorios. |
| Actualizar comentario | `content` | Texto obligatorio; se recortan espacios y no puede quedar vacío. |
| Crear, actualizar o asociar etiqueta | `name` | Texto obligatorio; se recortan espacios, no puede quedar vacío y admite hasta 255 caracteres. |
| Parámetros de ruta | `id`, `postId`, `tagId`, `imageId`, `targetUserId` | Enteros positivos. |

La validación de estructura no sustituye la validación de integridad
referencial: los controladores también verifican que existan los usuarios,
publicaciones, imágenes y etiquetas involucrados en cada operación.

## Documentación de la API

La especificación OpenAPI en YAML está en
[docs/swagger.yaml](docs/swagger.yaml) y se sirve desde Swagger UI:

- Interfaz interactiva: `http://localhost:3000/api-docs`
- Prefijo de la API: `http://localhost:3000/api`

La especificación describe las operaciones, parámetros, cuerpos de solicitud, respuestas y errores. Incluye las rutas del MVP y las funciones bonus.

## Endpoints

Todos los endpoints están bajo el prefijo `/api`. Los cuerpos JSON se envían con `Content-Type: application/json`, salvo la carga de archivos, que usa `multipart/form-data`.

### Usuarios y publicaciones

| Método | Endpoint | Descripción |
| --- | --- | --- |
| `POST` | `/api/users` | Crear usuario. Cuerpo: `{"nickName":"ana"}`. |
| `GET` | `/api/users` | Listar usuarios. |
| `GET` | `/api/users/:id` | Obtener usuario por ID. |
| `PUT` | `/api/users/:id` | Actualizar `nickName`. |
| `DELETE` | `/api/users/:id` | Eliminar usuario y sus datos dependientes. |
| `POST` | `/api/users/:id/posts` | Crear publicación. Cuerpo: `{"description":"...","images":["https://..."],"tags":["viajes"]}`; solo `description` es obligatoria. |
| `GET` | `/api/users/:id/posts` | Listar publicaciones del usuario con sus relaciones y comentarios visibles. |
| `GET` | `/api/posts` | Listar publicaciones con sus relaciones y comentarios visibles. |
| `GET` | `/api/posts/:id` | Obtener publicación con usuario, imágenes, tags y comentarios visibles. |
| `PUT` | `/api/posts/:id` | Actualizar la descripción. |
| `DELETE` | `/api/posts/:id` | Eliminar publicación y sus datos dependientes. |

### Imágenes

| Método | Endpoint | Descripción |
| --- | --- | --- |
| `POST` | `/api/posts/:postId/images` | Asociar una imagen por URL. Cuerpo: `{"url":"https://..."}`. |
| `GET` | `/api/posts/images/:imageId` | Obtener el registro de imagen por ID. |
| `DELETE` | `/api/posts/images/:imageId` | Quitar la imagen de la publicación. |
| `POST` | `/api/posts/:postId/images/upload` | **Bonus:** cargar un archivo en el campo `image` de un formulario `multipart/form-data`. |

### Comentarios

| Método | Endpoint | Descripción |
| --- | --- | --- |
| `POST` | `/api/posts/:postId/comments` | Crear comentario. Cuerpo: `{"content":"...","userId":1}`. |
| `GET` | `/api/posts/:postId/comments` | Listar comentarios visibles de la publicación. |
| `GET` | `/api/posts/comments/:id` | Obtener un comentario si aún es visible. |
| `PUT` | `/api/posts/comments/:id` | Actualizar contenido visible. Si el comentario está vencido responde `404` con `Comentario no encontrado`. Cuerpo: `{"content":"..."}`. |
| `DELETE` | `/api/posts/comments/:id` | Eliminar comentario, incluso si está vencido. |

### Etiquetas

| Método | Endpoint | Descripción |
| --- | --- | --- |
| `POST` | `/api/tags` | Crear etiqueta. Cuerpo: `{"name":"viajes"}`. |
| `GET` | `/api/tags` | Listar etiquetas. |
| `GET` | `/api/tags/:id` | Obtener etiqueta por ID. |
| `PUT` | `/api/tags/:id` | Renombrar etiqueta. |
| `DELETE` | `/api/tags/:id` | Eliminar etiqueta. |
| `GET` | `/api/tags/:tagId/posts` | Listar publicaciones asociadas a la etiqueta. |
| `POST` | `/api/posts/:postId/tags` | Crear o reutilizar una etiqueta y asociarla a la publicación. Cuerpo: `{"name":"viajes"}`. |
| `DELETE` | `/api/posts/:postId/tags/:tagId` | Quitar la asociación entre etiqueta y publicación. |

### Seguimiento (bonus)

| Método | Endpoint | Descripción |
| --- | --- | --- |
| `GET` | `/api/users/:id/followers?page=1&limit=20` | Listar seguidores del usuario con paginación. `limit` admite entre 1 y 100. |
| `GET` | `/api/users/:id/following?page=1&limit=20` | Listar usuarios seguidos con paginación. `limit` admite entre 1 y 100. |
| `POST` | `/api/users/:id/following/:targetUserId` | Seguir a otro usuario. |
| `DELETE` | `/api/users/:id/following/:targetUserId` | Dejar de seguir a otro usuario. |

## Respuestas y errores

Las respuestas exitosas suelen incluir el recurso o la lista en `data`; algunas operaciones agregan también un mensaje.

```json
{
  "message": "Usuario creado exitosamente",
  "data": {
    "id": 1,
    "nickName": "ana"
  }
}
```

Los errores usan el campo `error`. Según la operación puede ser un mensaje o una lista de errores de validación:

```json
{
  "error": ["\"nickName\" es obligatorio"]
}
```

Los errores internos `500` solo incluyen el mensaje genérico `Error interno del servidor`; los detalles de la excepción se registran en la consola del servidor y no se envían en la respuesta. Algunos errores de validación de Sequelize en respuestas `400` pueden incluir `details` como una lista de mensajes.

| Código | Uso |
| --- | --- |
| `200` | Operación completada correctamente. |
| `201` | Recurso creado o relación establecida. |
| `400` | Cuerpo o parámetro inválido o relación no permitida. |
| `404` | Recurso o relación solicitada inexistente. |
| `409` | Conflicto con un dato existente (`nickName` o etiqueta duplicados, usuario que ya sigue al otro). |
| `413` | Archivo de imagen mayor que 5 MB. |
| `500` | Error interno no esperado. |

El servidor también devuelve `400` para JSON mal formado y `404` para rutas que no existen. Los mensajes concretos de validación se determinan en tiempo de ejecución.

## Colección Postman

La colección Postman está en
[postman/anti-socialnet.postman_collection.json](postman/anti-socialnet.postman_collection.json).
La colección crea y elimina registros mediante la API. Como la limpieza está al
final del flujo, una interrupción podría dejar datos o archivos sin borrar. Por
eso se ejecuta contra una instancia con una base SQLite y una carpeta de
imágenes propias: cualquier residuo queda separado de los datos habituales.

Para ejecutar la colección:

1. Detené cualquier servidor que ya esté usando el puerto `3000`.
2. En una terminal, desde la raíz del repositorio, iniciá la instancia aislada:

   ```bash
   npm run start:postman
   ```

   Este comando usa `src/db/postman.sqlite` y `uploads-postman/`, separados de
   la base y las imágenes habituales. También fuerza almacenamiento local para
   evitar que las cargas de la colección usen Cloudinary. La API queda en
   `http://localhost:3000`.
3. En otra terminal, desde la raíz, ejecutá la colección con Newman:

   ```bash
   npx newman run postman/anti-socialnet.postman_collection.json
   ```

Si se interrumpe la colección antes de la limpieza, los registros y archivos
que queden estarán solo en los recursos aislados de Postman. También podés
usar Postman para adjuntar un archivo JPEG, PNG, GIF o WebP de hasta 5 MB en
el campo `image` de la solicitud de carga; Newman no puede completar esa
solicitud sin que se le proporcione un archivo.

La colección no automatiza el caso de comentarios vencidos: la API no acepta
una fecha de creación en el cuerpo y la colección no puede asignar una fecha
antigua mediante sus endpoints. Para evitar una ruta de prueba o acceso directo
a la base acoplado al flujo, ese escenario queda fuera de Newman. Se puede
verificar creando un comentario con Sequelize sobre la base aislada de Postman,
retrocediendo `createdAt` con `update` y `{ silent: true }`, y luego comprobando:

- `GET /api/posts/comments/:id` y `PUT /api/posts/comments/:id` responden
  `404` (`Comentario no encontrado`).
- `GET /api/posts/:postId` no incluye el comentario en `data.comments`.
- `DELETE /api/posts/comments/:id` responde `200`.

## Estructura del proyecto

```text
.
├── README.md                          # Esta guía
├── docs/
│   ├── DER.md                         # Modelo y decisiones del DER
│   ├── DER.png                        # Imagen del diagrama
│   └── swagger.yaml                   # Especificación OpenAPI
├── postman/
│   └── anti-socialnet.postman_collection.json
├── uploads/                            # Archivos del bonus de carga (runtime)
├── src/
│   ├── config/
│   │   ├── commentExpiration.js       # Configuración/validación de meses
│   │   ├── cloudinary.js              # Subida y borrado remoto de imágenes
│   │   ├── database.js                # Configuración Sequelize
│   │   └── imageStorage.js            # Validación y manejo de imágenes
│   ├── controllers/                   # Lógica de las operaciones de API
│   ├── middlewares/
│   │   ├── upload-image.js            # Procesamiento del bonus de carga
│   │   ├── validate-body.js           # Validación Joi del cuerpo
│   │   ├── validate-exists.js         # Verifica que el recurso exista (404) y lo guarda en req
│   │   ├── validate-params.js         # Validación Joi de parámetros
│   │   └── validate-query.js          # Validación Joi de parámetros de consulta
│   ├── models/                        # Modelos y asociaciones Sequelize
│   ├── routes/                        # Rutas Express
│   ├── schemas/                       # Esquemas Joi por recurso
│   ├── utils/
│   │   ├── commentVisibility.js       # Cálculo del umbral de visibilidad
│   │   └── serverError.js             # Registro y respuesta genérica de errores 500
│   ├── app.js                         # Configuración de Express
│   ├── index.js                       # Sincronización e inicio del servidor
└── scripts/
    └── start-postman.js               # Inicio con base SQLite aislada para Postman
```
