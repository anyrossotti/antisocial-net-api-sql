# Feedback del Trabajo Práctico

**Equipo:** Binary Minds

## Integrantes

| Usuario / email de Git | Alumno | Commits | Líneas (+/-) | % aporte |
|---|---|---|---|---|
| `anyrossotti` <anys.br@gmail.com> + `analiarossotti` / `ANALIA BETIANA ROSSOTTI` <analia.rossotti@gmail.com> | ROSSOTTI, ANALIA BETIANA | 11 | 4739 | **60,0 %** |
| `Cristian Signorini` <signorinicristian1@gmail.com> | Signorini, Cristian Gabriel | 5 | 1399 | **22,1 %** |
| `AugustoMoran` <augusto.moran.informatica@gmail.com> | MORAN, AUGUSTO JUAN JOSÉ | 4 | 1153 | **17,9 %** |

**Cómo se calculó:** el % de aporte pondera 50 % la proporción de commits y 50 % la proporción de líneas (agregadas + eliminadas). No se cuentan `package-lock.json`, las bases `.db`/`.sqlite`, las imágenes ni el commit inicial de la cátedra. En total son 20 commits y 7291 líneas.

- ✅ Los **tres integrantes** tienen commits en el repositorio.
- ℹ️ La cuenta `anyrossotti` <anys.br@gmail.com> no coincide con el email registrado en la lista del curso. Por el nombre la asignamos a Analia Rossotti. Si no es así, avísennos.
- 📊 La mayor parte del código llegó en commits grandes de una misma cuenta (los "ajustes finales" y las correcciones de validación y documentación). Les recomendamos repartir las tareas y hacer commits más chicos y frecuentes. Así el historial muestra mejor el trabajo de cada uno y es más fácil revisar los cambios.

---

## Resumen General

¡Felicitaciones, equipo! 🎉 Es un trabajo muy completo y prolijo. El modelo de datos respeta los nombres del dominio y todas las relaciones tienen claves foráneas obligatorias y borrado en cascada. El atributo virtual de visibilidad funciona en todas las consultas. Toda la entrada se valida con Joi a través de middlewares genéricos, con mensajes en español. Además, la API cubre el CRUD de todas las entidades y sus relaciones, y responde siempre JSON con códigos coherentes.

La documentación es muy buena: Swagger servido desde la API, colección Postman con muchos casos de error, DER con decisiones justificadas y una guía de instalación detallada. Implementaron los **dos bonus**. En las pruebas no encontramos errores funcionales.

Las observaciones son oportunidades de mejora, sobre todo para reutilizar más código en los middlewares y ajustar algunos detalles de códigos HTTP y documentación.

---

## Fortalezas

1. **Atributo virtual bien resuelto y configurable** 🕒
   `src/models/comment.js:27-32` define `isVisible` como `DataTypes.VIRTUAL`, y la regla vive en `src/utils/commentVisibility.js:3-21`, que también resuelve el caso de los meses más cortos. `src/config/commentExpiration.js:5-20` valida `COMMENT_EXPIRATION_MONTHS` al arrancar. Así la visibilidad no se guarda en la base y una configuración inválida se detecta antes de recibir pedidos.

2. **Middlewares de validación genéricos y parametrizables** 🧩
   `src/middlewares/validate-body.js:3-16`, `validate-params.js` y `validate-query.js` reciben el schema por parámetro y se reutilizan en todas las rutas. Los mensajes en español están centralizados en `src/schemas/messages.js`. Así evitan repetir código y validan body, parámetros y query de forma uniforme.

3. **Creación de posts atómica** 🔒
   `src/controllers/postController.js:77-116` crea el post, sus imágenes y sus tags dentro de `sequelize.transaction`, y normaliza y deduplica los tags con `findOrCreate`. Si algo falla en el medio, no quedan datos a medio crear.

4. **Modelado con integridad referencial explícita** 🗂️
   Todas las FKs tienen `allowNull: false` y `onDelete: 'CASCADE'` (`src/models/user.js:7-16`, `post.js:13-27`, `comment.js:9-18`). `User.nickName` y `Tag.name` son únicos. Borrar un usuario con posts, comentarios y seguidores funciona sin errores y no deja filas huérfanas.

5. **Base de datos 100 % configurable por entorno** ⚙️
   `src/config/database.js:7-40` lee dialecto, storage, host, puerto, nombre, usuario y contraseña desde variables de entorno, y `.env.example` documenta todas las variables. Cambiar de motor solo requiere configurar e instalar el driver.

6. **Bonus implementados con cuidado** ⭐
   - *Followers:* relación N-M autorreferencial con el modelo `Follow` (`src/models/user.js:17-30`, `src/models/follow.js:19-36`), con PK compuesta, validación para no seguirse a uno mismo y listados paginados.
   - *Subida de imágenes:* además del MIME, `src/config/imageStorage.js:46-68` verifica el contenido real del archivo, y al borrar una imagen, un post o un usuario también se borra el archivo.

