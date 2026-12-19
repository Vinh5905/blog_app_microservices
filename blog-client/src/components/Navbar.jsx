import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function Navbar() {
  const { authenticated, username, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <header>
      <nav aria-label="Main">
        <Link className="brand" to="/">
          <span aria-hidden="true">[ / ]</span> BlogApp
        </Link>
        {authenticated ? (
          <>
            <span className="identity">@{username}</span>
            <Link className="button" to="/write">
              + Write
            </Link>
            <button
              className="text"
              onClick={() => {
                React.startTransition(() => {
                  logout();
                  navigate('/', { replace: true });
                });
              }}
            >
              Log out
            </button>
          </>
        ) : (
          <>
            <Link to="/login">Login</Link>
            <Link className="button" to="/signup">
              Join
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}
