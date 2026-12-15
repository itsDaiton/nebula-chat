import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Button } from '@/shared/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/shared/components/ui/dialog';
import { resources } from '@/resources';
import { renderWithProviders } from '@/test/render';

const renderDialog = () =>
  renderWithProviders(
    <Dialog>
      <DialogTrigger render={<Button />}>Rename</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Rename session</DialogTitle>
          <DialogDescription>Give it a name you will find again.</DialogDescription>
        </DialogHeader>
        <input aria-label="Name" />
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>,
  );

describe('Dialog', () => {
  it('closes from its own close button', async () => {
    renderDialog();
    await userEvent.click(screen.getByRole('button', { name: 'Rename' }));
    await screen.findByRole('dialog');

    await userEvent.click(screen.getByRole('button', { name: resources.ui.close }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('offers a labelled close button in the footer', async () => {
    renderWithProviders(
      <Dialog open>
        <DialogContent showCloseButton={false}>
          <DialogTitle>Archived</DialogTitle>
          <DialogFooter showCloseButton />
        </DialogContent>
      </Dialog>,
    );

    expect(await screen.findByRole('button', { name: resources.ui.close })).toBeInTheDocument();
  });
});
