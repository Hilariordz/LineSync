export interface Shift {
    id: number;
    name: string;
    code: string;
    start_time: string;
    end_time: string;
    duration_minutes: number;
    is_active: boolean;
    crosses_midnight: boolean;
}

export interface ShiftPageProps {
    shifts: Shift[];
    timezone: string;
}

export function toMinutes(time: string): number {
    const [hours, minutes] = time.split(':').map(Number);

    return hours * 60 + minutes;
}

export function formatDuration(minutes: number): string {
    const hours = Math.floor(minutes / 60);
    const remaining = minutes % 60;

    if (!remaining) return `${hours} h`;

    if (!hours) return `${remaining} min`;

    return `${hours} h ${remaining} min`;
}

export function isCurrentShift(
    shift: Shift,
    currentMinutes: number,
): boolean {
    if (!shift.is_active) return false;

    const start = toMinutes(shift.start_time);
    const end = toMinutes(shift.end_time);

    if (start === end) return false;

    if (start > end) {
        return currentMinutes >= start || currentMinutes < end;
    }

    return currentMinutes >= start && currentMinutes < end;
}