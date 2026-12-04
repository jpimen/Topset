import { z } from 'zod';
import { supabase } from '../supabase';

const dailyCheckInSchema = z.object({
  athlete_id: z.string().uuid(),
  checkin_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  bodyweight: z.number().min(0.1).max(500).nullable(),
  bodyweight_unit: z.enum(['kg', 'lb']),
  sleep_quality: z.number().int().min(1).max(5).nullable(),
  sleep_hours: z.number().min(0).max(16).refine((value) => value * 2 === Math.trunc(value * 2)).nullable(),
  protein_grams: z.number().min(0).max(1000).nullable(),
  calories_kcal: z.number().int().min(0).max(20000).nullable(),
  carbs_grams: z.number().min(0).max(2000).nullable(),
  fatigue_level: z.number().int().min(1).max(10).nullable(),
  created_at: z.string().optional(),
  updated_at: z.string().optional(),
});

export type DailyCheckIn = z.infer<typeof dailyCheckInSchema>;
export type DailyCheckInDraft = Omit<DailyCheckIn, 'athlete_id' | 'created_at' | 'updated_at'>;

function client() {
  if (!supabase) throw new Error('Supabase environment is not configured.');
  return supabase;
}

export async function listDailyCheckIns(athleteId: string): Promise<DailyCheckIn[]> {
  const { data, error } = await client().from('athlete_daily_checkins').select('*').eq('athlete_id', athleteId).order('checkin_date', { ascending: false });
  if (error) throw error;
  return z.array(dailyCheckInSchema).parse(data ?? []);
}

export async function saveDailyCheckIn(value: DailyCheckIn): Promise<DailyCheckIn> {
  const input = dailyCheckInSchema.parse(value);
  const { data, error } = await client().from('athlete_daily_checkins')
    .upsert(input, { onConflict: 'athlete_id,checkin_date' }).select('*').single();
  if (error) throw error;
  return dailyCheckInSchema.parse(data);
}

export async function listCoachDailyCheckIns(athleteIds: string[]): Promise<DailyCheckIn[]> {
  if (!athleteIds.length) return [];
  const { data, error } = await client().from('athlete_daily_checkins').select('*').in('athlete_id', athleteIds).order('checkin_date', { ascending: false });
  if (error) throw error;
  return z.array(dailyCheckInSchema).parse(data ?? []);
}
