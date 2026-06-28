import { CoilLog, LiquidBatch } from '../types';

/**
 * Formats an ISO date string into a readable French date format.
 * Example: "24 juin 2026 à 14:30"
 */
export function formatDate(dateStr: string): string {
  if (!dateStr) return '';
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;

    return date.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Europe/Paris',
    });
  } catch (e) {
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return dateStr;
      return date.toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (inner) {
      return dateStr || '';
    }
  }
}

/**
 * Returns the current date and time in Europe/Paris timezone,
 * formatted as a YYYY-MM-DDTHH:mm string suitable for datetime-local inputs.
 */
export function getParisDateTimeLocalString(dateObj: Date = new Date()): string {
  try {
    if (isNaN(dateObj.getTime())) {
      dateObj = new Date();
    }
    const formatter = new Intl.DateTimeFormat('fr-FR', {
      timeZone: 'Europe/Paris',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
    const parts = formatter.formatToParts(dateObj);
    const map = Object.fromEntries(parts.map(p => [p.type, p.value]));
    // Map will contain year, month, day, hour, minute.
    return `${map.year}-${map.month}-${map.day}T${map.hour}:${map.minute}`;
  } catch (e) {
    try {
      return dateObj.toISOString().substring(0, 16);
    } catch (innerErr) {
      return new Date().toISOString().substring(0, 16);
    }
  }
}

/**
 * Converts a "YYYY-MM-DDTHH:mm" string (interpreted in Europe/Paris timezone)
 * into a standard UTC ISO string.
 */
export function parisDateTimeLocalToISO(dateTimeStr: string): string {
  try {
    if (!dateTimeStr) return new Date().toISOString();
    // If it's already an ISO string (ends with Z or has offset), return it
    if (dateTimeStr.includes('Z') || dateTimeStr.match(/[\+\-]\d{2}:\d{2}$/)) {
      return new Date(dateTimeStr).toISOString();
    }
    
    // Parse the components
    const match = dateTimeStr.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);
    if (!match) {
      return new Date(dateTimeStr).toISOString();
    }
    
    const [_, year, month, day, hour, minute] = match;
    
    const locDate = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute)));
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Europe/Paris',
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    });
    const parts = formatter.formatToParts(locDate);
    const m = Object.fromEntries(parts.map(p => [p.type, p.value]));
    const formattedDate = new Date(Date.UTC(Number(m.year), Number(m.month) - 1, Number(m.day), Number(m.hour), Number(m.minute)));
    const diffMs = locDate.getTime() - formattedDate.getTime();
    
    const correctDate = new Date(locDate.getTime() + diffMs);
    return correctDate.toISOString();
  } catch (e) {
    try {
      return new Date(dateTimeStr).toISOString();
    } catch (inner) {
      return new Date().toISOString();
    }
  }
}

/**
 * Calculates and formats the duration between two dates in French.
 * Returns something like "14 jours, 3 heures" or "Quelques minutes".
 */
export function formatDuration(startStr: string, endStr?: string): string {
  const start = new Date(startStr);
  const end = endStr ? new Date(endStr) : new Date();

  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    return 'Durée inconnue';
  }

  const diffMs = end.getTime() - start.getTime();
  if (diffMs < 0) return 'Futur';

  const diffMins = Math.floor(diffMs / (1000 * 60));
  if (diffMins < 60) {
    return `${diffMins} min${diffMins > 1 ? 's' : ''}`;
  }

  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  if (diffHours < 24) {
    const mins = diffMins % 60;
    return `${diffHours} h${mins > 0 ? ` ${mins} min` : ''}`;
  }

  const diffDays = Math.floor(diffHours / 24);
  const hours = diffHours % 24;
  return `${diffDays} jour${diffDays > 1 ? 's' : ''}${hours > 0 ? ` et ${hours} h` : ''}`;
}

/**
 * Returns the difference in decimal days (useful for stats/charts)
 */
export function getDurationInDays(startStr: string, endStr: string): number {
  const start = new Date(startStr);
  const end = new Date(endStr);
  if (isNaN(start.getTime()) || isNaN(end.getTime())) return 0;
  
  const diffMs = end.getTime() - start.getTime();
  const days = diffMs / (1000 * 60 * 60 * 24);
  return Number(days.toFixed(1));
}

/**
 * Initial premium mock data so that the app's charts and logs are immediately visual and beautiful.
 */
