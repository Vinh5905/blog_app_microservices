import React, { useState } from 'react';
import { Link, useLocation, useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function Login({ register = false }) {
  const { login, signup, authenticated } = useAuth();
  const { state } = useLocation();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const destination = state?.from || '/';
  if (authenticated) return <Navigate replace to={destination} />;
  async function submit(event) {
    event.preventDefault();
    const { username, password, email } = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    try {
      if (register) {
        await signup(username, email, password);
        navigate('/login', { state: { ...state, created: true } });
      } else {
        await login(username, password);
        navigate(destination, { replace: true });
      }
    } catch (e) {
      setBusy(false);
      setError(
        register
          ? e.response?.status === 409
            ? 'Username or email already taken.'
            : 'Registration failed. Please try again.'
          : 'Login failed. Please check your credentials.',
      );
    }
  }
  return (
    <section className="panel">
      <small>BlogApp / Membership</small>
      <h1>{register ? 'Join the journal' : 'Welcome back'}</h1>
      {!register && state?.created && (
        <p role="status">Account created. Log in to start reading.</p>
      )}
      <form onSubmit={submit}>
        <label>
          Username
          <input name="username" autoComplete="username" required minLength={3} maxLength={50} />
        </label>
        {register && (
          <label>
            Email
            <input name="email" type="email" autoComplete="email" required maxLength={255} />
          </label>
        )}
        <label>
          Password
          <input
            name="password"
            type="password"
            autoComplete={register ? 'new-password' : 'current-password'}
            required
            minLength={8}
            maxLength={72}
          />
        </label>
        {register && <small>Use 8–72 characters.</small>}
        {error && <p role="alert">{error}</p>}
        <button disabled={busy}>
          {busy ? 'Please wait…' : register ? 'Create account' : 'Login'}
        </button>
        <Link to={register ? '/login' : '/signup'} state={{ from: state?.from }}>
          {register ? 'Already a member? Log in' : 'Create an account'}
        </Link>
      </form>
    </section>
  );
}
