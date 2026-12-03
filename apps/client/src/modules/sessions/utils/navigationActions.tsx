import { FolderIcon, SearchIcon, SparklesIcon, SquarePenIcon } from 'lucide-react';
import type { NavigationAction } from '@/modules/sessions/types/types';
import { resources } from '@/resources';
import { SHORTCUTS } from '@/shared/config/shortcuts';

export const navigationActions: NavigationAction[] = [
  {
    id: 'new-chat',
    icon: <SquarePenIcon />,
    label: resources.sidebar.newChat,
    action: 'newChat',
    shortcut: SHORTCUTS.newChat,
  },
  {
    id: 'search',
    icon: <SearchIcon />,
    label: resources.sidebar.searchChats,
    action: 'search',
    shortcut: SHORTCUTS.search,
  },
  {
    id: 'files',
    icon: <FolderIcon />,
    label: resources.sidebar.files,
    action: 'files',
    isSoon: true,
  },
  {
    id: 'ai-studio',
    icon: <SparklesIcon />,
    label: resources.sidebar.aiStudio,
    action: 'aiStudio',
    isSoon: true,
  },
];
