import type { AqiCategory, InversionRisk } from '@shared/types';

export interface AqiVisualTheme {
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  barColor: string;
  statusIconColor: string;
}

export function getAqiVisualTheme(category: AqiCategory): AqiVisualTheme {
  switch (category) {
    case 'Good':
      return {
        badgeBg: 'bg-emerald-50',
        badgeText: 'text-emerald-700',
        badgeBorder: 'border-emerald-200',
        barColor: 'bg-emerald-500',
        statusIconColor: 'text-emerald-600',
      };
    case 'Moderate':
      return {
        badgeBg: 'bg-amber-50',
        badgeText: 'text-amber-700',
        badgeBorder: 'border-amber-200',
        barColor: 'bg-amber-500',
        statusIconColor: 'text-amber-600',
      };
    case 'Unhealthy for Sensitive Groups':
      return {
        badgeBg: 'bg-orange-50',
        badgeText: 'text-orange-700',
        badgeBorder: 'border-orange-200',
        barColor: 'bg-orange-500',
        statusIconColor: 'text-orange-600',
      };
    case 'Unhealthy':
      return {
        badgeBg: 'bg-rose-50',
        badgeText: 'text-rose-700',
        badgeBorder: 'border-rose-200',
        barColor: 'bg-rose-500',
        statusIconColor: 'text-rose-600',
      };
    case 'Very Unhealthy':
      return {
        badgeBg: 'bg-purple-50',
        badgeText: 'text-purple-700',
        badgeBorder: 'border-purple-200',
        barColor: 'bg-purple-600',
        statusIconColor: 'text-purple-600',
      };
    case 'Hazardous':
      return {
        badgeBg: 'bg-red-50',
        badgeText: 'text-red-800',
        badgeBorder: 'border-red-200',
        barColor: 'bg-red-600',
        statusIconColor: 'text-red-700',
      };
  }
}

export function getInversionBadgeClass(risk: InversionRisk): string {
  switch (risk) {
    case 'Severe':
      return 'bg-red-100 text-red-800 border-red-200';
    case 'High':
      return 'bg-rose-100 text-rose-800 border-rose-200';
    case 'Moderate':
      return 'bg-amber-100 text-amber-800 border-amber-200';
    case 'Low':
      return 'bg-emerald-100 text-emerald-800 border-emerald-200';
  }
}
