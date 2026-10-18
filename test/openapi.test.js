'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const YAML = require('js-yaml');

const projectRoot = path.resolve(__dirname, '..');
const openapi = YAML.load(fs.readFileSync(path.join(projectRoot, 'docs', 'swagger.yaml'), 'utf8'));
const collection = JSON.parse(
  fs.readFileSync(path.join(projectRoot, 'postman', 'anti-socialnet.postman_collection.json'), 'utf8')
);

const implementedOperations = {
  '/api/users': ['get', 'post'],
  '/api/users/{id}': ['get', 'put', 'delete'],
  '/api/users/{id}/posts': ['get', 'post'],
  '/api/users/{id}/followers': ['get'],
  '/api/users/{id}/following': ['get'],
  '/api/users/{id}/following/{targetUserId}': ['post', 'delete'],
  '/api/posts': ['get'],
  '/api/posts/{id}': ['get', 'put', 'delete'],
  '/api/posts/{postId}/tags': ['post'],
  '/api/posts/{postId}/tags/{tagId}': ['delete'],
  '/api/posts/{postId}/images': ['post'],
  '/api/posts/{postId}/images/upload': ['post'],
  '/api/posts/images/{imageId}': ['get', 'delete'],
  '/api/posts/{postId}/comments': ['get', 'post'],
  '/api/posts/comments/{id}': ['get', 'put', 'delete'],
  '/api/tags': ['get', 'post'],
  '/api/tags/{id}': ['get', 'put', 'delete'],
  '/api/tags/{tagId}/posts': ['get']
};

const collectRequests = items => items.flatMap(item => [
  ...(item.request ? [item] : []),
  ...(item.item ? collectRequests(item.item) : [])
]);

test('OpenAPI documents every implemented API operation and response', () => {
  assert.equal(openapi.openapi, '3.0.3');
  assert.deepEqual(
    Object.keys(openapi.paths).sort(),
    Object.keys(implementedOperations).sort()
  );

  for (const [route, methods] of Object.entries(implementedOperations)) {
    for (const method of methods) {
      const operation = openapi.paths[route][method];
      assert.ok(operation, `${method.toUpperCase()} ${route} está documentado`);
      assert.ok(operation.summary, `${method.toUpperCase()} ${route} tiene resumen`);
      assert.ok(Object.keys(operation.responses).length > 0);
      for (const [status, response] of Object.entries(operation.responses)) {
        assert.match(status, /^\d{3}$/);
        assert.ok(response.description || response.$ref, `${method.toUpperCase()} ${route} ${status}`);
      }
    }
  }

  assert.equal(openapi.components.schemas.Comment.properties.isVisible.type, 'boolean');
  assert.match(openapi.components.schemas.Comment.properties.isVisible.description, /virtual/i);
  assert.equal(openapi.components.schemas.Post.properties.description.type, 'string');
  assert.equal(openapi.components.schemas.Tag.properties.name.type, 'string');
  assert.equal(openapi.components.schemas.UserInput.properties.nickName.maxLength, 255);
  assert.equal(openapi.components.schemas.TagInput.properties.name.maxLength, 255);
  assert.equal(openapi.components.schemas.PostInput.properties.images.items.maxLength, 255);
  assert.equal(
    openapi.components.schemas.PostInput.properties.images.items.description,
    'URL http o https'
  );
  assert.equal(openapi.components.schemas.ImageInput.properties.url.maxLength, 255);
  assert.equal(
    openapi.components.schemas.ImageInput.properties.url.description,
    'URL http o https'
  );
  assert.equal(
    openapi.paths['/api/posts/comments/{id}'].put.description,
    'un comentario vencido está oculto y responde 404; solo puede eliminarse'
  );
  assert.equal(openapi.components.schemas.Error.properties.details.type, 'array');
  assert.equal(openapi.components.schemas.InternalServerError.properties.error.type, 'string');
  assert.equal(openapi.components.schemas.InternalServerError.properties.details, undefined);
  assert.equal(
    openapi.components.responses.InternalError.content['application/json'].schema.$ref,
    '#/components/schemas/InternalServerError'
  );
  assert.ok(openapi.paths['/api/posts/{postId}/images/upload'].post.responses['413']);
  assert.ok(!openapi.paths['/api/posts/{postId}/imagenes']);
});

test('Postman collection contains expected errors and explicitly cleans test tags', () => {
  const requests = collectRequests(collection.item);
  const requestNames = requests.map(({ name }) => name);

  assert.ok(requestNames.includes('Crear usuario duplicado - espera 400'));
  assert.ok(requestNames.includes('Obtener usuario con ID inválido - espera 400'));
  assert.ok(requestNames.includes('Crear comentario con usuario inexistente - espera 404'));

  const cleanupFolder = collection.item.find(item => item.name === '06 - Limpieza');
  assert.ok(cleanupFolder);
  const cleanupRequests = collectRequests(cleanupFolder.item);
  assert.ok(cleanupRequests.some(({ request }) => (
    request.method === 'DELETE' && request.url === '{{baseUrl}}/api/tags/{{tagId}}'
  )));
});
