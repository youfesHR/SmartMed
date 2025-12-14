import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseAnonKey) {
    console.warn('Supabase credentials not found. File upload will not work.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export async function uploadMedicalRecord(
    file: File,
    patientId: string
): Promise<{ url: string; path: string } | null> {
    try {
        const fileExt = file.name.split('.').pop();
        const fileName = `${patientId}/${Date.now()}.${fileExt}`;

        const { data, error } = await supabase.storage
            .from('medical-records')
            .upload(fileName, file, {
                cacheControl: '3600',
                upsert: false
            });

        if (error) {
            console.error('Upload error:', error);
            return null;
        }

        // Get public URL
        const { data: { publicUrl } } = supabase.storage
            .from('medical-records')
            .getPublicUrl(data.path);

        return {
            url: publicUrl,
            path: data.path
        };
    } catch (error) {
        console.error('Upload error:', error);
        return null;
    }
}

export async function deleteMedicalRecord(path: string): Promise<boolean> {
    try {
        const { error } = await supabase.storage
            .from('medical-records')
            .remove([path]);

        if (error) {
            console.error('Delete error:', error);
            return false;
        }

        return true;
    } catch (error) {
        console.error('Delete error:', error);
        return false;
    }
}
