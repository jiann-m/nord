export type ChallengeKind = 'team' | 'solo';

// One challenge, ready to show. Phase 2: built from the challenges and challenge_members tables.
export type Challenge = {
  id: string;
  title: string;
  kind: ChallengeKind;
  description: string;
  targetKm: number;
  progressKm: number; // team: everyone who joined, together; solo: yours
  members: number;
  friendsJoined: string[]; // names of my friends who joined this challenge
  daysLeft: number; // 0 or less: the challenge has ended
  joined: boolean;
};