import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AppDialogHost, confirmDialog, promptDialog } from '@/components/AppDialogs';

describe('In-site confirmation boxes', () => {
  it('shows queued boxes one at a time and returns each answer', async () => {
    render(<AppDialogHost />);
    let first: Promise<boolean> = Promise.resolve(false);
    let second: Promise<string | null> = Promise.resolve(null);
    act(() => {
      first = confirmDialog({ title: 'Xóa đơn?', confirmText: 'Xóa' });
      second = promptDialog({ title: 'Số coin mới', defaultValue: '80' });
    });
    expect(await screen.findByRole('alertdialog', { name: 'Xóa đơn?' })).toBeTruthy();
    expect(screen.queryByRole('alertdialog', { name: 'Số coin mới' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Xóa' }));
    await expect(first).resolves.toBe(true);
    expect(await screen.findByRole('alertdialog', { name: 'Số coin mới' })).toBeTruthy();
    const input = screen.getByDisplayValue('80');
    fireEvent.change(input, { target: { value: '90' } });
    fireEvent.click(screen.getByRole('button', { name: 'Đồng ý' }));
    await expect(second).resolves.toBe('90');
  });
});
