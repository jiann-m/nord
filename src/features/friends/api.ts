// MODEL for Friends: find people by name, send, accept, decline or cancel requests,
// and remove friends. Everything is saved in the friendships table (Lab 06).
import { supabase } from '@/lib/supabase';
import { fetchFriendships, fetchNames, getMyId, sortFriendships, type FriendLists } from '@/services/friends';

export type Person = { id: string; name: string };
export type Relation = 'none' | 'friend' | 'incoming' | 'outgoing';

export const MIN_SEARCH = 2; // letters needed before searching

// My friends and requests, with everyone's name
export async function loadFriends() {
  const myId = await getMyId();
  const lists = sortFriendships(await fetchFriendships(), myId);
  const names = await fetchNames([...lists.friends, ...lists.incoming, ...lists.outgoing]);
  return { lists, names };
}

// How I am linked to this person
export function relationTo(lists: FriendLists, personId: string): Relation {
  if (lists.friends.includes(personId)) return 'friend';
  if (lists.incoming.includes(personId)) return 'incoming';
  if (lists.outgoing.includes(personId)) return 'outgoing';
  return 'none';
}

export function validateSearch(text: string) {
  if (text.trim().length < MIN_SEARCH) return `Type at least ${MIN_SEARCH} letters of a name`;
  return '';
}

// People whose name contains the text (not me), A to Z
export async function searchPeople(text: string): Promise<Person[]> {
  const myId = await getMyId();
  const { data, error } = await supabase
    .from('profiles')
    .select('id, name')
    .ilike('name', `%${text.trim()}%`)
    .neq('id', myId)
    .order('name')
    .limit(20);
  if (error) throw new Error(error.message);
  return data;
}

// Send a request (it starts as pending)
export async function sendRequest(personId: string) {
  const { error } = await supabase.from('friendships').insert({ friend_id: personId });
  if (error) throw new Error(error.message);
}

// Accept a request this person sent me
export async function acceptRequest(personId: string) {
  const myId = await getMyId();
  const { error } = await supabase
    .from('friendships')
    .update({ status: 'accepted' })
    .eq('user_id', personId)
    .eq('friend_id', myId);
  if (error) throw new Error(error.message);
}

// Delete the row between us, whoever sent it: cancel, decline or remove a friend
export async function removeFriendship(personId: string) {
  const myId = await getMyId();
  const sent = await supabase.from('friendships').delete().eq('user_id', myId).eq('friend_id', personId);
  if (sent.error) throw new Error(sent.error.message);
  const received = await supabase.from('friendships').delete().eq('user_id', personId).eq('friend_id', myId);
  if (received.error) throw new Error(received.error.message);
}