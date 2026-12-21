import React, { useCallback } from 'react';
import { useAuth } from '../hooks/useAuth';
import createCommentService from '../api/commentService';
import useResource from '../hooks/useResource';
import { Meta } from './PostList';
import { Remove } from './Remove';
import AddComment from './AddComment';

export default function ViewComments({ postId }) {
  const { getAuthToken, username } = useAuth();
  const load = useCallback(
    () => createCommentService(getAuthToken).getComments(postId),
    [getAuthToken, postId],
  );
  const { data, error, retry } = useResource(load);
  return (
    <section className="discussion">
      <h2>Discussion {data && '(' + data.length + ')'}</h2>
      {error ? (
        <p role="alert">
          Cannot load comments. <button onClick={retry}>Retry</button>
        </p>
      ) : !data ? (
        <p role="status">Loading comments…</p>
      ) : (
        <>
          <AddComment postId={postId} onAdded={retry} />
          {!data.length && <p>No comments yet. Start the conversation.</p>}
          {data.map((comment) => (
            <article key={comment.id}>
              <Meta item={comment} />
              <p>{comment.content}</p>
              {comment.username === username && (
                <Remove
                  kind="comment"
                  onDelete={async () => {
                    await createCommentService(getAuthToken).deleteComment(comment.id);
                    retry();
                  }}
                />
              )}
            </article>
          ))}
        </>
      )}
    </section>
  );
}
