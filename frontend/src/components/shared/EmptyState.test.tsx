import { describe, it, expect } from 'vitest';
import { renderWithProviders } from '@/test/utils';
import { EmptyState } from '@/components/shared/EmptyState';
import { Button } from '@/components/ui/button';

describe('EmptyState', () => {
  it('renders message', () => {
    const { getByText } = renderWithProviders(
      <EmptyState message="暂无数据" />
    );
    expect(getByText('暂无数据')).toBeInTheDocument();
  });

  it('renders description when provided', () => {
    const { getByText } = renderWithProviders(
      <EmptyState message="暂无章节" description="点击按钮创建第一个章节" />
    );
    expect(getByText('点击按钮创建第一个章节')).toBeInTheDocument();
  });

  it('renders action when provided', () => {
    const { getByText } = renderWithProviders(
      <EmptyState message="暂无数据" action={<Button>创建</Button>} />
    );
    expect(getByText('创建')).toBeInTheDocument();
  });

  it('renders default message', () => {
    const { getByText } = renderWithProviders(<EmptyState />);
    expect(getByText('暂无数据')).toBeInTheDocument();
  });
});
