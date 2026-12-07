import { sortFriendships, type FriendshipRow } from '../src/services/friends';
import { buildRanking } from '../src/features/leaderboard/api';

// A fake for Supabase: tests do not talk to the internet (Lab 07: jest.mock)
jest.mock('../src/lib/supabase', () => ({ supabase: {} }));

const ME = 'me-id';

describe('sortFriendships', () => {
  const rows: FriendshipRow[] = [
    { user_id: ME, friend_id: 'omar', status: 'accepted' }, // I asked, Omar said yes
    { user_id: 'salma', friend_id: ME, status: 'accepted' }, // Salma asked, I said yes
    { user_id: 'karim', friend_id: ME, status: 'pending' }, // Karim is waiting for me
    { user_id: ME, friend_id: 'mona', status: 'pending' }, // I am waiting for Mona
  ];
  const lists = sortFriendships(rows, ME);

  test('accepted rows are friends, whoever asked', () => {
    expect(lists.friends).toEqual(['omar', 'salma']);
  });

  test('pending rows sent to me are incoming', () => {
    expect(lists.incoming).toEqual(['karim']);
  });

  test('pending rows I sent are outgoing', () => {
    expect(lists.outgoing).toEqual(['mona']);
  });
});

describe('buildRanking', () => {
  test('ranks me among my friends by distance', () => {
    const friends = [
      { id: 'omar', name: 'Omar', weekKm: 20, monthKm: 50 },
      { id: 'salma', name: 'Salma', weekKm: 5, monthKm: 90 },
    ];
    const week = buildRanking(friends, 10, 'week');
    expect(week.map((row) => row.name)).toEqual(['Omar', 'You', 'Salma']);
    const month = buildRanking(friends, 10, 'month');
    expect(month[0].name).toBe('Salma');
  });
});