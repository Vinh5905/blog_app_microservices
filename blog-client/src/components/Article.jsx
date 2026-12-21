import React, { useCallback } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import useResource from '../hooks/useResource';
import createPostService from '../api/postService';
import { Meta } from './PostList';
import ViewComments from './ViewComments';

import { Remove } from './Remove';

export default function Article() {
  const { id } = useParams();
  const { getAuthToken, username } = useAuth();
  const navigate = useNavigate();
  const load = useCallback(
    () =>
      /^\d+$/.test(id)
        ? createPostService(getAuthToken).getPost(id)
        : Promise.reject({ response: { status: 404 } }),
    [getAuthToken, id],
  );
  const { data: post, error, retry } = useResource(load);
  if (error)
    return (
      <section>
        <h1>{error === 404 ? 'Post not found' : 'Could not load post'}</h1>
        {error !== 404 && <button onClick={retry}>Retry</button>} <Link to="/">All posts</Link>
      </section>
    );
  if (!post) return <p role="status">Loading post…</p>;
  return (
    <div className="reader">
      <Link to="/">← All posts</Link>
      <article>
        <h1>{post.title}</h1>
        <div className="heading">
          <Meta item={post} />
          {username === post.username && (
            <Remove
              kind="post"
              onDelete={async () => {
                await createPostService(getAuthToken).deletePost(id);
                navigate('/', { replace: true });
              }}
            />
          )}
        </div>
        <div className="prose">
          {post.content
            .split(/^(## [^\r\n]*)$|\r?\n\r?\n+/m)
            .map(
              (block, i) =>
                block &&
                (block.startsWith('## ') ? (
                  <h2 key={i}>{block.slice(3)}</h2>
                ) : (
                  <p key={i}>{block.trim()}</p>
                )),
            )}
        </div>
      </article>
      <ViewComments postId={post.id} />
    </div>
  );
}
