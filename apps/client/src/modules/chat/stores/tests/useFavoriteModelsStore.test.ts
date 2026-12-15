import { beforeEach, describe, expect, it } from 'vitest';
import { useFavoriteModelsStore } from '@/modules/chat/stores/useFavoriteModelsStore';

// Renaming the key would silently lose every user's favorites, so the test pins it.
const STORAGE_KEY = 'nebula-favorite-models';

describe('useFavoriteModelsStore', () => {
  beforeEach(() => {
    localStorage.clear();
    useFavoriteModelsStore.setState({ favorites: [] });
  });

  it('toggles a Model on, keeping the order it was favorited in', () => {
    const { toggleFavorite } = useFavoriteModelsStore.getState();

    toggleFavorite('gpt-5');
    toggleFavorite('gpt-4o');

    expect(useFavoriteModelsStore.getState().favorites).toEqual(['gpt-5', 'gpt-4o']);
  });

  it('toggles a favorite off without disturbing the others', () => {
    useFavoriteModelsStore.setState({ favorites: ['gpt-5', 'gpt-4o', 'gpt-4.1'] });

    useFavoriteModelsStore.getState().toggleFavorite('gpt-4o');

    expect(useFavoriteModelsStore.getState().favorites).toEqual(['gpt-5', 'gpt-4.1']);
  });

  it('brings the favorites back on the next visit', async () => {
    useFavoriteModelsStore.getState().toggleFavorite('gpt-5');
    const saved = localStorage.getItem(STORAGE_KEY);
    // A reload starts from the initial state, then rehydrates from what this visit saved.
    useFavoriteModelsStore.setState({ favorites: [] });
    localStorage.setItem(STORAGE_KEY, saved ?? '');

    await useFavoriteModelsStore.persist.rehydrate();

    expect(useFavoriteModelsStore.getState().favorites).toEqual(['gpt-5']);
  });
});
