const SUPABASE_URL = 'https://ohgoznurqaiahmocvjen.supabase.co';
const SUPABASE_KEY = 'sb_publishable_40AoPjl2FgtuW6gmKo5Taw_3SZTs7T3';

// Initialize Supabase client
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// Helper function to check if the user is connected
async function checkSupabaseConnection() {
    try {
        const { data, error } = await supabaseClient.from('settings').select('*').limit(1);
        if (error) throw error;
        console.log('[SUPABASE] Connection successful');
        return true;
    } catch (err) {
        console.error('[SUPABASE] Connection failed:', err.message);
        return false;
    }
}
