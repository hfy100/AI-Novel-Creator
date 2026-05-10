import { describe, it, expect } from 'vitest';
import { renderWithProviders } from '@/test/utils';
import { GenreBadge } from '@/components/shared/GenreBadge';

describe('GenreBadge', () => {
  it('renders known genre', () => {
    const { getByText } = renderWithProviders(<GenreBadge genre="fantasy" />);
    expect(getByText('玄幻')).toBeInTheDocument();
  });

  it('renders scifi genre', () => {
    const { getByText } = renderWithProviders(<GenreBadge genre="scifi" />);
    expect(getByText('科幻')).toBeInTheDocument();
  });

  it('renders unknown genre as raw value', () => {
    const { getByText } = renderWithProviders(<GenreBadge genre="unknown" />);
    expect(getByText('unknown')).toBeInTheDocument();
  });
});