export const getMockCoils = (): CoilLog[] => {
  const now = new Date();
  
  // Calculate relative dates for high-fidelity mocks
  const d1 = new Date(now); d1.setDate(now.getDate() - 5); // 5 days ago (current coil)
  const d2_end = new Date(d1);
  const d2_start = new Date(d1); d2_start.setDate(d2_start.getDate() - 14); // lasted 14 days
  const d3_end = new Date(d2_start);
  const d3_start = new Date(d2_start); d3_start.setDate(d3_start.getDate() - 12); // lasted 12 days
  const d4_end = new Date(d3_start);
  const d4_start = new Date(d3_start); d4_start.setDate(d4_start.getDate() - 15); // lasted 15 days
  const d5_end = new Date(d4_start);
  const d5_start = new Date(d4_start); d5_start.setDate(d5_start.getDate() - 9); // lasted 9 days

  return [
    {
      id: 'coil-current',
      modelName: 'Zenith Pro R',
      resistanceOhm: 0.8,
      wattage: 16,
      installedAt: d1.toISOString(),
      notes: 'Excellent rendu de saveur sur le eliquide Menthe Glaciale. Consommation stable.'
    },
    {
      id: 'coil-1',
      modelName: 'Zenith Pro R',
      resistanceOhm: 0.8,
      wattage: 15,
      installedAt: d2_start.toISOString(),
      replacedAt: d2_end.toISOString(),
      reasonForChange: 'Goût de brûlé léger',
      rating: 4,
      notes: 'A duré deux semaines complètes, très satisfait.'
    },
    {
      id: 'coil-2',
      modelName: 'PnP-TR1',
      resistanceOhm: 1.2,
      wattage: 12,
      installedAt: d3_start.toISOString(),
      replacedAt: d3_end.toISOString(),
      reasonForChange: 'Baisse de vapeur',
      rating: 3,
      notes: 'Tirage très serré (MTL), rendu correct mais vapeur un peu timide en fin de vie.'
    },
    {
      id: 'coil-3',
      modelName: 'Zenith Pro R',
      resistanceOhm: 0.8,
      wattage: 16,
      installedAt: d4_start.toISOString(),
      replacedAt: d4_end.toISOString(),
      reasonForChange: 'Changement de saveur',
      rating: 5,
      notes: 'Encore parfaite mais je voulais passer du Classic Gourmand à la Menthe sans mélange.'
    },
    {
      id: 'coil-4',
      modelName: 'PnP-VM5',
      resistanceOhm: 0.2,
      wattage: 45,
      installedAt: d5_start.toISOString(),
      replacedAt: d5_end.toISOString(),
      reasonForChange: 'Goût de brûlé',
      rating: 3,
      notes: 'Grosse vapeur (DL), mais consomme énormément de batterie et de liquide. Durée de vie moyenne.'
    }
  ];
};

export const getMockLiquids = (): LiquidBatch[] => {
  const now = new Date();
  
  const d1 = new Date(now); d1.setDate(now.getDate() - 3); // 3 days ago
  const d2 = new Date(now); d2.setDate(now.getDate() - 18); // 18 days ago
  const d3 = new Date(now); d3.setDate(now.getDate() - 32); // 32 days ago
  const d4 = new Date(now); d4.setDate(now.getDate() - 45); // 45 days ago

  return [
    {
      id: 'liq-1',
      name: 'Menthe Glaciale DIY',
      preparedAt: d1.toISOString(),
      quantityMl: 60,
      nicotineMg: 6,
      pgVgRatio: '50/50',
      aromaPercent: 12,
      isFinished: false,
      notes: 'Frais et revigorant. Un classique pour le quotidien.'
    },
    {
      id: 'liq-2',
      name: 'La Chose Recette (Classic Gourmand)',
      preparedAt: d2.toISOString(),
      quantityMl: 120,
      nicotineMg: 3,
      pgVgRatio: '30/70',
      aromaPercent: 15,
      isFinished: true,
      finishedAt: d1.toISOString(),
      notes: 'Caramel, noisette, café. Un régal. Particulièrement bon avec la résistance 0.8Ω.'
    },
    {
      id: 'liq-3',
      name: 'Red Astaire Remix',
      preparedAt: d3.toISOString(),
      quantityMl: 50,
      nicotineMg: 6,
      pgVgRatio: '50/50',
      aromaPercent: 15,
      isFinished: true,
      finishedAt: d2.toISOString(),
      notes: 'Fruits rouges, anis, menthe. Steep très court (2-3 jours).'
    },
    {
      id: 'liq-4',
      name: 'Fraise Sauvage Divine',
      preparedAt: d4.toISOString(),
      quantityMl: 100,
      nicotineMg: 3,
      pgVgRatio: '50/50',
      aromaPercent: 10,
      isFinished: true,
      finishedAt: d3.toISOString(),
      notes: 'Bonne fraise sucrée. Un peu écoeurant à la longue mais agréable de temps en temps.'
    }
  ];
};
