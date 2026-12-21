import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import PostList from './PostList';

export default function Home() {
  if (useAuth().authenticated) return <PostList />;
  return (
    <section className="cover">
      <div>
        <small>BlogApp / Engineering journal</small>
        <h1>
          Behind
          <br />
          the <em>build.</em>
        </h1>
        <p>
          Read the decisions behind the code, from a stubborn query to a smoother release. Share
          what worked in your own projects.
        </p>
        <div className="row">
          <Link className="button" to="/signup">
            Create account →
          </Link>
          <Link to="/login">Log in to read</Link>
        </div>
      </div>
      <svg viewBox="0 0 360 360" aria-hidden="true">
        <defs>
          <pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse">
            <circle cx="4" cy="4" r="1.5" fill="#9991ca" />
          </pattern>
        </defs>
        <rect width="360" height="360" fill="url(#dots)" />
        <g stroke="#201c42" strokeWidth="4" strokeLinejoin="round">
          <circle cx="273" cy="85" r="58" fill="#ff774a" />
          {[110, 55, 0].map((y, i) => (
            <g key={y} transform={'translate(0 ' + y + ')'}>
              <path d="M28 128l152-76 152 76v18l-152 76-152-76Z" fill="#201c42" />
              <path d="M28 128l152-76 152 76-152 76Z" fill={['#ffbd47', '#47dac0', '#9682ff'][i]} />
            </g>
          ))}
          <path
            d="M144 109l-38 19 38 19m72-38 38 19-38 19m-17-52-38 66"
            fill="none"
            strokeWidth="10"
          />
        </g>
      </svg>
    </section>
  );
}
