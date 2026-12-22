import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { deleteAuthToken, getAuthToken, saveAuthToken } from '@/lib/auth-storage';
import { User } from '@/lib/models';

const USER_KEY = 'suboffers.auth.user';
const CITY_KEY = 'suboffers.selected-city';

interface AppContextValue {
  user: User | null;
  cityId: string | null;
  ready: boolean;
  setSession: (token: string, user: User) => Promise<void>;
  signOut: () => Promise<void>;
  setUser: (user: User) => Promise<void>;
  setCityId: (cityId: string | null) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [cityId, setCityIdState] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [token, storedUser, storedCity] = await Promise.all([
          getAuthToken(),
          AsyncStorage.getItem(USER_KEY),
          AsyncStorage.getItem(CITY_KEY),
        ]);
        if (!active) return;
        if (token && storedUser) setUserState(JSON.parse(storedUser) as User);
        setCityIdState(storedCity);
      } catch {
        if (active) setUserState(null);
      } finally {
        if (active) setReady(true);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const setSession = useCallback(async (token: string, nextUser: User) => {
    await Promise.all([
      saveAuthToken(token),
      AsyncStorage.setItem(USER_KEY, JSON.stringify(nextUser)),
    ]);
    setUserState(nextUser);
  }, []);

  const setUser = useCallback(async (nextUser: User) => {
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    setUserState(nextUser);
  }, []);

  const signOut = useCallback(async () => {
    await Promise.all([
      deleteAuthToken(),
      AsyncStorage.removeItem(USER_KEY),
    ]);
    setUserState(null);
  }, []);

  const setCityId = useCallback(async (nextCityId: string | null) => {
    if (nextCityId) await AsyncStorage.setItem(CITY_KEY, nextCityId);
    else await AsyncStorage.removeItem(CITY_KEY);
    setCityIdState(nextCityId);
  }, []);

  const value = useMemo(
    () => ({ user, cityId, ready, setSession, signOut, setUser, setCityId }),
    [user, cityId, ready, setSession, signOut, setUser, setCityId],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useAppContext must be used inside AppProvider');
  return context;
}