---

## Observaciones

### Middlewares

### Validación de existencia repetida en cada controlador

**Estado**
⚠️

**Severidad**
🟡

**Ubicación**
`src/controllers/postController.js:143-144, 164-166, 217-220, 243-246, 265-273, 293-294`; `src/controllers/commentcontroller.js:14-18, 58-61`; `src/controllers/userController.js:36-39, 52-55, 229-232, 260-262`; `src/controllers/tagController.js:41-45, 91-94, 126-129`.

**Descripción**
Cada controlador busca el recurso con `findByPk` y responde 404 si no existe. Es la misma lógica repetida unas veinte veces, con pequeñas variaciones de mensaje.

**Impacto**
La validación de esquemas ya está muy bien resuelta con middlewares genéricos, pero la de existencia quedó dentro de los controladores. Eso los alarga, mezcla validación con lógica de negocio y hace que un cambio (por ejemplo, el formato del mensaje de error) haya que repetirlo en muchos lugares.

**Recomendación**
Crear un middleware genérico parametrizable por modelo, en la misma línea que `validateBody(schema)`, que además guarde la instancia en `req` para no volver a buscarla:

```js
// src/middlewares/validate-exists.js
const validateExists = (Model, param = 'id', label = Model.name) => async (req, res, next) => {
  const instance = await Model.findByPk(req.params[param]);
  if (!instance) return res.status(404).json({ error: `${label} no encontrado` });
  req.instance = instance;
  next();
};

// En la ruta
router.put('/:id', validateParams(schemas.postIdSchema), validateExists(Post),
  validateBody(schemas.updatePostSchema), controllers.postController.updatePost);
```

### Validaciones

### Controles manuales que repiten lo que ya valida Joi

**Estado**
⚠️

**Severidad**
🟡

**Ubicación**
`src/controllers/userController.js:9-11, 225-227`; `src/controllers/commentcontroller.js:10-11`; `src/controllers/tagController.js:8-10`; `src/controllers/postController.js:140`.

**Descripción**
Los controladores vuelven a chequear `if (!nickName)`, `if (!content)`, `if (!userId)`, `if (!name)` e `if (!url)`, aunque esas rutas ya pasan por un schema Joi que marca esos campos como obligatorios.

**Impacto**
Ese código nunca se ejecuta y además tiene mensajes distintos a los de Joi. Si un schema cambia, puede generar confusión sobre cuál es la validación "real".

**Recomendación**
Confiar en el middleware y eliminar esos `if`. Los controladores quedan más cortos y centrados en la lógica de negocio.

### Schemas de parámetros con el nombre de otra entidad

**Estado**
⚠️

**Severidad**
🟡

**Ubicación**
`src/routes/postRoutes.js:31-33` (comentarios) y `src/routes/tagRoutes.js:11, 13-14` (etiquetas).

**Descripción**
Las rutas `/posts/comments/:id` y `/tags/:id` validan el parámetro con `schemas.userIdSchema`.

**Impacto**
Funciona porque el schema solo exige un entero positivo, pero quien lea la ruta puede pensar que se espera el id de un usuario.

**Recomendación**
Definir un schema genérico, por ejemplo `idParamSchema`, y usarlo en todas las rutas con `:id`, o crear `commentIdSchema` y `tagIdParamSchema` para dejar clara la intención.

### API REST

### Códigos HTTP en duplicados y en la asignación de tags

**Estado**
⚠️

**Severidad**
🟡

**Ubicación**
`src/controllers/userController.js:20-22, 248-250`; `src/controllers/tagController.js:16-18, 97-99`; `src/controllers/postController.js:305`.

**Descripción**
Un `nickName` o una etiqueta duplicados responden **400**. Asociar una etiqueta a un post (`POST /api/posts/:postId/tags`) responde **200**, aunque crea una relación.

**Impacto**
400 indica una petición mal formada. Un conflicto con un dato existente se comunica mejor con **409 Conflict**, y una creación con **201**. Usar el código más preciso ayuda a quien consume la API a distinguir los casos sin leer el mensaje.

**Recomendación**

```js
if (error.name === 'SequelizeUniqueConstraintError') {
  return res.status(409).json({ error: 'El nickName ya está en uso' });
}
// addTagToPost
return res.status(201).json({ message: 'Etiqueta agregada a la publicación exitosamente', data: tag });
```

Y actualizar Swagger y la colección con los nuevos códigos.

### Modelado

### Filtrado de comentarios visibles en memoria

**Estado**
✅

**Severidad**
🟡

**Ubicación**
`src/controllers/postController.js:24-30, 48-51`; `src/controllers/userController.js:78-84`; `src/controllers/commentcontroller.js:71`.

