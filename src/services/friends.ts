// Friendships in Supabase, shared by Friends (requests) and Leaderboard (ranking).
// One row = a request from user_id to friend_id; status 'accepted' means they are friends.
import { supabase } from '@/lib/supabase';

export type FriendshipRow = { user_id: string; friend_id: string; status: 'pending' | 'accepted' };

// The other person's id for each kind of row
export type FriendLists = { friends: string[]; incoming: string[]; outgoing: string[] };

// The signed-in user's id
export async function getMyId() {
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new Error('Not signed in');
  return data.session.user.id;
}

// Every request I sent or received (Row Level Security only returns those)
export async function fetchFriendships(): Promise<FriendshipRow[]> {
  const { data, error } = await supabase.from('friendships').select('user_id, friend_id, status');
  if (error) throw new Error(error.message);
  return data;
}

// The names of some people: { id: name }
export async function fetchNames(ids: string[]) {
  const names: Record<string, string> = {};
  if (ids.length === 0) return names;
  const { data, error } = await supabase.from('profiles').select('id, name').in('id', ids);
  if (error) throw new Error(error.message);
  for (const row of data) {
    names[row.id] = row.name;
  }
  return names;
}

// Sorts the rows into my friends, requests sent to me, and requests I sent
export function sortFriendships(rows: FriendshipRow[], myId: string): FriendLists {
  const lists: FriendLists = { friends: [], incoming: [], outgoing: [] };
  for (const row of rows) {
    const iSent = row.user_id === myId;
    const otherId = iSent ? row.friend_id : row.user_id;
    if (row.status === 'accepted') lists.friends.push(otherId);
    else if (iSent) lists.outgoing.push(otherId);
    else lists.incoming.push(otherId);
  }
  return lists;
}