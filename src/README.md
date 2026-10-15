# UnaHur Anti-Social Net

Guía para ejecutar y probar el backend solicitado en el enunciado. El
proyecto usa Node.js, Express, Sequelize, Joi y una base de datos relacional.

## Requisitos

- Node.js 18 o superior.
- npm.
- Un motor compatible con Sequelize. El ejemplo utiliza SQLite, que ya está
  incluido en las dependencias.

## Instalación y ejecución

Desde la raíz del repositorio:

```bash
npm install
copy .env.example .env
npm start
```

En PowerShell, la copia del archivo de entorno también puede hacerse con:

```powershell
Copy-Item .env.example .env
```

Para desarrollo, `npm run dev` inicia el servidor con Nodemon. El puerto
predeterminado es `3000`.

### Variables de entorno

| Variable | Predeterminado | Uso |
| --- | --- | --- |
| `PORT` | `3000` | Puerto HTTP |
| `DB_DIALECT` | `sqlite` | Dialecto de Sequelize |
| `DB_STORAGE` | `src/db/unahur_social.sqlite` | Archivo usado por SQLite |
| `DB_HOST` | `localhost` | Host de motores cliente-servidor |
| `DB_PORT` | vacío | Puerto del motor |
| `DB_NAME` | `unahur_social` | Nombre de la base |
| `DB_USER` | vacío | Usuario de la base |
| `DB_PASSWORD` | vacío | Contraseña de la base |
| `DB_LOGGING` | habilitado | Usar `false` para ocultar escrituras SQL |
| `COMMENT_EXPIRATION_MONTHS` | `3` | Antigüedad máxima visible de comentarios |

Para cambiar de motor se debe instalar el driver de Sequelize correspondiente
y modificar la configuración; no es necesario cambiar los modelos ni los
controladores.

## Documentación de la API

- Swagger UI: `http://localhost:3000/api-docs`
- Especificación OpenAPI: [`../docs/swagger.yaml`](../docs/swagger.yaml)
- Base de los endpoints: `http://localhost:3000/api`

La especificación documenta usuarios, publicaciones, imágenes por URL o
archivo, comentarios, etiquetas y seguimiento, incluyendo parámetros, cuerpos,
respuestas exitosas y errores HTTP.

## Modelo de datos

El DER está en [`DER.md`](DER.md). Las tablas de asociación son `Post_Tags` para
publicaciones-etiquetas y `Follow` para la relación autorreferenciada de
seguimiento. Los comentarios vencidos se filtran usando el atributo virtual
`esVisible`.

## Pruebas

Ejecutar:

```bash
npm test
```

Las pruebas de integración usan una base SQLite temporal. La colección de
Postman [`../postman/anti-socialnet.postman_collection.json`](../postman/anti-socialnet.postman_collection.json)
permite recorrer los endpoints, validar casos de error y encadenar IDs.

Para probar la carga de archivos, usar `POST /api/posts/{postId}/imagenes/archivo`
con `multipart/form-data` y el campo `imagen`. Se aceptan JPEG, PNG, GIF y WebP
de hasta 5 MB. Los archivos se sirven desde `/uploads`.
