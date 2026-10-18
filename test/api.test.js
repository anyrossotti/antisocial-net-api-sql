'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { PassThrough } = require('node:stream');
const { after, before, mock, test } = require('node:test');
const { Blob } = require('node:buffer');

const temporaryDirectory = path.join(
  os.tmpdir(),
  `anti-social-test-${process.pid}-${Date.now()}`
);

process.env.DB_DIALECT = 'sqlite';
process.env.DB_STORAGE = path.join(temporaryDirectory, 'test.sqlite');
process.env.DB_LOGGING = 'true';
process.env.COMMENT_EXPIRATION_MONTHS = '3';
process.env.IMAGE_STORAGE = 'local';

const app = require('../src/app');
const sequelize = require('../src/config/database');
const { Comment, Post_Images } = require('../src/models');
const { uploadDirectory } = require('../src/config/imageStorage');

let server;
let baseUrl;
let uploadedImageUrl;
let uploadedImageId;
let cloudinaryDeleteMock;
const databaseLogs = [];
const originalConsoleLog = console.log;

before(async () => {
  await fs.mkdir(temporaryDirectory, { recursive: true });
  await sequelize.sync();
  server = app.listen(0);
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  console.log = (...args) => {
    if (typeof args[0] === 'string' && args[0].startsWith('[DB] ')) {
      databaseLogs.push(args[0]);
      return;
    }
    originalConsoleLog(...args);
  };
});

after(async () => {
  console.log = originalConsoleLog;
  if (server) {
    await new Promise((resolve, reject) => {
      server.close(error => (error ? reject(error) : resolve()));
    });
  }
  await sequelize.close();
  await fs.rm(temporaryDirectory, { recursive: true, force: true });
});

const send = async (method, route, body) => {
  const options = { method };
  if (body !== undefined) {
    options.headers = { 'Content-Type': 'application/json' };
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`${baseUrl}${route}`, options);
  return {
    status: response.status,
    body: await response.json()
  };
};

