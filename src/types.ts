export interface CoilLog {
  id: string;
  modelName: string; // e.g., "Zenith Duo", "PnP-VM5"
  resistanceOhm?: number; // e.g., 0.8, 0.15
  wattage?: number; // average wattage used
  installedAt: string; // ISO timestamp
  replacedAt?: string; // ISO timestamp
  reasonForChange?: string; // e.g., "Goût de brûlé", "Baisse de vapeur", "Changement de saveur"
  rating?: number; // 1 to 5 stars rating of performance
  notes?: string;
}

export interface LiquidBatch {
  id: string;
  name: string; // flavor or name of recipe
  preparedAt: string; // ISO timestamp
  quantityMl: number; // volume in ml
  nicotineMg?: number; // nicotine rate e.g., 3, 6, 12, 0
  pgVgRatio?: string; // e.g., "50/50", "30/70"
  aromaPercent?: number; // e.g., 10, 15
  isFinished: boolean;
  finishedAt?: string; // ISO timestamp
  notes?: string;
}

export type ActiveTab = 'coils' | 'liquids' | 'stats' | 'achats';

export interface PurchaseLog {
  id: string;
  date: string; // ISO timestamp or formatted
  title: string;
  description: string;
}
