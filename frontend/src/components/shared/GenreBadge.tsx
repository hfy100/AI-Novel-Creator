import { Badge } from '@/components/ui/badge';
import { GENRE_MAP } from '@/constants/genres';

interface GenreBadgeProps {
  genre: string | null;
}

export function GenreBadge({ genre }: GenreBadgeProps) {
  if (!genre) return null;
  const label = GENRE_MAP[genre] || genre;
  return <Badge variant="outline">{label}</Badge>;
}
