import type { CompositeScreenProps, NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { WorkoutType } from '@/data/workouts';

// A place picked on the 3D map in Workout Setup (search or tap)
export type Destination = { latitude: number; longitude: number; name: string };

// The five tabs: equal areas the user switches between all day
export type MainTabParamList = {
  Home: undefined;
  History: undefined;
  Stats: undefined;
  Leaderboard: undefined;
  Profile: undefined;
};

// The root stack: sign in, the tabs, and every screen you drill into
export type RootStackParamList = {
  SignIn: undefined;
  SignUp: undefined;
  ForgotPassword: undefined;
  Main: NavigatorScreenParams<MainTabParamList>;
  WorkoutSetup: undefined;
  LiveTracking: { type: WorkoutType; routeId?: string; destination?: Destination };
  WorkoutSummary: undefined;
  WorkoutDetails: { workoutId: string };
  Goals: undefined;
  Achievements: undefined;
  Challenges: undefined;
  Friends: undefined;
};

// Props for a screen in the root stack
export type RootScreenProps<T extends keyof RootStackParamList> = NativeStackScreenProps<RootStackParamList, T>;

// Props for a tab screen: it can open tabs AND root stack screens
export type TabScreenProps<T extends keyof MainTabParamList> = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, T>,
  NativeStackScreenProps<RootStackParamList>
>;