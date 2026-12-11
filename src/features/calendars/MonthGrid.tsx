import { Popconfirm } from 'antd';
import type { Dayjs } from 'dayjs';
import {
  WORKING_DAYS_OPTIONS,
  // isRamadanDate, // [RAMADAN FEATURE - COMMENTED OUT]
  isoDay,
  shortTime,
  type CalendarView,
  type HolidayView,
} from './calendarHelpers';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface Props {
  month: Dayjs;
  calendar: CalendarView;
  holidays: HolidayView[];
  onPick?: (date: string) => void;
  onRemove?: (holiday: HolidayView) => void;
}

export default function MonthGrid({
  month, calendar, holidays, onPick, onRemove,
}: Props) {
  const first = month.startOf('month');
  const blanks = isoDay(first) - 1;
  const days = Array.from({ length: first.daysInMonth() }, (_, i) =>
    first.add(i, 'day'),
  );
  const byDate = new Map(holidays.map((h) => [h.date, h]));

  const workingDays =
    WORKING_DAYS_OPTIONS.find((o) => o.code === calendar.daysId)?.days ?? [
      1, 2, 3, 4, 5,
    ];

  return (
    <div className="month-grid">
      {WEEKDAYS.map((d) => (
        <span key={d} className="weekday-header">{d}</span>
      ))}
      {Array.from({ length: blanks }, (_, i) => (
        <span key={`b${i}`} className="day-blank" />
      ))}

      {days.map((d) => {
        const date = d.format('YYYY-MM-DD');
        const day = d.format('D MMMM');
        const holiday = byDate.get(date);
        const working = workingDays.includes(isoDay(d));
        
        // [RAMADAN FEATURE - COMMENTED OUT]
        // const inRamadan = isRamadanDate(calendar, date);
        // const start = inRamadan ? calendar.ramadanStart : calendar.workStart;
        // const end = inRamadan ? calendar.ramadanEnd : calendar.workEnd;
        
        // Normal Hours
        const start = calendar.workStart;
        const end = calendar.workEnd;

        const label = holiday
          ? holiday.name
          : working
            ? `${shortTime(start)} to ${shortTime(end)}`
            : 'Closed';

        const canClick = holiday ? Boolean(onRemove) : Boolean(onPick);
        const cellClass = `day-cell ${
          holiday ? 'holiday' : working ? '' : 'closed'
        } ${canClick ? 'is-button' : ''}`;

        const cellContent = (
          <div
            className={cellClass}
            onClick={() => !holiday && onPick && onPick(date)}
            role={canClick ? 'button' : 'div'}
            aria-label={
              holiday ? `${day}, ${holiday.name}` : `Add a holiday on ${day}`
            }
          >
            <span className="day-number">{d.date()}</span>
            <span className="day-label">{label}</span>
          </div>
        );

        if (holiday && onRemove) {
          return (
            <Popconfirm
              key={date}
              title={`Remove ${holiday.name}?`}
              onConfirm={() => onRemove(holiday)}
              okText="Remove"
            >
              {cellContent}
            </Popconfirm>
          );
        }
        return (
          <div key={date} style={{ display: 'contents' }}>
            {cellContent}
          </div>
        );
      })}
    </div>
  );
}