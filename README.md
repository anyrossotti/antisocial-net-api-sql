# Red Anti-Social

Se solicita el modelado y desarrollo del backend de una red social llamada **“UnaHur Anti-Social Net”**, inspirada en plataformas populares donde los usuarios publican contenido y reciben comentarios sobre él.

![Imagen](./assets/ANTI-SOCIALNET.jpeg)

# Contexto del Proyecto

En una primera reunión con los sponsors se definió el alcance de un **MVP (Producto Mínimo Viable)**. Lo que sigue es lo que ellos pidieron: **cómo resolverlo es decisión del equipo**.

- Un usuario registrado puede hacer publicaciones. Toda publicación tiene **obligatoriamente una descripción** y, opcionalmente, **una o más imágenes**. Las imágenes se pueden agregar o quitar después de publicado el post.
- Las publicaciones pueden recibir **comentarios** de otros usuarios.
- Las publicaciones pueden tener **etiquetas (tags)**, y una misma etiqueta puede aparecer en muchas publicaciones.
- Los **comentarios con más de X meses de antigüedad no deben mostrarse** al consultar un post. X tiene que ser configurable sin tocar el código. Si un comentario está visible o no **no se guarda en la base**: se calcula con un **atributo virtual** de Sequelize.

# Entidades

Los sponsors usan estos nombres para hablar del dominio. Respetenlos en el modelo:

- **User**: usuario registrado. Se identifica por su `nickName`, que no se puede repetir.
- **Post**: publicación que hace un usuario en una fecha determinada.
- **Post_Images**: imágenes asociadas a un post. Para el MVP alcanza con guardar la **URL** de la imagen.
- **Comment**: comentario de un usuario sobre un post, hecho en una fecha determinada.
- **Tag**: etiqueta que se le puede asignar a un post.

Los atributos, las relaciones, las claves y las restricciones las definen ustedes a partir de los requerimientos. Tienen que poder justificar cada decisión.

# Stack obligatorio

- **Node.js** con **Express**.
- Base de datos **relacional**, accedida **exclusivamente con Sequelize** (modelos y asociaciones). No se aceptan consultas SQL escritas a mano ni persistencia en memoria o archivos.
- Validación de los datos de entrada con **Joi**, aplicada a través de **middlewares** de Express.

# Qué se espera

- Un **DER** que refleje el modelo de datos.
- Una **API REST** que permita operar sobre todas las entidades y sobre las relaciones entre ellas.
- **Validaciones** que garanticen la integridad de los datos: que no entren datos inválidos (schemas de Joi en middlewares) y que las relaciones sean consistentes (por ejemplo, no comentar un post que no existe). Ante un error, la API tiene que responder con un código HTTP adecuado y un mensaje claro.
- Poder **cambiar de motor de base de datos** solo con configuración e instalación de dependencias, sin modificar el código.
- Que el **puerto** y demás parámetros (incluido el de los X meses) se configuren mediante **variables de entorno**.
- Un README con las instrucciones para levantar el proyecto desde cero.

# Documentación y pruebas: a investigar

Estos dos puntos **no se van a ver en clase**. Parte del trabajo es investigar por su cuenta qué son, para qué sirven y cómo se integran al proyecto.

- **Swagger / OpenAPI**: la API tiene que estar documentada con una especificación en formato **YAML** que cubra **todos** los endpoints, con sus parámetros, cuerpos de request, respuestas y códigos de error. La documentación tiene que poder consultarse desde el propio servidor.
- **Colecciones de prueba**: entregar una colección (Postman, Insomnia, Bruno, Thunder Client o la herramienta que elijan) que permita probar todos los endpoints, incluyendo casos de error.

# Bonus

Los bonus **tampoco se ven en clase**. Requieren investigar por su cuenta más allá de lo pedido para el MVP.

1. Permitir subir las imágenes de un post al servidor y guardarlas en una carpeta del servidor web, en lugar de recibir solo la URL.
2. ¿Cómo modelarían que un usuario pueda **seguir** a otros y a su vez ser seguido por muchos (followers)? Implementarlo.

# Ejecutar el proyecto

Instalá las dependencias con `npm install` y configurá las variables de entorno necesarias. Por ejemplo:

```env
PORT=3000
DB_DIALECT=sqlite
DB_STORAGE=src/db/unahur_social.sqlite
COMMENT_EXPIRATION_MONTHS=3
```

`PORT` y `COMMENT_EXPIRATION_MONTHS` tienen valores predeterminados. Para otros motores, configurá `DB_DIALECT`, `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` y `DB_PASSWORD`, e instalá el driver Sequelize correspondiente.

Iniciá el servidor en desarrollo con `npm run dev` o con `npm start`. La documentación OpenAPI está disponible en `http://localhost:3000/api-docs`.

## Pruebas y registro de cambios en la base de datos

Ejecutá `npm test` para correr las pruebas de integración de la API. Usan una base SQLite temporal y no modifican la base de datos de desarrollo.

Al iniciar el servidor, Sequelize muestra en consola las consultas que modifican datos (`INSERT`, `UPDATE`, `DELETE` y `REPLACE`), pero omite las consultas de lectura. Configurá `DB_LOGGING=false` en `.env` si querés desactivar esos mensajes. El registro SQL puede incluir los valores escritos en la base de datos.

## Probar la API con Postman

1. Iniciá el servidor con `npm start` (o `npm run dev`).
2. En Postman, seleccioná **Import > File** y abrí `postman/anti-socialnet.postman_collection.json`.
3. Si cambiaste el puerto, actualizá la variable `baseUrl` de la colección. El valor predeterminado es `http://localhost:3000`.
4. Ejecutá la colección en orden con **Run**. Las solicitudes crean datos de prueba, guardan sus IDs automáticamente, verifican los códigos HTTP esperados e incluyen casos de error. La carpeta **06 - Limpieza** elimina los datos creados.
5. Para probar la carga de archivos, elegí una imagen JPEG, PNG, GIF o WebP de hasta 5 MB en el campo `imagen` de la solicitud correspondiente antes de ejecutarla. La solicitud siguiente comprueba el error esperado cuando no se adjunta ningún archivo.

Se recomienda Postman para ejecutar la colección completa, ya que usa scripts para encadenar IDs entre solicitudes. En Thunder Client se pueden importar las solicitudes, pero puede ser necesario configurar manualmente las variables y ejecutar cada solicitud en orden.
