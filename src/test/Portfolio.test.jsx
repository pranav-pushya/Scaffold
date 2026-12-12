import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Portfolio from '../pages/Portfolio/Portfolio.jsx';

const { getPublicPortfolio, loadProfile, loadProjects, projects } = vi.hoisted(() => ({
  getPublicPortfolio: vi.fn(),
  loadProfile: vi.fn().mockResolvedValue(null),
  loadProjects: vi.fn().mockResolvedValue([]),
  projects: [
    { id: 'done', title: 'Released Compiler', status: 'Done' },
    { id: 'legacy', title: 'Released Dashboard', status: 'Completed' },
    { id: 'draft', title: 'Draft Project', status: 'In Progress' },
    { id: 'todo', title: 'Future Project', status: 'To-Do' },
  ],
}));

vi.mock('../hooks/useAuth.js', () => ({ useAuth: () => ({ currentUser: { uid: 'owner' } }) }));
vi.mock('../hooks/useProfile.js', () => ({ useProfile: () => ({ profile: {}, loadProfile }) }));
vi.mock('../hooks/useTracker.js', () => ({ useTracker: () => ({ projects, loadProjects }) }));
vi.mock('../firebase/firestoreService.js', () => ({
  getPublicPortfolio,
  getPortfolioVisibility: vi.fn(),
  fetchWithTimeout: (promise) => promise,
}));

function openPortfolio(path) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/portfolio" element={<Portfolio />} />
        <Route path="/u/:userId" element={<Portfolio />} />
      </Routes>
    </MemoryRouter>
  );
}

afterEach(() => vi.clearAllMocks());

it('shows only finished projects in the owner preview', async () => {
  openPortfolio('/portfolio');
  expect(await screen.findByText('Released Compiler')).toBeInTheDocument();
  expect(screen.getByText('Released Dashboard')).toBeInTheDocument();
  expect(screen.queryByText('Draft Project')).not.toBeInTheDocument();
  expect(screen.queryByText('Future Project')).not.toBeInTheDocument();
});

it('renders the public profile and finished projects from the published view', async () => {
  getPublicPortfolio.mockResolvedValueOnce({ profile: { fullName: 'Public Author' }, projects });
  openPortfolio('/u/public-author');
  expect(await screen.findByRole('heading', { name: 'Public Author' })).toBeInTheDocument();
  expect(screen.getByText('Released Compiler')).toBeInTheDocument();
  expect(screen.queryByText('Draft Project')).not.toBeInTheDocument();
  expect(getPublicPortfolio).toHaveBeenCalledWith('public-author');
});

it('shows the unavailable state when Firestore denies a private link', async () => {
  getPublicPortfolio.mockRejectedValueOnce(Object.assign(new Error('Denied'), { code: 'permission-denied' }));
  openPortfolio('/u/private-author');
  expect(await screen.findByRole('heading', { name: 'Portfolio Not Available' })).toBeInTheDocument();
  expect(screen.queryByText('Released Compiler')).not.toBeInTheDocument();
});