**Descripción**
Los comentarios se traen todos y después se filtran con `isVisible`. Cumple con lo pedido: el atributo virtual decide la visibilidad y los comentarios vencidos no se muestran.

**Impacto**
Con pocos datos no hay problema. Si un post acumula miles de comentarios viejos, igual se leen todos de la base para descartarlos después.

**Recomendación**
Como mejora opcional, se puede calcular la fecha límite con la misma función y filtrar en el `include`. El atributo virtual se mantiene para informar el estado en la respuesta:

```js
{ model: Comment, as: 'comments', where: { createdAt: { [Op.gte]: oldestVisibleDate } }, required: false }
```

### Configuración

### Puerto 3000 fijo en Swagger y en el script de Postman

**Estado**
⚠️

**Severidad**
🟡

**Ubicación**
`docs/swagger.yaml:10-12`; `scripts/start-postman.js:7`.

**Descripción**
El puerto del servidor se configura con `PORT`, pero Swagger declara `servers: - url: http://localhost:3000` y el script `start:postman` fuerza `PORT = '3000'`.

**Impacto**
Si alguien levanta el servidor en otro puerto, el botón "Try it out" de Swagger UI apunta a un servidor que no existe.

**Recomendación**
Usar una URL relativa en Swagger (`servers: - url: /`), que siempre apunta al servidor que sirve la documentación. En el script, respetar `process.env.PORT` si viene definido.

### Documentación

### README de la raíz con el texto del enunciado

**Estado**
⚠️

**Severidad**
🟡

**Ubicación**
`README.md` (raíz) y `src/README.md`.

**Descripción**
La guía de instalación, configuración y endpoints, que es excelente, está en `src/README.md`. El `README.md` de la raíz, que es lo primero que se ve al abrir el repositorio, contiene la consigna del TP.

**Impacto**
Quien llega al repositorio no encuentra las instrucciones para levantar el proyecto, aunque existen.

**Recomendación**
Mover el contenido de `src/README.md` a la raíz, o al menos agregar al principio del `README.md` un enlace directo: `👉 Instrucciones de instalación y uso: [src/README.md](src/README.md)`.

---

## Pruebas realizadas

Levantamos el servidor desde cero (`npm install`, `.env` a partir de `.env.example`, `npm start`) con SQLite y probamos con `curl`. **No encontramos errores funcionales.** 🙌

| Caso | Resultado |
|---|---|
| Crear usuario / `nickName` duplicado | 201 / 400 "El nickName ya está en uso" |
| Campo extra o tipo incorrecto (`{"nickName":123}`) | 400 con mensaje claro |
| Post sin descripción o con solo espacios | 400 "\"description\" es obligatorio" / "no puede estar vacío" |
| Post para usuario inexistente | 404 "Usuario no encontrado" |
| Post con imágenes y tags repetidos (`Viajes`, `viajes`) | 201, un solo tag `viajes` |
| Agregar imagen / URL inválida / URL de más de 255 / post inexistente | 201 / 400 / 400 / 404 |
| Quitar imagen dos veces | 200 / 404 |
| Asignar tag a post, consultar posts del tag, quitar tag, tag inexistente | 200 / 200 / 200 / 404 |
| Comentar un post inexistente / con usuario inexistente | 404 / 404 |
| Comentario con `createdAt` de 2020 (insertado con Sequelize) | No aparece en `GET /api/posts/1` ni en `/api/posts/1/comments`, y `GET /api/posts/comments/2` da 404 ✅ |
| GET/PUT/DELETE con id inexistente | 404 |
| GET/PUT/DELETE con id no numérico (`/api/users/abc`) | 400 "\"id\" debe ser un número" |
| JSON mal formado / ruta inexistente | 400 "JSON inválido" / 404 JSON |
| Borrar usuario con posts, comentarios y follows | 200, cascada correcta |
| Bonus upload: PNG / `.txt` / `.txt` declarado como `image/png` | 201 (se sirve en `/uploads`) / 400 / 400 |
| Bonus followers: seguir, repetir, seguirse a sí mismo, `limit=500` | 201 / 400 / 400 / 400 |
| Swagger UI en `/api-docs` | 200 |

Ejemplo del caso de comentarios vencidos:

```bash
curl -s http://localhost:3113/api/posts/comments/2
# HTTP 404 → {"error":"Comentario no encontrado"}
```

---

## Conclusión

Es un trabajo de muy buen nivel 👏. Se nota que investigaron más allá de lo visto en clase (Swagger, Postman con Newman, transacciones, subida de archivos con validación de contenido) y que cuidaron la integridad de los datos en cada paso. Las observaciones apuntan a pulir un proyecto que ya funciona muy bien: llevar la validación de existencia a un middleware genérico, ajustar algunos códigos HTTP y dejar la documentación en el lugar donde se busca primero.

¡Sigan así, y a seguir aprendiendo! 🚀
