import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import createPostService from '../api/postService';
import { useAuth } from '../hooks/useAuth';
import useResource from '../hooks/useResource';

const dates = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
export function Meta({ item }) {
  return (
    <div className="meta">
      <strong>@{item.username}</strong>
      {item.createdAt && (
        <time dateTime={new Date(item.createdAt).toISOString()}>
          {dates.format(new Date(item.createdAt))}
        </time>
      )}
    </div>
  );
}

export function excerpt(content) {
  const words = Array.from(content.replace(/^## /gm, '').replace(/\s+/g, ' ').trim());
  return words.length > 195 ? words.slice(0, 195).join('') + '…' : words.join('');
}

export default function PostList() {
  const { getAuthToken } = useAuth();
  const load = React.useMemo(() => createPostService(getAuthToken).getAllPosts, [getAuthToken]);
  const { data, error, retry } = useResource(load);
  const [author, filter] = useState('');
  if (error)
    return (
      <p role="alert">
        Could not load posts. <button onClick={retry}>Retry</button>
      </p>
    );
  if (!data) return <p role="status">Loading posts…</p>;
  const posts = data.filter((p) => !author || p.username === author);
  return (
    <>
      <small>Engineering journal</small>
      <div className="heading">
        <h1>
          Latest posts<em>.</em>
        </h1>
        <select
          aria-label="Filter by author"
          value={author}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">All authors</option>
          {[...new Set(data.map((p) => p.username))].sort().map((name) => (
            <option key={name} value={name}>
              @{name}
            </option>
          ))}
        </select>
      </div>
      {!posts.length && (
        <p>
          No posts yet. <Link to="/write">Write the first one</Link>
        </p>
      )}
      {posts.map((post) => (
        <article className="entry" key={post.id}>
          <Meta item={post} />
          <div>
            <h2>
              <Link to={'/posts/' + post.id}>{post.title}</Link>
            </h2>
            <p>{excerpt(post.content)}</p>
          </div>
        </article>
      ))}
    </>
  );
}
