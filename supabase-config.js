// Public browser configuration only. Never put a Supabase service_role key here.
export const SUPABASE_URL = 'https://dhuogzsmaugfyyjohxag.supabase.co'
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_oWs9URMDEgTcmxUqv8VW7Q_wKY7Pg0o'

export const isSupabaseConfigured =
  SUPABASE_URL.startsWith('https://') &&
  !SUPABASE_URL.includes('YOUR-PROJECT') &&
  SUPABASE_PUBLISHABLE_KEY.length > 30 &&
  !SUPABASE_PUBLISHABLE_KEY.includes('YOUR_SUPABASE')
