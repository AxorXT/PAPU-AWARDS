const SUPABASE_URL = 'https://svelhhyjawdaxejlpsto.supabase.co';
const SUPABASE_KEY = 'sb_publishable_7z7OLXMJQuZ3LQfSU45ojg_jVUzt7GL';

const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

console.log('Cliente de Supabase inicializado');