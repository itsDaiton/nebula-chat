import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { offerSettingsForInvalidKey } from '@/modules/chat/streaming/offerSettingsForInvalidKey';
import { useSettingsDialogStore } from '@/modules/settings/stores/useSettingsDialogStore';

vi.mock('sonner', () => ({ toast: { error: vi.fn() } }));

beforeEach(() => {
  vi.clearAllMocks();
  useSettingsDialogStore.setState({ isOpen: false, section: 'profile' });
});

describe('offerSettingsForInvalidKey', () => {
  it('toasts the message with an action that opens the API keys section', () => {
    offerSettingsForInvalidKey('Your openai API key cannot be used.');

    const [message, options] = vi.mocked(toast.error).mock.calls[0]!;
    expect(message).toBe('Your openai API key cannot be used.');
    const action = options?.action as unknown as { onClick: () => void };
    action.onClick();
    expect(useSettingsDialogStore.getState()).toMatchObject({ isOpen: true, section: 'keys' });
  });
});
