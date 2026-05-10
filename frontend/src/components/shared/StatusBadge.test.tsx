import { describe, it, expect } from 'vitest';
import { renderWithProviders } from '@/test/utils';
import { StatusBadge } from '@/components/shared/StatusBadge';

describe('StatusBadge', () => {
  it('renders draft status', () => {
    const { getByText } = renderWithProviders(<StatusBadge status="draft" />);
    expect(getByText('草稿')).toBeInTheDocument();
  });

  it('renders active status', () => {
    const { getByText } = renderWithProviders(<StatusBadge status="active" />);
    expect(getByText('进行中')).toBeInTheDocument();
  });

  it('renders completed status', () => {
    const { getByText } = renderWithProviders(<StatusBadge status="completed" />);
    expect(getByText('已完成')).toBeInTheDocument();
  });

  it('renders paused status', () => {
    const { getByText } = renderWithProviders(<StatusBadge status="paused" />);
    expect(getByText('已暂停')).toBeInTheDocument();
  });

  it('renders unknown status as active (fallback)', () => {
    const { getByText } = renderWithProviders(<StatusBadge status="unknown" />);
    expect(getByText('进行中')).toBeInTheDocument();
  });
});
