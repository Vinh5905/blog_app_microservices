import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './hooks/useAuth';
import Home from './components/Home';
import Login from './components/Login';
import SignUp from './components/SignUp';
import Navbar from './components/Navbar';
import CreatePost from './components/CreatePost';
import Article from './components/Article';
import './App.css';

function Journal() {
  const { authenticated, loading, expired, unavailable, retry } = useAuth();
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    document.querySelector('main')?.focus();
  }, [pathname, loading]);
  if (loading) return <p role="status">Checking session…</p>;
  if (unavailable)
    return (
      <main>
        Cannot check your session. <button onClick={retry}>Retry</button>
      </main>
    );
  const protect = (page) =>
    authenticated ? page : <Navigate replace to="/login" state={{ from: pathname }} />;
  return (
    <>
      <Navbar />
      <main tabIndex={-1}>
        {expired && <p role="alert">Session expired. Sign in again to continue.</p>}
        <Routes>
          <Route path="/" element={expired ? protect(<Home />) : <Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/write" element={protect(<CreatePost />)} />
          <Route path="/posts/:id" element={protect(<Article key={pathname} />)} />
          <Route path="*" element={<Navigate replace to="/" />} />
        </Routes>
      </main>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Journal />
      </BrowserRouter>
    </AuthProvider>
  );
}
