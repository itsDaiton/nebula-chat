import { screen } from '@testing-library/react';
import { getGetProfileImageSettingsMockHandler } from '@/libs/api/generated/profile-image/profile-image.msw';
import { usePasswordVisibilityStore } from '@/modules/auth/stores/usePasswordVisibilityStore';
import { usePasswordChangeStore } from '@/modules/settings/stores/usePasswordChangeStore';
import { useSettingsDialogStore } from '@/modules/settings/stores/useSettingsDialogStore';
import { useTwoFactorSetupStore } from '@/modules/settings/stores/useTwoFactorSetupStore';
import type { SettingsSectionId } from '@/modules/settings/types/types';
import { resources } from '@/resources';
import { serveChatPage } from '@/test/chat';
import { server } from '@/test/msw';
import { renderRoute } from '@/test/renderRoute';
import { beforeEach, vi } from 'vitest';

// The real pages these flows land on.
export const AUTH_PAGE = resources.auth.signIn.title;
export const CHAT_PAGE = resources.chat.composer.label;
export const { fields } = resources.auth;
export const { changePassword, profile, account } = resources.settings;

export const renderPage = async (section: SettingsSectionId) => {
  useSettingsDialogStore.setState({ isOpen: true, section });
  return renderRoute('/');
};

/** Resets what the settings tests share: mocks, the image settings, the chat page and the dialog and form stores. */
export const setUpSettingsTests = () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    server.use(getGetProfileImageSettingsMockHandler({ uploadsEnabled: true }));
    serveChatPage();
    usePasswordVisibilityStore.setState({ visibleFields: {} });
    useSettingsDialogStore.setState({ isOpen: false, section: 'profile', query: '' });
    usePasswordChangeStore.setState({ isPasswordFormOpen: false });
    useTwoFactorSetupStore.getState().reset();
  });
};

export const nameField = () => screen.getByRole('textbox', { name: profile.name.label });
