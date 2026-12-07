import './global.css';
import { ThemeProvider } from '@/context/theme';
import { ProfileProvider } from '@/context/profile';
import { WorkoutsProvider } from '@/context/workouts';
import { RootNavigator } from '@/app/navigation/RootNavigator';
import { AppState } from 'react-native';
import { supabase } from '@/lib/supabase';

// Refresh the Supabase session only while the app is on the screen (Lab 06, Part E)
AppState.addEventListener('change', (state) => {
  if (state === 'active') supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});

// The providers wrap the navigator, so every screen can read the shared state (Lab 02)
export default function App() {
  return (
    <ThemeProvider>
      <ProfileProvider>
        <WorkoutsProvider>
          <RootNavigator />
        </WorkoutsProvider>
      </ProfileProvider>
    </ThemeProvider>
  );
}