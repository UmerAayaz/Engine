import axios from 'axios';
import type { Row, Values } from '../../api/httpClient';

const API_BASE_URL = 'http://localhost:7213/api/BusinessCalendar';
const api = axios.create({ baseURL: API_BASE_URL });

interface ApiResponse<T> {
  data?: T;
  isSuccess?: boolean;
  message?: string | null;
}

function unwrapList<T>(res: { data: ApiResponse<T[]> }): T[] {
  return res.data?.data ?? [];
}

function unwrapOne<T>(res: { data: ApiResponse<T> }): T {
  return res.data as unknown as T;
}

/** Axios error se readable message nikaalne ke liye helper */
export function apiErrorText(e: unknown): string {
  if (axios.isAxiosError(e)) {
    const data = e.response?.data as { message?: string } | undefined;
    return data?.message ?? e.message ?? 'Request failed';
  }
  return (e as Error)?.message ?? 'Something went wrong';
}

// ─── CALENDARS ────────────────────────────────────────────────

export async function getCalendars(): Promise<Row[]> {
  const res = await api.get<ApiResponse<Row[]>>('/BusinessCalendarGet');
  return unwrapList(res);
}

export async function getCalendar(id: number): Promise<Row> {
  const res = await api.get<ApiResponse<Row>>('/BusinessCalendarGetById', {
    params: { id },
  });
  return unwrapOne(res);
}

export async function saveBusinessCalendar(data: Values): Promise<unknown> {
  const res = await api.post<ApiResponse<unknown>>('/BusinessCalendarSave', data);
  return res.data;
}

export async function removeBusinessCalendar(id: number, userId: number): Promise<unknown> {
  const res = await api.post<ApiResponse<unknown>>('/BusinessCalendarRemove', {
    id,
    userId,
  });
  return res.data;
}

// ─── HOLIDAYS ─────────────────────────────────────────────────

export async function getHolidays(): Promise<Row[]> {
  const res = await api.get<ApiResponse<Row[]>>('/HolidayGet');
  return unwrapList(res);
}

export async function saveHoliday(data: Values): Promise<unknown> {
  const res = await api.post<ApiResponse<unknown>>('/HolidaySave', data);
  return res.data;
}

export async function removeHoliday(id: number, calendarId: number): Promise<unknown> {
  const res = await api.post<ApiResponse<unknown>>('/HolidayRemove', {
    id,
    calendarId,
  });
  return res.data;
}