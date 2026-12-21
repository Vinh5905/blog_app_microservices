import test from 'node:test';
import assert from 'node:assert/strict';
import { seed } from './demo-data.mjs';

function fixture() {
  const accounts = new Map();
  const posts = [{ id: 1, username: 'original', title: 'Keep me' }];
  const comments = [];
  async function request(path, username, body) {
    switch (path) {
      case '/auth/signup':
        if (accounts.has(body.username)) return null;
        accounts.set(body.username, body);
        return body;
      case '/auth/login':
        return { token: body.username };
      case '/auth/user':
        return accounts.get(username);
      case '/post/getAllPosts':
        return posts.slice();
      case '/post/createPost':
        posts.push({ id: posts.length + 1, username, title: body.title, content: body.body });
        return posts.at(-1);
      case '/comment/addComment':
        comments.push({ ...body, username });
        return comments.at(-1);
      default:
        assert.match(path, /^\/comment\/getComments\/\d+$/);
        return comments.filter((c) => c.postId === Number(path.split('/').at(-1)));
    }
  }
  return { request, posts, comments };
}

test('two sequential runs preserve unrelated rows and create one demo set', async () => {
  const { request, posts, comments } = fixture();
  assert.deepEqual(await seed(request, 'fixture'), { accounts: 5, posts: 15, comments: 8 });
  assert.deepEqual(await seed(request, 'fixture'), { accounts: 0, posts: 0, comments: 0 });
  assert.equal(posts[0].title, 'Keep me');
  assert.equal(posts.length, 16);
  assert.equal(comments.length, 8);
  assert.ok(comments.some((c) => posts[c.postId - 1].username !== c.username));
});

for (const endpoint of ['/auth/signup', '/post/createPost', '/comment/addComment']) {
  test('resume after losing a successful response from ' + endpoint, async () => {
    const { request, posts, comments } = fixture();
    const interrupted = async (...args) => {
      const result = await request(...args);
      if (args[0] === endpoint) throw Error('Response lost');
      return result;
    };
    await assert.rejects(seed(interrupted, 'fixture'), /Response lost/);
    const expected = {
      accounts: endpoint === '/auth/signup' ? 4 : 0,
      posts: 16 - posts.length,
      comments: 8 - comments.length,
    };
    assert.deepEqual(await seed(request, 'fixture'), expected);
    assert.equal(new Set(posts.map((p) => p.title)).size, 16);
    assert.equal(posts.length, 16);
    assert.equal(new Set(comments.map((c) => c.content)).size, 8);
    assert.equal(comments.length, 8);
  });
}

test('a conflicting article is preserved and receives no new replies', async () => {
  const { request, posts, comments } = fixture();
  await seed(request, 'fixture');
  posts[1].content = 'Local changes';
  comments.length = 0;
  await assert.rejects(seed(request, 'fixture'), /Existing post differs/);
  assert.equal(posts[1].content, 'Local changes');
  assert.equal(posts.length, 16);
  assert.equal(comments.length, 0);
});
