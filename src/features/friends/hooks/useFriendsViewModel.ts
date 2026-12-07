import { useEffect, useState } from 'react';
import type { FriendLists } from '@/services/friends';
import {
  acceptRequest, loadFriends, relationTo, removeFriendship, searchPeople, sendRequest, validateSearch,
  type Person,
} from '../api';

const NO_LISTS: FriendLists = { friends: [], incoming: [], outgoing: [] };

// VIEW-MODEL: my friends and requests (with loading / error), the search, and every action.
export function useFriendsViewModel() {
  const [lists, setLists] = useState<FriendLists>(NO_LISTS);
  const [names, setNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Person[]>([]);
  const [searched, setSearched] = useState(false);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [busyId, setBusyId] = useState(''); // the person whose button was just pressed
  const [actionError, setActionError] = useState('');
  const [confirmRemoveId, setConfirmRemoveId] = useState('');

  async function load() {
    setError('');
    try {
      const loaded = await loadFriends();
      setLists(loaded.lists);
      setNames(loaded.names);
    } catch {
      setError('Could not load your friends. Check your connection.');
    } finally {
      setLoading(false);
    }
  }

  // Load once, when the screen opens
  useEffect(() => {
    load();
  }, []);

  async function search() {
    const message = validateSearch(query);
    setSearchError(message);
    if (message) return;

    setSearching(true);
    try {
      setResults(await searchPeople(query));
      setSearched(true);
    } catch {
      setSearchError('Could not search. Check your connection.');
    } finally {
      setSearching(false);
    }
  }

  // Runs one action for one person, then reloads the lists
  async function run(personId: string, action: () => Promise<void>) {
    setBusyId(personId);
    setActionError('');
    try {
      await action();
      setConfirmRemoveId('');
      await load();
    } catch {
      setActionError('That did not work. Try again.');
    } finally {
      setBusyId('');
    }
  }

  // Add: if they already asked me, accepting is the same as adding
  function add(personId: string) {
    if (relationTo(lists, personId) === 'incoming') run(personId, () => acceptRequest(personId));
    else run(personId, () => sendRequest(personId));
  }

  function accept(personId: string) {
    run(personId, () => acceptRequest(personId));
  }

  // Decline and Cancel just delete the request
  function decline(personId: string) {
    run(personId, () => removeFriendship(personId));
  }

  // Remove asks first (second tap confirms)
  function remove(personId: string) {
    if (confirmRemoveId !== personId) {
      setConfirmRemoveId(personId);
      return;
    }
    run(personId, () => removeFriendship(personId));
  }

  // The lists as rows with names, A to Z
  function toPeople(ids: string[]) {
    return ids
      .map((id) => ({ id, name: names[id] ?? 'Nord user' }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  // Each search result says how I am linked to that person
  const resultRows = results.map((person) => ({ ...person, relation: relationTo(lists, person.id) }));

  return {
    loading, error, retry: load,
    query, setQuery, search, searching, searchError, searched, results: resultRows,
    requests: toPeople(lists.incoming),
    friends: toPeople(lists.friends),
    sent: toPeople(lists.outgoing),
    friendsTitle: `Friends · ${lists.friends.length}`,
    busyId, actionError, confirmRemoveId,
    add, accept, decline, remove,
  };
}