test('API CRUD, validaciones, relaciones y registro de escrituras', async t => {
  const suffix = `${process.pid}_${Date.now()}`;
  let userId;
  let otherUserId;
  let postId;
  let commentId;
  let tagId;
  let postTagId;

  await t.test('usuarios y validaciones', async () => {
    let result = await send('POST', '/api/users', { nickName: `user_${suffix}` });
    assert.equal(result.status, 201);
    assert.equal(result.body.message, 'Usuario creado exitosamente');
    assert.equal(result.body.data.nickName, `user_${suffix}`);
    assert.equal(typeof result.body.data.id, 'number');
    assert.ok(result.body.data.createdAt);
    assert.ok(result.body.data.updatedAt);
    userId = result.body.data.id;

    result = await send('POST', '/api/users', { nickName: `other_${suffix}` });
    assert.equal(result.status, 201);
    otherUserId = result.body.data.id;

    let invalidUser = await send('POST', '/api/users', {});
    assert.equal(invalidUser.status, 400);
    assert.deepEqual(invalidUser.body.error, ['"nickName" es obligatorio']);
    assert.equal((await send('POST', '/api/users', { nickName: '   ' })).status, 400);
    assert.equal((await send('POST', '/api/users', {
      nickName: 'n'.repeat(256)
    })).status, 400);
    invalidUser = await send('POST', '/api/users', { nickName: `user_${suffix}` });
    assert.equal(invalidUser.status, 400);
    assert.equal(invalidUser.body.error, 'El nickName ya está en uso');
    const users = await send('GET', '/api/users');
    assert.equal(users.status, 200);
    assert.ok(Array.isArray(users.body.data));
    assert.ok(users.body.data.some(user => user.id === userId));
    const fetchedUser = await send('GET', `/api/users/${userId}`);
    assert.equal(fetchedUser.status, 200);
    assert.deepEqual(fetchedUser.body.data, users.body.data.find(user => user.id === userId));
    assert.equal((await send('GET', '/api/users/999999999')).status, 404);
    const invalidId = await send('GET', '/api/users/no-es-id');
    assert.equal(invalidId.status, 400);
    assert.deepEqual(invalidId.body.error, ['"id" debe ser un número']);
    assert.equal((await send('GET', '/api/users/999999999/posts')).status, 404);
    assert.equal((await send('PUT', `/api/users/${userId}`, {
      nickName: `updated_${suffix}`
    })).status, 200);
    assert.equal((await send('PUT', `/api/users/${userId}`, { nickName: ' ' })).status, 400);
    assert.equal((await send('PUT', `/api/users/${userId}`, {
      nickName: `other_${suffix}`
    })).status, 400);
    assert.equal((await send('PUT', '/api/users/999999999', {
      nickName: `missing_${suffix}`
    })).status, 404);
    assert.equal((await send('PUT', '/api/users/no-es-id', {
      nickName: `invalid_${suffix}`
    })).status, 400);
    assert.equal((await send('DELETE', '/api/users/999999999')).status, 404);
    assert.equal((await send('DELETE', '/api/users/no-es-id')).status, 400);
  });

  await t.test('publicaciones e imágenes', async () => {
    assert.equal((await send('GET', `/api/users/${userId}/posts`)).status, 200);
    assert.equal((await send('POST', `/api/users/${userId}/posts`, {})).status, 400);
    assert.equal((await send('POST', `/api/users/${userId}/posts`, {
      description: ' ',
      images: ['not-a-url']
    })).status, 400);
    assert.equal((await send('POST', `/api/users/${userId}/posts`, {
      description: `invalid_image_url_${suffix}`,
      images: ['javascript:alert(1)']
    })).status, 400);
    assert.equal((await send('POST', `/api/users/${userId}/posts`, {
      description: `long_image_url_${suffix}`,
      images: [`https://example.com/${'a'.repeat(250)}`]
    })).status, 400);
    assert.equal((await send('POST', `/api/users/${userId}/posts`, {
      description: `long_tag_${suffix}`,
      tags: ['t'.repeat(256)]
    })).status, 400);
    assert.equal((await send('POST', '/api/users/999999999/posts', {
      description: `orphan_${suffix}`
    })).status, 404);
    assert.equal((await send('POST', '/api/users/no-es-id/posts', {
      description: `invalid_${suffix}`
    })).status, 400);

    let result = await send('POST', `/api/users/${userId}/posts`, {
      description: `text_only_${suffix}`
    });
    assert.equal(result.status, 201);
    assert.equal(result.body.data.images.length, 0);
    const textOnlyPostId = result.body.data.id;

    result = await send('POST', `/api/users/${userId}/posts`, {
      description: `post_${suffix}`,
      images: [`https://example.com/${suffix}.png`],
      tags: [`tag_post_${suffix}`]
    });
    assert.equal(result.status, 201);
    assert.equal(result.body.data.description, `post_${suffix}`);
    assert.equal(result.body.data.userId, userId);
    assert.ok(result.body.data.publishedAt);
    assert.ok(!Object.hasOwn(result.body.data, 'descripcion'));
    assert.ok(Array.isArray(result.body.data.images));
    assert.ok(Array.isArray(result.body.data.tags));
    postId = result.body.data.id;
    assert.equal(result.body.data.images.length, 1);
    postTagId = result.body.data.tags[0].id;
    const createdImageId = result.body.data.images[0].id;
    assert.equal((await send('GET', `/api/posts/images/${createdImageId}`)).status, 200);
    assert.equal((await send('GET', '/api/posts/images/999999999')).status, 404);
    assert.equal((await send('GET', '/api/posts/images/no-es-id')).status, 400);

    const posts = await send('GET', '/api/posts');
    assert.equal(posts.status, 200);
    assert.ok(posts.body.data.some(post => post.id === postId));
    assert.equal((await send('GET', `/api/posts/${postId}`)).status, 200);
    assert.equal((await send('GET', '/api/posts/999999999')).status, 404);
    assert.equal((await send('GET', '/api/posts/no-es-id')).status, 400);
    assert.equal((await send('PUT', `/api/posts/${postId}`, {
      description: `updated_post_${suffix}`
    })).status, 200);
    assert.equal((await send('PUT', `/api/posts/${postId}`, { description: ' ' })).status, 400);
    assert.equal((await send('PUT', '/api/posts/999999999', {
      description: `missing_${suffix}`
    })).status, 404);
    assert.equal((await send('PUT', '/api/posts/no-es-id', {
      description: `invalid_${suffix}`
    })).status, 400);
    assert.equal((await send('DELETE', '/api/posts/999999999')).status, 404);
    assert.equal((await send('DELETE', '/api/posts/no-es-id')).status, 400);

    result = await send('POST', `/api/posts/${postId}/images`, {
      url: `https://example.com/extra_${suffix}.png`
    });
    assert.equal(result.status, 201);
    const addedImageId = result.body.data.id;
    assert.equal((await send('GET', `/api/posts/images/${addedImageId}`)).status, 200);
    assert.equal((await send('POST', `/api/posts/${postId}/images`, { url: 'bad-url' })).status, 400);
    assert.equal((await send('POST', `/api/posts/${postId}/images`, {
      url: 'javascript:alert(1)'
    })).status, 400);
    assert.equal((await send('POST', `/api/posts/${postId}/images`, {
      url: `https://example.com/${'a'.repeat(250)}`
    })).status, 400);
    assert.equal((await send('POST', '/api/posts/999999999/images', {
      url: `https://example.com/missing_${suffix}.png`
    })).status, 404);
    assert.equal((await send('POST', '/api/posts/no-es-id/images', {
      url: `https://example.com/invalid_${suffix}.png`
    })).status, 400);
    assert.equal((await send('DELETE', `/api/posts/images/${addedImageId}`)).status, 200);
    assert.equal((await send('GET', `/api/posts/images/${addedImageId}`)).status, 404);
    assert.equal((await send('DELETE', '/api/posts/images/999999999')).status, 404);
    assert.equal((await send('DELETE', '/api/posts/images/no-es-id')).status, 400);

    const missingFile = await fetch(`${baseUrl}/api/posts/${postId}/images/upload`, {
      method: 'POST'
    });
    assert.equal(missingFile.status, 400);
    assert.deepEqual(await missingFile.json(), {
      error: 'El archivo de imagen es obligatorio en el campo "image"'
    });

    const imageRequest = (post, content, type, filename = 'test.png') => {
      let form = new FormData();
      form.append('image', new Blob([content], { type }), filename);
      return fetch(`${baseUrl}/api/posts/${post}/images/upload`, {
        method: 'POST',
        body: form
      });
    };
    const unsupportedImage = await imageRequest(postId, 'not an image', 'text/plain', 'test.txt');
    assert.equal(unsupportedImage.status, 400);
    assert.deepEqual(await unsupportedImage.json(), {
      error: 'Solo se permiten imágenes JPEG, PNG, GIF o WebP'
    });
    const invalidImageContent = await imageRequest(postId, 'not a PNG', 'image/png');
    assert.equal(invalidImageContent.status, 400);
    assert.deepEqual(await invalidImageContent.json(), {
      error: 'El contenido del archivo no coincide con una imagen JPEG, PNG, GIF o WebP válida'
    });
    assert.equal((await imageRequest('999999999', Buffer.from([
      137, 80, 78, 71, 13, 10, 26, 10
    ]), 'image/png')).status, 404);
    const oversizedImage = await imageRequest(
      postId,
      Buffer.alloc(5 * 1024 * 1024 + 1),
      'image/png'
    );
    assert.equal(oversizedImage.status, 413);
    assert.deepEqual(await oversizedImage.json(), {
      error: 'La imagen supera el límite de 5 MB'
    });

    let form = new FormData();
    form.append('image', new Blob([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
    ], { type: 'image/png' }), 'test.png');
    result = await fetch(`${baseUrl}/api/posts/${postId}/images/upload`, {
      method: 'POST',
      body: form
    });
    assert.equal(result.status, 201);
    const upload = await result.json();
    uploadedImageUrl = upload.data.url;
    uploadedImageId = upload.data.id;
    assert.match(uploadedImageUrl, /^\/uploads\/[0-9a-f-]+\.png$/);
    assert.equal(upload.data.publicId, null);
    const localFilename = path.basename(uploadedImageUrl);
    await fs.access(path.join(uploadDirectory, localFilename));
    assert.equal((await send('DELETE', `/api/posts/images/${uploadedImageId}`)).status, 200);
    await assert.rejects(fs.access(path.join(uploadDirectory, localFilename)));
    assert.equal((await send('GET', `/api/posts/images/${uploadedImageId}`)).status, 404);

    process.env.IMAGE_STORAGE = 'cloudinary';
    process.env.CLOUDINARY_CLOUD_NAME = 'test';
    process.env.CLOUDINARY_API_KEY = 'test';
    process.env.CLOUDINARY_API_SECRET = 'test';
    const { cloudinary } = require('../src/config/cloudinary');
    mock.method(cloudinary.uploader, 'upload_stream', (options, callback) => {
      const stream = new PassThrough();
      stream.once('finish', () => callback(null, {
        secure_url: 'https://res.cloudinary.com/test/image/upload/anti-social/test.png',
        public_id: 'anti-social/test'
      }));
      return stream;
    });
    cloudinaryDeleteMock = mock.method(
      cloudinary.uploader,
      'destroy',
      async () => ({ result: 'ok' })
    );

    form = new FormData();
    form.append('image', new Blob([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
    ], { type: 'image/png' }), 'test.png');
    result = await fetch(`${baseUrl}/api/posts/${postId}/images/upload`, {
      method: 'POST',
      body: form
    });
    assert.equal(result.status, 201);
    const cloudUpload = await result.json();
    uploadedImageUrl = cloudUpload.data.url;
    uploadedImageId = cloudUpload.data.id;
    assert.equal(
      uploadedImageUrl,
      'https://res.cloudinary.com/test/image/upload/anti-social/test.png'
    );
    assert.equal(cloudUpload.data.publicId, 'anti-social/test');
    assert.equal((await send('DELETE', `/api/posts/images/${uploadedImageId}`)).status, 200);
    assert.equal((await send('GET', `/api/posts/images/${uploadedImageId}`)).status, 404);
    assert.equal(cloudinaryDeleteMock.mock.calls[0].arguments[0], 'anti-social/test');

    assert.equal((await send('DELETE', `/api/posts/${textOnlyPostId}`)).status, 200);
    assert.equal((await send('GET', `/api/posts/${textOnlyPostId}`)).status, 404);
  });

  await t.test('comments', async () => {
    assert.equal((await send('GET', '/api/posts/999999999/comments')).status, 404);
    assert.equal((await send('GET', '/api/posts/no-es-id/comments')).status, 400);
    assert.equal((await send('POST', `/api/posts/${postId}/comments`, {
      content: '',
      userId: otherUserId
    })).status, 400);
    assert.equal((await send('POST', `/api/posts/${postId}/comments`, {
      content: `missing_user_${suffix}`
    })).status, 400);
    assert.equal((await send('POST', `/api/posts/${postId}/comments`, {
      content: `invalid_user_${suffix}`,
      userId: 'not-an-id'
    })).status, 400);
    assert.equal((await send('POST', `/api/posts/${postId}/comments`, {
      content: `missing_user_${suffix}`,
      userId: 999999999
    })).status, 404);
    assert.equal((await send('POST', '/api/posts/999999999/comments', {
      content: `missing_post_${suffix}`,
      userId: otherUserId
    })).status, 404);

    let result = await send('POST', `/api/posts/${postId}/comments`, {
      content: `comment_${suffix}`,
      userId: otherUserId
    });
    assert.equal(result.status, 201);
    assert.equal(result.body.data.content, `comment_${suffix}`);
    assert.equal(result.body.data.userId, otherUserId);
    assert.equal(result.body.data.postId, postId);
    assert.ok(result.body.data.createdAt);
    assert.equal(typeof result.body.data.isVisible, 'boolean');
    commentId = result.body.data.id;
    assert.equal((await send('GET', `/api/posts/comments/${commentId}`)).status, 200);
    const visibleComments = await send('GET', `/api/posts/${postId}/comments`);
    assert.equal(visibleComments.status, 200);
    assert.ok(visibleComments.body.data.some(comment => comment.id === commentId));
    assert.equal((await send('GET', '/api/posts/comments/999999999')).status, 404);
    assert.equal((await send('GET', '/api/posts/comments/no-es-id')).status, 400);
    assert.equal((await send('PUT', `/api/posts/comments/${commentId}`, {
      content: `updated_comment_${suffix}`
    })).status, 200);
    assert.equal((await send('PUT', `/api/posts/comments/${commentId}`, {
      content: ' '
    })).status, 400);
    assert.equal((await send('PUT', '/api/posts/comments/999999999', {
      content: `missing_${suffix}`
    })).status, 404);
    assert.equal((await send('PUT', '/api/posts/comments/no-es-id', {
      content: `invalid_${suffix}`
    })).status, 400);
    assert.equal((await send('DELETE', `/api/posts/comments/${commentId}`)).status, 200);
    assert.equal((await send('GET', `/api/posts/comments/${commentId}`)).status, 404);
    assert.equal((await send('DELETE', '/api/posts/comments/999999999')).status, 404);
    assert.equal((await send('DELETE', '/api/posts/comments/no-es-id')).status, 400);

    const expiredComment = await Comment.create({
      content: `expired_comment_${suffix}`,
      postId,
      userId: otherUserId,
      createdAt: new Date(0)
    });

    const changingWindowComment = await Comment.create({
      content: `changing_window_${suffix}`,
      postId,
      userId: otherUserId,
      createdAt: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000)
    });
    const originalExpirationMonths = process.env.COMMENT_EXPIRATION_MONTHS;
    try {
      process.env.COMMENT_EXPIRATION_MONTHS = '3';
      let changingWindowResult = await send('GET', `/api/posts/${postId}/comments`);
      assert.ok(changingWindowResult.body.data.some(comment => comment.id === changingWindowComment.id));
      process.env.COMMENT_EXPIRATION_MONTHS = '1';
      changingWindowResult = await send('GET', `/api/posts/${postId}/comments`);
      assert.ok(changingWindowResult.body.data.every(comment => comment.id !== changingWindowComment.id));
    } finally {
      process.env.COMMENT_EXPIRATION_MONTHS = originalExpirationMonths;
    }

    const expiredLookup = await send('GET', `/api/posts/comments/${expiredComment.id}`);
    assert.equal(expiredLookup.status, 404);
    assert.deepEqual(expiredLookup.body, { error: 'Comentario no encontrado' });

    const listedComments = await send('GET', `/api/posts/${postId}/comments`);
    assert.equal(listedComments.status, 200);
    assert.ok(listedComments.body.data.every(comment => comment.id !== expiredComment.id));

    const post = await send('GET', `/api/posts/${postId}`);
    assert.equal(post.status, 200);
    assert.ok(post.body.data.comments.every(comment => comment.id !== expiredComment.id));

    const posts = await send('GET', '/api/posts');
    assert.equal(posts.status, 200);
    assert.ok(posts.body.data.every(postItem => (
      postItem.comments.every(comment => comment.id !== expiredComment.id)
    )));

    const userPosts = await send('GET', `/api/users/${userId}/posts`);
    assert.equal(userPosts.status, 200);
    assert.ok(userPosts.body.data.every(userPost => (
      userPost.comments.every(comment => comment.id !== expiredComment.id)
    )));
    const expiredUpdate = await send('PUT', `/api/posts/comments/${expiredComment.id}`, {
      content: `cannot_update_expired_${suffix}`
    });
    assert.equal(expiredUpdate.status, 404);
    assert.deepEqual(expiredUpdate.body, expiredLookup.body);
    assert.equal((await send('DELETE', `/api/posts/comments/${expiredComment.id}`)).status, 200);
  });

  await t.test('etiquetas y asociación con publicaciones', async () => {
    assert.equal((await send('POST', '/api/tags', {})).status, 400);
    assert.equal((await send('POST', '/api/tags', { name: '  ' })).status, 400);
    assert.equal((await send('POST', '/api/tags', {
      name: 't'.repeat(256)
    })).status, 400);
    let result = await send('POST', '/api/tags', { name: `tag_${suffix}` });
    assert.equal(result.status, 201);
    assert.equal(result.body.data.name, `tag_${suffix}`);
    assert.ok(!Object.hasOwn(result.body.data, 'nombre'));
    tagId = result.body.data.id;

    assert.equal((await send('POST', '/api/tags', {
      name: `tag_${suffix}`
    })).status, 400);
    const tags = await send('GET', '/api/tags');
    assert.equal(tags.status, 200);
    assert.ok(tags.body.data.some(tag => tag.id === tagId));
    assert.equal((await send('GET', `/api/tags/${tagId}`)).status, 200);
    assert.equal((await send('GET', '/api/tags/999999999')).status, 404);
    assert.equal((await send('GET', '/api/tags/no-es-id')).status, 400);
    const unassociatedPosts = await send('GET', `/api/tags/${tagId}/posts`);
    assert.equal(unassociatedPosts.status, 200);
    assert.deepEqual(unassociatedPosts.body.data, []);
    assert.equal((await send('GET', '/api/tags/999999999/posts')).status, 404);
    assert.equal((await send('GET', '/api/tags/no-es-id/posts')).status, 400);
    assert.equal((await send('POST', `/api/posts/${postId}/tags`, {})).status, 400);
    assert.equal((await send('POST', '/api/posts/999999999/tags', {
      name: `tag_${suffix}`
    })).status, 404);
    assert.equal((await send('POST', '/api/posts/no-es-id/tags', {
      name: `tag_${suffix}`
    })).status, 400);
    assert.equal((await send('POST', `/api/posts/${postId}/tags`, {
      name: `tag_${suffix}`
    })).status, 200);
    const associatedPosts = await send('GET', `/api/tags/${tagId}/posts`);
    assert.ok(associatedPosts.body.data.some(post => post.id === postId));
    assert.equal((await send('DELETE', '/api/posts/999999999/tags/999999999')).status, 404);
    assert.equal((await send('DELETE', `/api/posts/${postId}/tags/999999999`)).status, 404);
    assert.equal((await send('DELETE', `/api/posts/no-es-id/tags/${tagId}`)).status, 400);
    assert.equal((await send('DELETE', `/api/posts/${postId}/tags/no-es-id`)).status, 400);
    assert.equal((await send('DELETE', `/api/posts/${postId}/tags/${tagId}`)).status, 200);
    assert.equal((await send('DELETE', `/api/posts/${postId}/tags/${tagId}`)).status, 200);
    assert.deepEqual((await send('GET', `/api/tags/${tagId}/posts`)).body.data, []);
    assert.equal((await send('PUT', `/api/tags/${tagId}`, {})).status, 400);
    assert.equal((await send('PUT', `/api/tags/${tagId}`, { name: ' ' })).status, 400);
    assert.equal((await send('PUT', `/api/tags/${tagId}`, {
      name: `tag_post_${suffix}`
    })).status, 400);
    assert.equal((await send('PUT', '/api/tags/999999999', {
      name: `missing_${suffix}`
    })).status, 404);
    assert.equal((await send('PUT', '/api/tags/no-es-id', {
      name: `invalid_${suffix}`
    })).status, 400);
    assert.equal((await send('PUT', `/api/tags/${tagId}`, {
      name: `updated_tag_${suffix}`
    })).status, 200);
    assert.equal((await send('DELETE', `/api/tags/${tagId}`)).status, 200);
    assert.equal((await send('GET', `/api/tags/${tagId}`)).status, 404);
    assert.equal((await send('DELETE', '/api/tags/999999999')).status, 404);
    assert.equal((await send('DELETE', '/api/tags/no-es-id')).status, 400);
  });

  await t.test('seguidores', async () => {
    assert.equal((await send('POST', `/api/users/${userId}/following/${userId}`)).status, 400);
    assert.equal((await send('POST', `/api/users/${userId}/following/no-es-id`)).status, 400);
    assert.equal((await send('POST', `/api/users/999999999/following/${otherUserId}`)).status, 404);
    assert.equal((await send('POST', `/api/users/${userId}/following/999999999`)).status, 404);
    assert.equal((await send('POST', `/api/users/${userId}/following/${otherUserId}`)).status, 201);
    assert.equal((await send('POST', `/api/users/${userId}/following/${otherUserId}`)).status, 400);
    const following = await send('GET', `/api/users/${userId}/following`);
    assert.equal(following.status, 200);
    assert.ok(following.body.data.some(user => user.id === otherUserId));
    assert.deepEqual(following.body.pagination, {
      page: 1,
      limit: 20,
      total: 1,
      totalPages: 1
    });
    const followers = await send('GET', `/api/users/${otherUserId}/followers`);
    assert.equal(followers.status, 200);
    assert.ok(followers.body.data.some(user => user.id === userId));
    assert.deepEqual(followers.body.pagination, {
      page: 1,
      limit: 20,
      total: 1,
      totalPages: 1
    });
    const paginatedFollowing = await send(
      'GET',
      `/api/users/${userId}/following?page=1&limit=1`
    );
    assert.equal(paginatedFollowing.status, 200);
    assert.equal(paginatedFollowing.body.data.length, 1);
    const invalidLimit = await send(
      'GET',
      `/api/users/${userId}/following?limit=101`
    );
    assert.equal(invalidLimit.status, 400);
    assert.deepEqual(invalidLimit.body.error, ['"limit" debe ser menor o igual a 100']);
    const invalidPage = await send(
      'GET',
      `/api/users/${userId}/following?page=0`
    );
    assert.equal(invalidPage.status, 400);
    assert.deepEqual(invalidPage.body.error, ['"page" debe ser mayor o igual a 1']);
    assert.equal((await send('GET', '/api/users/999999999/following')).status, 404);
    assert.equal((await send('GET', '/api/users/999999999/followers')).status, 404);
    assert.equal((await send('GET', '/api/users/no-es-id/following')).status, 400);
    assert.equal((await send('GET', '/api/users/no-es-id/followers')).status, 400);
    assert.equal((await send('DELETE', `/api/users/${userId}/following/${otherUserId}`)).status, 200);
    assert.equal((await send('DELETE', `/api/users/${userId}/following/${otherUserId}`)).status, 404);
    assert.equal((await send('DELETE', `/api/users/999999999/following/${otherUserId}`)).status, 404);
    assert.equal((await send('DELETE', `/api/users/${userId}/following/999999999`)).status, 404);
    assert.equal((await send('DELETE', `/api/users/no-es-id/following/${otherUserId}`)).status, 400);
    assert.equal((await send('DELETE', `/api/users/${userId}/following/no-es-id`)).status, 400);
  });

  await t.test('errores HTTP comunes', async () => {
    const malformedJson = await fetch(`${baseUrl}/api/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"nickName":'
    });
    assert.equal(malformedJson.status, 400);
    assert.deepEqual(await malformedJson.json(), { error: 'JSON inválido' });

    const missingRoute = await send('GET', '/api/esta-ruta-no-existe');
    assert.equal(missingRoute.status, 404);
    assert.deepEqual(missingRoute.body, { error: 'Ruta no encontrada' });
  });

  await t.test('limpieza y registro de SQL de escritura', async () => {
    const cascadeUser = await send('POST', '/api/users', {
      nickName: `cascade_${suffix}`
    });
    assert.equal(cascadeUser.status, 201);
    const cascadeUserId = cascadeUser.body.data.id;
    const cascadePost = await send('POST', `/api/users/${cascadeUserId}/posts`, {
      description: `cascade_post_${suffix}`,
      images: [`https://example.com/cascade_${suffix}.png`]
    });
    assert.equal(cascadePost.status, 201);
    const cascadePostId = cascadePost.body.data.id;
    const cascadeImageId = cascadePost.body.data.images[0].id;
    const cascadeComment = await send('POST', `/api/posts/${cascadePostId}/comments`, {
      content: `cascade_comment_${suffix}`,
      userId: otherUserId
    });
    assert.equal(cascadeComment.status, 201);
    const cascadeCommentId = cascadeComment.body.data.id;
    assert.equal((await send(
      'POST',
      `/api/users/${cascadeUserId}/following/${otherUserId}`
    )).status, 201);

    assert.equal((await send('DELETE', `/api/users/${cascadeUserId}`)).status, 200);
    assert.equal((await send('GET', `/api/posts/${cascadePostId}`)).status, 404);
    assert.equal((await send('GET', `/api/posts/images/${cascadeImageId}`)).status, 404);
    assert.equal((await send('GET', `/api/posts/comments/${cascadeCommentId}`)).status, 404);
    const remainingFollowers = await send('GET', `/api/users/${otherUserId}/followers`);
    assert.equal(remainingFollowers.status, 200);
    assert.ok(remainingFollowers.body.data.every(user => user.id !== cascadeUserId));

    assert.equal((await send('DELETE', `/api/posts/${postId}`)).status, 200);
    assert.equal((await send('GET', `/api/posts/${postId}`)).status, 404);
    assert.equal((await send('DELETE', `/api/tags/${postTagId}`)).status, 200);
    assert.equal((await send('DELETE', `/api/users/${userId}`)).status, 200);
    const incomingFollower = await send('POST', '/api/users', {
      nickName: `incoming_follower_${suffix}`
    });
    assert.equal(incomingFollower.status, 201);
    const incomingFollowerId = incomingFollower.body.data.id;
    assert.equal((await send(
      'POST',
      `/api/users/${incomingFollowerId}/following/${otherUserId}`
    )).status, 201);
    assert.equal((await send('DELETE', `/api/users/${otherUserId}`)).status, 200);
    const remainingFollowing = await send('GET', `/api/users/${incomingFollowerId}/following`);
    assert.equal(remainingFollowing.status, 200);
    assert.deepEqual(remainingFollowing.body.data, []);
    assert.equal((await send('DELETE', `/api/users/${incomingFollowerId}`)).status, 200);

    assert.ok(databaseLogs.some(sql => /\bINSERT\b/i.test(sql)), 'registra INSERT');
    assert.ok(databaseLogs.some(sql => /\bUPDATE\b/i.test(sql)), 'registra UPDATE');
    assert.ok(databaseLogs.some(sql => /\bDELETE\b/i.test(sql)), 'registra DELETE');
    assert.ok(
      databaseLogs.every(sql => !/\bSELECT\b/i.test(sql)),
      'omite las consultas de lectura'
    );
    assert.ok(uploadedImageUrl, 'se probó la carga de una imagen');
  });
});
