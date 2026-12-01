import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://ezycodkxbltdjrxymcns.supabase.co';
const supabaseKey = 'sb_publishable_NEeEjlKqpvAlywbEk6g2iA_qgLa_sPr';

export const supabase = createClient(
  supabaseUrl,
  supabaseKey
);