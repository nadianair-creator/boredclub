import { useEffect } from 'react';
import { Link } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { Swords } from 'lucide-react';
import { toast } from 'sonner';
import { usePlayer } from '@/hooks/use-player';
import { playerKey } from '@/lib/arena-queries';
import { DAILY_POINTS, DAILY_REWARD, type PlayerState } from '@/lib/brawl';

/** The Arena link in the header; for a signed-in player it also shows their coins and announces the daily reward. */
export function CoinBadge({ className }: { className: string }) {
  const { userId, player } = usePlayer();
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!userId || (!player?.dailyAwarded && !player?.pointsDailyAwarded)) return;
    toast.success(`Daily reward: ${[player.dailyAwarded ? `+${DAILY_REWARD} coins` : '', player.pointsDailyAwarded ? `+${DAILY_POINTS} fighter points` : ''].filter(Boolean).join(' and ')}!`, { description: 'Come back tomorrow for more.' });
    queryClient.setQueryData<PlayerState>(playerKey(userId), old => old ? { ...old, dailyAwarded: false, pointsDailyAwarded: false } : old);
  }, [userId, player?.dailyAwarded, player?.pointsDailyAwarded, queryClient]);
  return <Link to="/arena" className={className}><Swords size={16} /> Arena{player && <span className="favorite-count" aria-label={`${player.coins} coins`}>{player.coins}</span>}</Link>;
}
