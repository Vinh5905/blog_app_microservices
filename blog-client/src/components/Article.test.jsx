import React from 'react';
import { beforeEach, expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import Article from './Article';
import { excerpt } from './PostList';

const { getPost, getComments } = vi.hoisted(() => ({ getPost: vi.fn(), getComments: vi.fn() }));
const getAuthToken = () => 'fixture';
vi.mock('../hooks/useAuth', () => ({ useAuth: () => ({ username: 'alice', getAuthToken }) }));
vi.mock('../api/postService', () => ({ default: () => ({ getPost }) }));
vi.mock('../api/commentService', () => ({ default: () => ({ getComments }) }));

beforeEach(() => {
  vi.clearAllMocks();
  getPost.mockResolvedValue({
    id: 42,
    username: 'bob',
    title: 'Tracing',
    content: 'Intro\n\n## Spans\nBody',
  });
  getComments.mockResolvedValue([{ id: 1, username: 'alice', content: 'Good example' }]);
});

function openArticle() {
  render(
    <MemoryRouter initialEntries={['/posts/42']}>
      <Routes>
        <Route path="/posts/:id" element={<Article />} />
      </Routes>
    </MemoryRouter>,
  );
}

test('direct URL loads the discussion and only shows owned actions', async () => {
  openArticle();
  expect(await screen.findByText('Good example')).toBeInTheDocument();
  expect(getPost).toHaveBeenCalledWith('42');
  expect(getComments).toHaveBeenCalledWith(42);
  expect(screen.getByRole('heading', { name: 'Spans' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Delete post' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Delete comment' })).toBeInTheDocument();
});

test('a missing article does not fetch orphaned comments', async () => {
  getPost.mockRejectedValueOnce({ response: { status: 404 } });
  openArticle();
  expect(await screen.findByText('Post not found')).toBeInTheDocument();
  expect(getComments).not.toHaveBeenCalled();
});

test('summaries preserve short text and limit long posts', () => {
  expect(excerpt('## Intro\n\nHello')).toBe('Intro Hello');
  expect(excerpt('x'.repeat(10000))).toBe('x'.repeat(195) + '…');
});
