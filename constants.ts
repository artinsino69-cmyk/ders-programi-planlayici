// FIX: Corrected import path
import { Day } from './types';

export const DAYS_OF_WEEK: Day[] = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma'];

export const HOUR_START = 8;
export const HOUR_END = 22; // İkinci öğretim için 18'den 22'ye uzatıldı
export const SLOT_DURATION_MINUTES = 60;

export const COURSE_COLORS = [
    'bg-red-200', 'bg-blue-200', 'bg-green-200', 'bg-yellow-200', 'bg-purple-200',
    'bg-pink-200', 'bg-indigo-200', 'bg-teal-200', 'bg-orange-200'
];

export const COURSE_BORDER_COLORS = [
    'border-red-400', 'border-blue-400', 'border-green-400', 'border-yellow-400', 'border-purple-400',
    'border-pink-400', 'border-indigo-400', 'border-teal-400', 'border-orange-400'
];