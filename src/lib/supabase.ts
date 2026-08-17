import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

// Substitua pelas credenciais do seu projeto Supabase
// (idealmente via variáveis de ambiente com expo-constants / .env)
const SUPABASE_URL = 'https://akszmxuaqxqrxaigkwmj.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFrc3pteHVhcXhxcnhhaWdrd21qIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY0MjQ4OTksImV4cCI6MjEwMjAwMDg5OX0.2icbGW-LJrg69IEoRssTFZ_K2_ogpaw8re-m2AwQd44';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
