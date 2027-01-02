import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ProviderLogo } from '@/shared/components/brand/ProviderLogo';

describe('ProviderLogo', () => {
  it.each([
    ['openai', 'OpenAI'],
    ['anthropic', 'Anthropic'],
  ] as const)('names the %s mark for assistive technology', (provider, name) => {
    render(<ProviderLogo provider={provider} />);

    expect(screen.getByRole('img', { name })).toBeInTheDocument();
  });
});
