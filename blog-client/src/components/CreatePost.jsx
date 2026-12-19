import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import createPostService from '../api/postService';
import createCommentService from '../api/commentService';

export function Editor({ postId, onAdded }) {
  const { username, getAuthToken } = useAuth();
  const navigate = useNavigate();
  const key = JSON.stringify(['draft', username, postId]);
  const [draft, setDraft] = useState(
    () => JSON.parse(sessionStorage.getItem(key)) || { title: '', body: '' },
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  function edit(e) {
    const next = { ...draft, [e.target.name]: e.target.value };
    setDraft(next);
    sessionStorage.setItem(key, JSON.stringify(next));
  }
  async function submit(event) {
    event.preventDefault();
    if (!draft.body.trim() || (!postId && !draft.title.trim()))
      return setError('Please fill in all fields.');
    setBusy(true);
    setError('');
    try {
      if (postId) {
        await createCommentService(getAuthToken).addComment({ postId, content: draft.body });
        sessionStorage.removeItem(key);
        onAdded();
      } else {
        const post = await createPostService(getAuthToken).createPost(draft);
        sessionStorage.removeItem(key);
        navigate('/posts/' + post.id, { replace: true });
      }
    } catch {
      setError('Could not publish. Your draft is still here.');
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit}>
      {!postId && (
        <label>
          Title
          <input
            required
            name="title"
            maxLength={255}
            value={draft.title}
            onChange={edit}
            disabled={busy}
          />
        </label>
      )}
      <label>
        {postId ? 'Your comment' : 'Article'}
        {!postId && (
          <small style={{ display: 'block' }}>
            Start a line with ## and a space for a section heading.
          </small>
        )}
        <textarea
          required
          name="body"
          rows={postId ? 3 : 15}
          disabled={busy}
          maxLength={10000}
          value={draft.body}
          onChange={edit}
        />
      </label>
      <small>
        {draft.body.length} / 10000
      </small>
      {error && <p role="alert">{error}</p>}
      <button disabled={busy}>
        {busy ? 'Publishing…' : postId ? 'Post comment' : 'Publish post →'}
      </button>
    </form>
  );
}

export default function CreatePost() {
  return (
    <section className="reader">
      <small>Editor</small>
      <h1>New post</h1>
      <Editor />
    </section>
  );
}
