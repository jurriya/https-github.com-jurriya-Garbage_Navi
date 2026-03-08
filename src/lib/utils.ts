import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getDayOfWeek(day: number): string {
  const days = ['日', '月', '火', '水', '木', '金', '土'];
  return days[day];
}

export function getWeekOfMonth(date: Date): number {
  const firstDayOfMonth = new Date(date.getFullYear(), date.getMonth(), 1);
  const dayOfWeek = firstDayOfMonth.getDay();
  return Math.ceil((date.getDate() + dayOfWeek) / 7);
}

export interface ScheduleItem {
  id?: number;
  category: string;
  rule: string;
  description: string;
}

export function isCollectionDay(item: ScheduleItem, date: Date): boolean {
  const day = getDayOfWeek(date.getDay());
  const week = getWeekOfMonth(date);
  
  const rule = item.rule;
  
  // Simple rule parsing (this can be improved)
  if (rule.includes('毎週')) {
    return rule.includes(day);
  }
  
  if (rule.includes('第')) {
    const matches = rule.match(/第(\d(?:・\d)*)/);
    if (matches) {
      const weeks = matches[1].split('・').map(Number);
      return weeks.includes(week) && rule.includes(day);
    }
  }

  // Fallback for rules like "月・木曜日" (implies weekly)
  if (rule.includes(day) && !rule.includes('第')) {
      return true;
  }
  
  return false;
}
