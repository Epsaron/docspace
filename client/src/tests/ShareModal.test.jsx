import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ShareModal } from '../components/editor/ShareModal.jsx';
import { ToastProvider } from '../context/ToastContext.jsx';
import { shareService } from '../services/share.service.js';
import { userService } from '../services/user.service.js';

vi.mock('../services/share.service.js', () => ({
  shareService: {
    list: vi.fn(),
    share: vi.fn(),
    updatePermission: vi.fn(),
    revoke: vi.fn(),
  },
}));

vi.mock('../services/user.service.js', () => ({
  userService: {
    listEligible: vi.fn(),
    search: vi.fn(),
  },
}));

const sampleDoc = {
  _id: 'doc1',
  title: 'Architecture Doc',
  owner: { _id: 'u1', name: 'Alice Owner', email: 'alice@example.com' },
};

const sampleUsers = [
  { _id: 'u2', name: 'Bob Collab', email: 'bob@example.com', username: 'bob' },
  { _id: 'u3', name: 'Maya Chen', email: 'maya@example.com', username: 'maya' },
];

describe('ShareModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    userService.listEligible.mockResolvedValue(sampleUsers);
  });

  it('lists eligible registered users, filters via search, and shares by recipientId', async () => {
    shareService.list.mockResolvedValue([]);
    shareService.share.mockResolvedValue({
      _id: 'share1',
      permission: 'editor',
      sharedWith: { _id: 'u2', name: 'Bob Collab', email: 'bob@example.com', username: 'bob' },
    });

    const user = userEvent.setup();
    render(
      <ToastProvider>
        <ShareModal isOpen={true} onClose={vi.fn()} document={sampleDoc} onSharesChanged={vi.fn()} />
      </ToastProvider>
    );

    expect(await screen.findByText('Bob Collab')).toBeInTheDocument();
    expect(screen.getByText('Maya Chen')).toBeInTheDocument();
    expect(screen.getByText('@bob')).toBeInTheDocument();

    // Filter down to Bob
    await user.type(screen.getByLabelText(/search registered users/i), 'bob');
    expect(screen.queryByText('Maya Chen')).not.toBeInTheDocument();

    // Select Bob & choose Editor & Share
    await user.click(screen.getByRole('button', { name: /bob collab/i }));
    await user.selectOptions(screen.getByLabelText(/permission level/i), 'editor');
    await user.click(screen.getByRole('button', { name: /^share$/i }));

    await waitFor(() => {
      expect(shareService.share).toHaveBeenCalledWith('doc1', {
        recipientId: 'u2',
        permission: 'editor',
      });
    });

    expect(await screen.findByText(/shared with bob collab as editor/i)).toBeInTheDocument();
    // Bob is now marked as already shared and disabled from duplicate selection
    const userButtons = screen.getAllByRole('button', { name: /bob collab/i });
    const recipientRowButton = userButtons.find((btn) => btn.hasAttribute('aria-pressed'));
    expect(recipientRowButton).toBeDisabled();
  });

  it('shows helpful empty state when no other registered users exist', async () => {
    userService.listEligible.mockResolvedValue([]);
    shareService.list.mockResolvedValue([]);

    render(
      <ToastProvider>
        <ShareModal isOpen={true} onClose={vi.fn()} document={sampleDoc} onSharesChanged={vi.fn()} />
      </ToastProvider>
    );

    expect(await screen.findByText(/no other registered users yet/i)).toBeInTheDocument();
  });

  it('updates permission and revokes access for an existing collaborator', async () => {
    shareService.list.mockResolvedValue([
      {
        _id: 'share1',
        permission: 'viewer',
        sharedWith: { _id: 'u2', name: 'Bob Collab', email: 'bob@example.com', username: 'bob' },
      },
    ]);
    shareService.updatePermission.mockResolvedValue({
      _id: 'share1',
      permission: 'editor',
      sharedWith: { _id: 'u2', name: 'Bob Collab', email: 'bob@example.com', username: 'bob' },
    });
    shareService.revoke.mockResolvedValue({ revoked: true, shareId: 'share1' });

    const user = userEvent.setup();
    render(
      <ToastProvider>
        <ShareModal isOpen={true} onClose={vi.fn()} document={sampleDoc} onSharesChanged={vi.fn()} />
      </ToastProvider>
    );

    const permSelect = await screen.findByLabelText(/permission for bob collab/i);
    await user.selectOptions(permSelect, 'editor');

    await waitFor(() => {
      expect(shareService.updatePermission).toHaveBeenCalledWith('doc1', 'share1', 'editor');
    });

    await user.click(screen.getByLabelText(/revoke access for bob collab/i));

    await waitFor(() => {
      expect(shareService.revoke).toHaveBeenCalledWith('doc1', 'share1');
    });
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/only you have access/i)).toBeInTheDocument();
  });
});
