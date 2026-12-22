import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, Outlet } from 'react-router-dom';
import { DashboardPage } from '../pages/DashboardPage.jsx';
import { ToastProvider } from '../context/ToastContext.jsx';
import { documentService } from '../services/document.service.js';

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => ({
    user: { _id: 'u1', name: 'Alice Morgan', email: 'alice@example.com' },
  }),
}));

vi.mock('../services/document.service.js', () => ({
  documentService: {
    list: vi.fn(),
    listSharedWithMe: vi.fn(),
    listRecent: vi.fn(),
    listTrash: vi.fn(),
    rename: vi.fn(),
    remove: vi.fn(),
    restore: vi.fn(),
    emptyTrash: vi.fn(),
  },
}));

function renderDashboard(initialEntry = '/dashboard') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <ToastProvider>
        <Routes>
          <Route
            element={
              <Outlet
                context={{
                  openCreateDocument: vi.fn(),
                  openImportModal: vi.fn(),
                  creatingDoc: false,
                }}
              />
            }
          >
            <Route path="/dashboard" element={<DashboardPage />} />
          </Route>
        </Routes>
      </ToastProvider>
    </MemoryRouter>
  );
}

describe('DashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows empty state for a new user with no documents', async () => {
    documentService.list.mockResolvedValue([]);
    documentService.listSharedWithMe.mockResolvedValue([]);
    documentService.listRecent.mockResolvedValue([]);

    renderDashboard();

    expect(await screen.findByText(/welcome back, alice/i)).toBeInTheDocument();
    expect(await screen.findByText(/create your first document/i)).toBeInTheDocument();
  });

  it('renders owned and shared documents distinctly', async () => {
    const ownedDoc = {
      _id: 'd1',
      title: 'My Private Spec',
      preview: 'Draft content',
      permission: 'owner',
      owner: { _id: 'u1', name: 'Alice Morgan', email: 'alice@example.com' },
      updatedAt: new Date().toISOString(),
      sharedCount: 1,
    };
    const sharedDoc = {
      _id: 'd2',
      title: 'Team Onboarding',
      preview: 'Welcome aboard',
      permission: 'viewer',
      owner: { _id: 'u2', name: 'Maya Chen', email: 'maya@example.com' },
      updatedAt: new Date().toISOString(),
    };

    documentService.list.mockResolvedValue([ownedDoc]);
    documentService.listSharedWithMe.mockResolvedValue([sharedDoc]);
    documentService.listRecent.mockResolvedValue([ownedDoc, sharedDoc]);

    renderDashboard();

    await waitFor(() => {
      expect(screen.getAllByText('My Private Spec').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('Team Onboarding').length).toBeGreaterThanOrEqual(1);
    });
    expect(screen.getByText('Maya Chen')).toBeInTheDocument();
  });
});
