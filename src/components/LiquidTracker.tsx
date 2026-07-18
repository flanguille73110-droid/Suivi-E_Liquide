import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  Trash2, 
  Beaker, 
  Check, 
  TrendingUp, 
  Calendar, 
  Sparkles,
  Droplet,
  PackageCheck,
  Package2,
  XCircle,
  AlertTriangle,
  ShoppingBag,
  Database,
  Zap,
  RefreshCw,
  ArrowRight,
  Layers
} from 'lucide-react';
import { LiquidBatch } from '../types';
import { formatDate, getParisDateTimeLocalString, parisDateTimeLocalToISO } from '../utils/vapeHelpers';

interface LiquidTrackerProps {
  liquids: LiquidBatch[];
  onAddLiquid: (liquid: Omit<LiquidBatch, 'id' | 'isFinished'>, autoFinishActive?: boolean) => void;
  onToggleFinished: (id: string) => void;
  onDeleteLiquid: (id: string) => void;
  onAddPurchase?: (title: string, description: string) => void;
  onUpdateLiquidDates?: (id: string, preparedAt: string, finishedAt?: string) => void;
}

export default function LiquidTracker({ 
  liquids, 
  onAddLiquid, 
  onToggleFinished, 
  onDeleteLiquid, 
  onAddPurchase,
  onUpdateLiquidDates
}: LiquidTrackerProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState('');
  const [preparedAt, setPreparedAt] = useState(getParisDateTimeLocalString());
  const [quantityMl, setQuantityMl] = useState<string>('50');
  const [nicotineMg, setNicotineMg] = useState<string>('3');
  const [pgVgRatio, setPgVgRatio] = useState<string>('50/50');
  const [aromaPercent, setAromaPercent] = useState<string>('12');
  const [notes, setNotes] = useState('');

  // Persistent state for Ragnarök 635ml Batch & Raw Stocks
  const [ragnarokBatch, setRagnarokBatch] = useState<{
    currentVolume: number; // main prep tank volume in ml
    baseStock: number;     // raw base stock in ml
    boostersStock: number; // raw nicotine booster count (10ml each)
    concentrateStock: number; // raw aroma stock in ml
    fullConcentrateBottles: number; // whole 30ml bottles remaining
    partialConcentrateVolume: number; // ml remaining in the "3rd" bottle (0 to 30 ml)
    totalPrepared: number;
    lastRefilledAt?: string;
    recoveryVolume: number; // volume in recovery bottle (max 125ml)
    preparedAt?: string;
    firstRefilledAt?: string;
  }>(() => {
    const defaultBatch = {
      currentVolume: 635,
      baseStock: 500,
      boostersStock: 10,
      concentrateStock: 55,
      fullConcentrateBottles: 1, // 1 * 30ml full bottle
      partialConcentrateVolume: 25, // 25ml in the "3rd" bottle (55 - 30 = 25)
      totalPrepared: 1,
      lastRefilledAt: undefined,
      recoveryVolume: 0,
      preparedAt: new Date().toISOString(),
      firstRefilledAt: undefined
    };

    const saved = localStorage.getItem('vape_ragnarok_batch');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          const currentVolume = typeof parsed.currentVolume === 'number' && !isNaN(parsed.currentVolume) ? parsed.currentVolume : defaultBatch.currentVolume;
          const baseStock = typeof parsed.baseStock === 'number' && !isNaN(parsed.baseStock) ? parsed.baseStock : defaultBatch.baseStock;
          const boostersStock = typeof parsed.boostersStock === 'number' && !isNaN(parsed.boostersStock) ? parsed.boostersStock : defaultBatch.boostersStock;
          const totalPrepared = typeof parsed.totalPrepared === 'number' && !isNaN(parsed.totalPrepared) ? parsed.totalPrepared : defaultBatch.totalPrepared;
          const lastRefilledAt = typeof parsed.lastRefilledAt === 'string' ? parsed.lastRefilledAt : defaultBatch.lastRefilledAt;
          const recoveryVolume = typeof parsed.recoveryVolume === 'number' && !isNaN(parsed.recoveryVolume) ? parsed.recoveryVolume : defaultBatch.recoveryVolume;
          const preparedAt = typeof parsed.preparedAt === 'string' ? parsed.preparedAt : defaultBatch.preparedAt;
          const firstRefilledAt = typeof parsed.firstRefilledAt === 'string' ? parsed.firstRefilledAt : defaultBatch.firstRefilledAt;

          let concentrateStock = typeof parsed.concentrateStock === 'number' && !isNaN(parsed.concentrateStock) ? parsed.concentrateStock : defaultBatch.concentrateStock;
          let fullConcentrateBottles = typeof parsed.fullConcentrateBottles === 'number' && !isNaN(parsed.fullConcentrateBottles) ? parsed.fullConcentrateBottles : undefined;
          let partialConcentrateVolume = typeof parsed.partialConcentrateVolume === 'number' && !isNaN(parsed.partialConcentrateVolume) ? parsed.partialConcentrateVolume : undefined;

          if (fullConcentrateBottles === undefined || partialConcentrateVolume === undefined) {
            fullConcentrateBottles = Math.floor(concentrateStock / 30);
            partialConcentrateVolume = concentrateStock % 30;
          }

          return {
            currentVolume,
            baseStock,
            boostersStock,
            concentrateStock,
            fullConcentrateBottles,
            partialConcentrateVolume,
            totalPrepared,
            lastRefilledAt,
            recoveryVolume,
            preparedAt,
            firstRefilledAt
          };
        }
      } catch (e) {
        // fallback
      }
    }
    return defaultBatch;
  });

  const [ragnarokHistory, setRagnarokHistory] = useState<{
    id: string;
    preparedAt: string;
    firstRefilledAt?: string;
    endedAt: string;
  }[]>(() => {
    const saved = localStorage.getItem('vape_ragnarok_history');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          // Filter out any corrupted entries and map cleanly
          return parsed.filter(item => item && typeof item === 'object' && item.id && item.preparedAt).map(item => ({
            id: String(item.id),
            preparedAt: String(item.preparedAt),
            firstRefilledAt: item.firstRefilledAt ? String(item.firstRefilledAt) : undefined,
            endedAt: item.endedAt ? String(item.endedAt) : ''
          }));
        }
      } catch (e) {
        // fallback
      }
    }
    return [];
  });

  // Save ragnarokHistory to localStorage
  React.useEffect(() => {
    try {
      localStorage.setItem('vape_ragnarok_history', JSON.stringify(ragnarokHistory));
    } catch (e) {
      console.warn("Unable to save ragnarok history to localStorage:", e);
    }
  }, [ragnarokHistory]);

  // Date editing states for Ragnarök history
  const [editingHistoryId, setEditingHistoryId] = useState<string | null>(null);
  const [editPreparedAt, setEditPreparedAt] = useState('');
  const [editFirstRefilledAt, setEditFirstRefilledAt] = useState('');
  const [editEndedAt, setEditEndedAt] = useState('');

  const startEditingHistoryDates = (item: { id: string; preparedAt: string; firstRefilledAt?: string; endedAt: string }, defaultEndedAt?: string) => {
    setEditingHistoryId(item.id);
    setEditPreparedAt(getParisDateTimeLocalString(new Date(item.preparedAt)));
    setEditFirstRefilledAt(item.firstRefilledAt ? getParisDateTimeLocalString(new Date(item.firstRefilledAt)) : '');
    
    const finalEndedAt = item.endedAt || defaultEndedAt || '';
    setEditEndedAt(finalEndedAt ? getParisDateTimeLocalString(new Date(finalEndedAt)) : '');
  };

  const handleSaveHistoryDates = (id: string) => {
    setRagnarokHistory(prev => prev.map(item => {
      if (item.id === id) {
        return {
          ...item,
          preparedAt: parisDateTimeLocalToISO(editPreparedAt),
          firstRefilledAt: editFirstRefilledAt ? parisDateTimeLocalToISO(editFirstRefilledAt) : undefined,
          endedAt: editEndedAt ? parisDateTimeLocalToISO(editEndedAt) : item.endedAt
        };
      }
      return item;
    }));
    setEditingHistoryId(null);
  };

  // Date editing states for Finished Liquids
  const [editingLiquidId, setEditingLiquidId] = useState<string | null>(null);
  const [editLiquidPreparedAt, setEditLiquidPreparedAt] = useState('');
  const [editLiquidFinishedAt, setEditLiquidFinishedAt] = useState('');

  const startEditingLiquidDates = (liquid: LiquidBatch) => {
    setEditingLiquidId(liquid.id);
    setEditLiquidPreparedAt(getParisDateTimeLocalString(new Date(liquid.preparedAt)));
    setEditLiquidFinishedAt(liquid.finishedAt ? getParisDateTimeLocalString(new Date(liquid.finishedAt)) : '');
  };

  const handleSaveLiquidDates = (id: string) => {
    if (onUpdateLiquidDates) {
      onUpdateLiquidDates(
        id,
        parisDateTimeLocalToISO(editLiquidPreparedAt),
        editLiquidFinishedAt ? parisDateTimeLocalToISO(editLiquidFinishedAt) : undefined
      );
    }
    setEditingLiquidId(null);
  };

  const [refillMessage, setRefillMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Save to localStorage
  React.useEffect(() => {
    try {
      localStorage.setItem('vape_ragnarok_batch', JSON.stringify(ragnarokBatch));
    } catch (e) {
      console.warn("Unable to save ragnarok batch to localStorage:", e);
    }
  }, [ragnarokBatch]);

  // Update times when forms open
  React.useEffect(() => {
    if (showAddForm) {
      setPreparedAt(getParisDateTimeLocalString());
    }
  }, [showAddForm]);

  const activeLiquids = liquids.filter(l => !l.isFinished).sort(
    (a, b) => new Date(b.preparedAt).getTime() - new Date(a.preparedAt).getTime()
  );
  const finishedLiquids = liquids.filter(l => l.isFinished).sort(
    (a, b) => new Date(b.preparedAt).getTime() - new Date(a.preparedAt).getTime()
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !quantityMl) return;

    onAddLiquid({
      name: name.trim(),
      preparedAt: parisDateTimeLocalToISO(preparedAt),
      quantityMl: parseFloat(quantityMl),
      nicotineMg: nicotineMg ? parseFloat(nicotineMg) : undefined,
      pgVgRatio: pgVgRatio || undefined,
      aromaPercent: aromaPercent ? parseFloat(aromaPercent) : undefined,
      notes: notes.trim() || undefined
    });

    // Reset fields
    setName('');
    setPreparedAt(getParisDateTimeLocalString());
    setQuantityMl('50');
    setNicotineMg('3');
    setPgVgRatio('50/50');
    setAromaPercent('12');
    setNotes('');
    setShowAddForm(false);
  };

  const handleRagnarokRefill = () => {
    setErrorMessage(null);
    setRefillMessage(null);

    if (ragnarokBatch.currentVolume < 100) {
      setErrorMessage("⚠️ Volume insuffisant ! Il ne reste que " + ragnarokBatch.currentVolume + " ml dans votre préparation. Veuillez d'abord refaire une préparation de 635 ml.");
      return;
    }

    const newVolume = ragnarokBatch.currentVolume - 100;
    const nowStr = new Date().toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Europe/Paris'
    });

    const nowISO = new Date().toISOString();

    // Si c'est le tout premier rempotage de la cuve active,
    // on met à jour la date de fin de la cuve précédente archivée dans l'historique !
    if (!ragnarokBatch.firstRefilledAt) {
      setRagnarokHistory(prev => {
        if (prev.length > 0) {
          const updated = [...prev];
          updated[0] = {
            ...updated[0],
            endedAt: nowISO
          };
          return updated;
        }
        return prev;
      });
    }

    setRagnarokBatch(prev => ({
      ...prev,
      currentVolume: newVolume,
      lastRefilledAt: nowStr,
      firstRefilledAt: prev.firstRefilledAt || nowISO
    }));

    // Auto-create the 100ml bottle inside the active liquids log
    onAddLiquid({
      name: "Ragnarök Ultimate (Flacon)",
      preparedAt: new Date().toISOString(),
      quantityMl: 100,
      nicotineMg: 3,
      pgVgRatio: "50/50",
      aromaPercent: 5.5, // 35ml out of 635ml is ~5.51%
      notes: "Rempoté de la grande préparation de 635ml"
    }, true);

    if (newVolume <= 135) {
      setRefillMessage(`✅ Flacon de 100 ml rempli avec succès ! ⚠️ ATTENTION : il ne reste plus que ${newVolume} ml dans votre préparation principale (presque 100 ml restants). Pensez à relancer une préparation de 635 ml !`);
    } else {
      setRefillMessage(`✅ Flacon de 100 ml rempli avec succès ! Il reste désormais ${newVolume} ml dans votre préparation principale.`);
    }
  };

  const handleTransferToRecovery = () => {
    const leftover = ragnarokBatch.currentVolume;
    if (leftover <= 0) return;
    
    const currentRecovery = ragnarokBatch.recoveryVolume || 0;
    const newRecovery = Math.min(125, currentRecovery + leftover);
    
    setRagnarokBatch(prev => ({
      ...prev,
      currentVolume: 0,
      recoveryVolume: newRecovery
    }));
    
    setRefillMessage(`📥 ${leftover} ml ont été transférés de la cuve active vers votre flacon de récupération (Capacité max 125 ml).`);
  };

  const handleRecoveryRefill = () => {
    setErrorMessage(null);
    setRefillMessage(null);

    const currentRecovery = ragnarokBatch.recoveryVolume || 0;
    if (currentRecovery < 100) {
      setErrorMessage("⚠️ Volume insuffisant dans le flacon de récupération ! Il vous faut au moins 100 ml.");
      return;
    }

    const newRecovery = currentRecovery - 100;
    const nowStr = new Date().toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Europe/Paris'
    });

    setRagnarokBatch(prev => ({
      ...prev,
      recoveryVolume: newRecovery,
      lastRefilledAt: nowStr
    }));

    // Auto-create the 100ml bottle from recovery inside the active liquids log
    onAddLiquid({
      name: "Ragnarök Ultimate (Récupération)",
      preparedAt: new Date().toISOString(),
      quantityMl: 100,
      nicotineMg: 3,
      pgVgRatio: "50/50",
      aromaPercent: 5.5, // Same as standard
      notes: "Rempoté depuis le flacon de récupération (restes de cuve)"
    }, true);

    setRefillMessage(`✅ Flacon de 100 ml rempli avec succès depuis le flacon de récupération ! Le grand flacon de 635 ml n'a pas été décompté. Reste dans le flacon de récupération : ${newRecovery} ml.`);
  };

  const handleRagnarokPrepareBatch = () => {
    try {
      setErrorMessage(null);
      setRefillMessage(null);

      if (!ragnarokBatch) {
        setErrorMessage("⚠️ Impossible de lire les données de la cuve.");
        return;
      }

      const neededBase = 500;
      const neededBoosters = 10;
      const neededAroma = 35;

      const baseStock = typeof ragnarokBatch.baseStock === 'number' && !isNaN(ragnarokBatch.baseStock) ? ragnarokBatch.baseStock : 0;
      const boostersStock = typeof ragnarokBatch.boostersStock === 'number' && !isNaN(ragnarokBatch.boostersStock) ? ragnarokBatch.boostersStock : 0;
      const currentVolume = typeof ragnarokBatch.currentVolume === 'number' && !isNaN(ragnarokBatch.currentVolume) ? ragnarokBatch.currentVolume : 0;
      const recoveryVolume = typeof ragnarokBatch.recoveryVolume === 'number' && !isNaN(ragnarokBatch.recoveryVolume) ? ragnarokBatch.recoveryVolume : 0;

      let tempFull = typeof ragnarokBatch.fullConcentrateBottles === 'number' && !isNaN(ragnarokBatch.fullConcentrateBottles) ? ragnarokBatch.fullConcentrateBottles : 0;
      let tempPartial = typeof ragnarokBatch.partialConcentrateVolume === 'number' && !isNaN(ragnarokBatch.partialConcentrateVolume) ? ragnarokBatch.partialConcentrateVolume : 0;

      const totalAroma = tempFull * 30 + tempPartial;

      if (baseStock < neededBase || boostersStock < neededBoosters || totalAroma < neededAroma) {
        const missing = [];
        if (baseStock < neededBase) missing.push(`${neededBase - baseStock} ml de Base`);
        if (boostersStock < neededBoosters) missing.push(`${neededBoosters - boostersStock} booster(s)`);
        if (totalAroma < neededAroma) missing.push(`${neededAroma - totalAroma} ml d'Arôme (il vous manque du concentré)`);

        setErrorMessage(`❌ Impossible de lancer la préparation ! Ingrédients manquants dans votre stock : ${missing.join(', ')}. Veuillez enregistrer vos achats de kit.`);
        return;
      }

      // Unpack 1 full bottle into the partial volume if needed
      if (tempPartial < 5) {
        if (tempFull >= 1) {
          tempFull -= 1;
          tempPartial += 30;
        }
      }

      // Consume 1 full bottle and 5ml from partial
      if (tempFull < 1) {
        if (tempPartial >= 35) {
          tempPartial -= 35;
        }
      } else {
        tempFull -= 1;
        tempPartial -= 5;
      }

      const newConcentrateStock = tempFull * 30 + tempPartial;
      const leftover = currentVolume;
      const newRecovery = Math.min(125, recoveryVolume + leftover);
      const nowISO = new Date().toISOString();

      // Archive current batch to history if it has been prepared
      if (ragnarokBatch.preparedAt) {
        let oldPreparedAt = ragnarokBatch.preparedAt;
        const testDate = new Date(oldPreparedAt);
        if (isNaN(testDate.getTime())) {
          oldPreparedAt = nowISO;
        }

        let oldFirstRefilledAt = ragnarokBatch.firstRefilledAt;
        if (oldFirstRefilledAt) {
          const testFirstDate = new Date(oldFirstRefilledAt);
          if (isNaN(testFirstDate.getTime())) {
            oldFirstRefilledAt = undefined;
          }
        }

        setRagnarokHistory(prev => {
          const currentList = Array.isArray(prev) ? prev : [];
          return [
            {
              id: Math.random().toString(36).substring(2, 9),
              preparedAt: oldPreparedAt,
              firstRefilledAt: oldFirstRefilledAt,
              endedAt: nowISO
            },
            ...currentList
          ];
        });
      }

      setRagnarokBatch(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          currentVolume: 635,
          recoveryVolume: newRecovery,
          baseStock: Math.max(0, baseStock - neededBase),
          boostersStock: Math.max(0, boostersStock - neededBoosters),
          fullConcentrateBottles: tempFull,
          partialConcentrateVolume: tempPartial,
          concentrateStock: newConcentrateStock,
          totalPrepared: (prev.totalPrepared || 0) + 1,
          preparedAt: nowISO,
          firstRefilledAt: undefined
        };
      });

      let successMsg = `🧪 Nouvelle préparation de 635 ml créée avec succès ! Vos stocks d'ingrédients ont été déduits (500ml base, 10 boosters, 1 flacon entier de 30ml de concentré et 5ml du flacon entamé).`;
      if (leftover > 0) {
        successMsg += ` De plus, les ${leftover} ml restants dans la cuve ont été reversés dans votre flacon de récupération.`;
      }
      setRefillMessage(successMsg);

    } catch (err) {
      console.error("Unexpected error in handleRagnarokPrepareBatch:", err);
      setErrorMessage("⚠️ Une erreur inattendue est survenue lors de la préparation.");
    }
  };

  const handleRagnarokBuyKit = (concentrateCount: 2 | 3) => {
    setErrorMessage(null);
    const addedAroma = concentrateCount * 30;
    
    setRagnarokBatch(prev => {
      if (!prev) return prev;
      const newFull = (prev.fullConcentrateBottles || 0) + concentrateCount;
      const newConcentrateStock = newFull * 30 + (prev.partialConcentrateVolume || 0);
      return {
        ...prev,
        baseStock: (prev.baseStock || 0) + 1000,
        boostersStock: (prev.boostersStock || 0) + 20,
        fullConcentrateBottles: newFull,
        concentrateStock: newConcentrateStock
      };
    });

    setRefillMessage(`🛒 Kit d'achat enregistré avec ${concentrateCount} Concentrés ! +1 Litre de Base, +20 Boosters de Nicotine et +${addedAroma} ml d'Arôme Ragnarök (${concentrateCount} flacons de 30ml) ajoutés à vos stocks.`);
    
    if (onAddPurchase) {
      onAddPurchase(
        `Achat Kit Ragnarök DIY (1L Base + 20 Boosters + ${concentrateCount} Concentrés)`,
        `Achat enregistré depuis le bouton rapide DIY de la cuve Ragnarök (Ajout de 1 Litre de Base, 20 Boosters et ${concentrateCount} flacons de 30ml de Concentré à vos réserves).`
      );
    }
  };

  const handleAdjustStock = (field: 'baseStock' | 'boostersStock' | 'concentrateStock' | 'currentVolume', amount: number) => {
    setRagnarokBatch(prev => {
      const newVal = Math.max(0, prev[field] + amount);
      if (field === 'concentrateStock') {
        const full = Math.floor(newVal / 30);
        const partial = newVal % 30;
        return {
          ...prev,
          concentrateStock: newVal,
          fullConcentrateBottles: full,
          partialConcentrateVolume: partial
        };
      }
      return {
        ...prev,
        [field]: newVal
      };
    });
  };

  // Quick stats
  const totalActiveMl = activeLiquids.reduce((acc, curr) => acc + curr.quantityMl, 0);
  const totalFinishedMl = finishedLiquids.reduce((acc, curr) => acc + curr.quantityMl, 0);

  return (
    <div className="space-y-8" id="liquid-tracker-container">
      {/* Visual Quick Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 flex items-center justify-between relative overflow-hidden">
          <div className="absolute -top-12 -right-12 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl pointer-events-none"></div>
          <div className="relative z-10">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Stock actif disponible</span>
            <span className="text-3xl font-black text-white font-mono mt-1 block tracking-tight">
              {totalActiveMl} <span className="text-sm font-bold text-slate-500 uppercase tracking-normal">ml</span>
            </span>
            <p className="text-xs text-emerald-400 font-medium mt-1">Répartis sur {activeLiquids.length} flacons</p>
          </div>
          <div className="p-3.5 bg-emerald-500/10 text-emerald-400 rounded-2xl border border-emerald-500/20 shadow-[0_0_15px_rgba(16,185,129,0.1)]">
            <Droplet className="w-8 h-8 fill-emerald-500/20" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 flex items-center justify-between relative overflow-hidden">
          <div className="absolute -top-12 -right-12 w-24 h-24 bg-cyan-500/5 rounded-full blur-2xl pointer-events-none"></div>
          <div className="relative z-10">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Volume total consommé</span>
            <span className="text-3xl font-black text-white font-mono mt-1 block tracking-tight">
              {totalFinishedMl} <span className="text-sm font-bold text-slate-500 uppercase tracking-normal">ml</span>
            </span>
            <p className="text-xs text-cyan-400 font-medium mt-1">{finishedLiquids.length} préparations terminées</p>
          </div>
          <div className="p-3.5 bg-cyan-500/10 text-cyan-400 rounded-2xl border border-cyan-500/20 shadow-[0_0_15px_rgba(34,211,238,0.1)]">
            <PackageCheck className="w-8 h-8" />
          </div>
        </div>
      </div>

      {/* Suivi de la Cuve Ragnarök 635ml */}
      <div className="bg-slate-900 rounded-3xl border border-slate-800/80 p-6 md:p-8 relative overflow-hidden" id="ragnarok-cuve-tracker">
        {/* Ambient background glow */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-cyan-500/[0.02] rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between border-b border-slate-850 pb-5 mb-6 gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 text-[9px] font-black uppercase tracking-wider bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 rounded-full">Suivi Cuve</span>
              <span className="text-xs text-slate-500 font-semibold">• Ragnarök Ultimate DIY</span>
            </div>
            <h2 className="text-xl md:text-2xl font-black text-white font-display mt-1">
              Suivi de ma Cuve Ragnarök <span className="text-cyan-500">635 ml</span>
            </h2>
            <p className="text-slate-400 text-xs mt-1">
              Rempotez vos flacons de 100 ml et suivez le niveau restant de votre grande préparation en temps réel.
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-2 w-full lg:w-auto shrink-0">
            <button
              type="button"
              onClick={() => handleRagnarokBuyKit(3)}
              className="px-3.5 py-2.5 bg-slate-950 border border-slate-850 hover:border-slate-700/60 text-slate-300 hover:text-white text-[10px] sm:text-xs font-black uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer font-display"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-cyan-400" />
              Achat Kit (3 Concentrés)
            </button>
            <button
              type="button"
              onClick={() => handleRagnarokBuyKit(2)}
              className="px-3.5 py-2.5 bg-slate-950 border border-slate-850 hover:border-slate-700/60 text-slate-300 hover:text-white text-[10px] sm:text-xs font-black uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer font-display"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-purple-400" />
              Achat Kit (2 Concentrés)
            </button>
          </div>
        </div>

        {/* Local Feedbacks */}
        <AnimatePresence mode="wait">
          {refillMessage && (
            <motion.div
              key="refill-success-message"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-5 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-slate-200 text-xs font-medium leading-relaxed flex items-start gap-3"
            >
              <div className="p-1 bg-emerald-500/20 rounded-lg shrink-0 mt-0.5">
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              </div>
              <div className="flex-1">
                <span>{refillMessage}</span>
                <button
                  type="button"
                  onClick={() => setRefillMessage(null)}
                  className="ml-2 text-[10px] underline hover:text-white font-semibold cursor-pointer"
                >
                  Masquer
                </button>
              </div>
            </motion.div>
          )}

          {errorMessage && (
            <motion.div
              key="refill-error-message"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-5 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-slate-200 text-xs font-medium leading-relaxed flex items-start gap-3"
            >
              <div className="p-1 bg-rose-500/20 rounded-lg shrink-0 mt-0.5">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
              </div>
              <div className="flex-1">
                <span>{errorMessage}</span>
                <button
                  type="button"
                  onClick={() => setErrorMessage(null)}
                  className="ml-2 text-[10px] underline hover:text-white font-semibold cursor-pointer"
                >
                  Masquer
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 relative z-10">
          {/* LEFT: Gauge and Core Actions */}
          <div className="lg:col-span-7 bg-slate-950/40 border border-slate-850 p-5 rounded-2xl flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5 font-display">
                  <Database className="w-3.5 h-3.5 text-cyan-400" /> État de la Cuve active
                </span>
                {ragnarokBatch.currentVolume <= 135 ? (
                  <span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-lg border border-amber-500/20 flex items-center gap-1 animate-pulse">
                    <AlertTriangle className="w-3 h-3" /> Niveau bas !
                  </span>
                ) : (
                  <span className="text-[10px] font-bold text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded-lg border border-cyan-500/20">
                    Mélange opérationnel
                  </span>
                )}
              </div>

              {/* Side-by-side Vessels */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                {/* VESSEL 1: CUVE ACTIVE */}
                <div className="bg-slate-900/60 p-4 rounded-2xl border border-slate-850 flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-xs font-bold text-slate-400 block">Cuve active</span>
                        <span className="text-2xl font-black text-white font-mono tracking-tight mt-0.5 block">
                          {ragnarokBatch.currentVolume} <span className="text-xs text-slate-500 uppercase font-bold">ml</span>
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] font-mono font-bold text-slate-500 block">Capacité Max</span>
                        <span className="text-xs font-mono font-bold text-slate-400">635 ml</span>
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="h-3 w-full bg-slate-950 rounded-full overflow-hidden border border-slate-850 p-0.5 relative mt-3">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-emerald-400 shadow-[0_0_8px_#22d3ee] transition-all duration-500 ease-out"
                        style={{ width: `${Math.min(100, Math.max(0, isNaN(Number(ragnarokBatch?.currentVolume)) ? 0 : (Number(ragnarokBatch?.currentVolume || 0) / 635) * 100))}%` }}
                      />
                      {/* Mark at 100ml */}
                      <div className="absolute top-0 bottom-0 left-[15.7%] border-l border-dashed border-slate-800 pointer-events-none" title="Seuil 100ml" />
                    </div>

                    <span className="text-[10px] text-slate-400 block mt-1.5">
                      Prêt pour {Math.floor(ragnarokBatch.currentVolume / 100)} flacons de 100 ml
                    </span>

                    <div className="mt-3 pt-2 border-t border-slate-850/50 space-y-1 text-[10px] text-slate-400 font-medium">
                      <p className="flex justify-between">
                        <span className="text-slate-500">Préparé le :</span>
                        <span className="font-mono text-slate-300">{ragnarokBatch.preparedAt ? formatDate(ragnarokBatch.preparedAt) : 'Inconnu'}</span>
                      </p>
                      <p className="flex justify-between">
                        <span className="text-slate-500">1er rempotage (100ml) :</span>
                        <span className="font-mono text-slate-300">
                          {ragnarokBatch.firstRefilledAt ? formatDate(ragnarokBatch.firstRefilledAt) : 'Aucun pour le moment'}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex justify-between items-center text-[10px] text-slate-500 pt-3 border-t border-slate-850/50 mt-3">
                    <span>Ajuster cuve :</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleAdjustStock('currentVolume', -10)}
                        className="w-5 h-5 bg-slate-950 hover:bg-slate-850 border border-slate-800 text-slate-400 hover:text-white rounded flex items-center justify-center font-bold text-[10px]"
                      >
                        -
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRagnarokBatch(prev => ({
                            ...prev,
                            currentVolume: Math.min(635, prev.currentVolume + 10)
                          }));
                        }}
                        className="w-5 h-5 bg-slate-950 hover:bg-slate-850 border border-slate-800 text-slate-400 hover:text-white rounded flex items-center justify-center font-bold text-[10px]"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Manual Transfer Leftovers to Recovery bottle button */}
                  {ragnarokBatch.currentVolume > 0 && ragnarokBatch.currentVolume < 100 && (
                    <button
                      type="button"
                      onClick={handleTransferToRecovery}
                      className="w-full mt-3 py-1.5 px-2 bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/20 text-purple-300 rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all"
                    >
                      <ArrowRight className="w-3 h-3 text-purple-400" />
                      Mettre {ragnarokBatch.currentVolume}ml dans flacon de reste
                    </button>
                  )}
                </div>

                {/* VESSEL 2: FLACON DE RÉCUPÉRATION */}
                <div className="bg-slate-900/60 p-4 rounded-2xl border border-slate-850 flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-xs font-bold text-slate-400 block">Flacon de reste</span>
                        <span className="text-2xl font-black text-purple-400 font-mono tracking-tight mt-0.5 block">
                          {ragnarokBatch.recoveryVolume || 0} <span className="text-xs text-slate-500 uppercase font-bold">ml</span>
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] font-mono font-bold text-slate-500 block">Capacité Max</span>
                        <span className="text-xs font-mono font-bold text-slate-400">125 ml</span>
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="h-3 w-full bg-slate-950 rounded-full overflow-hidden border border-slate-850 p-0.5 relative mt-3">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-purple-500 to-purple-400 shadow-[0_0_8px_rgba(168,85,247,0.5)] transition-all duration-500 ease-out"
                        style={{ width: `${Math.min(100, Math.max(0, isNaN(Number(ragnarokBatch?.recoveryVolume)) ? 0 : (Number(ragnarokBatch?.recoveryVolume || 0) / 125) * 100))}%` }}
                      />
                      {/* Mark at 100ml */}
                      <div className="absolute top-0 bottom-0 left-[80%] border-l border-dashed border-slate-800 pointer-events-none" title="Seuil 100ml" />
                    </div>

                    <span className="text-[10px] text-slate-400 block mt-1.5">
                      Reste reversé d&apos;anciennes cuves (125 ml max)
                    </span>
                  </div>

                  <div className="flex justify-between items-center text-[10px] text-slate-500 pt-3 border-t border-slate-850/50 mt-3">
                    <span>Ajuster reste :</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setRagnarokBatch(prev => ({
                            ...prev,
                            recoveryVolume: Math.max(0, (prev.recoveryVolume || 0) - 10)
                          }));
                        }}
                        className="w-5 h-5 bg-slate-950 hover:bg-slate-850 border border-slate-800 text-slate-400 hover:text-white rounded flex items-center justify-center font-bold text-[10px]"
                      >
                        -
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRagnarokBatch(prev => ({
                            ...prev,
                            recoveryVolume: Math.min(125, (prev.recoveryVolume || 0) + 10)
                          }));
                        }}
                        className="w-5 h-5 bg-slate-950 hover:bg-slate-850 border border-slate-800 text-slate-400 hover:text-white rounded flex items-center justify-center font-bold text-[10px]"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

          {/* Core Action Buttons */}
          <div className="mt-6 border-t border-slate-850/60 pt-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Button 1: Normal refill from Cuve Active */}
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={handleRagnarokRefill}
                  disabled={ragnarokBatch.currentVolume < 100}
                  className={`w-full py-4 rounded-2xl font-black text-xs uppercase tracking-widest font-display flex items-center justify-center gap-2 cursor-pointer transition-all ${
                    ragnarokBatch.currentVolume >= 100
                      ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400 hover:scale-[1.02] shadow-lg shadow-cyan-500/10'
                      : 'bg-slate-900 text-slate-600 border border-slate-850 cursor-not-allowed'
                  }`}
                >
                  <RefreshCw className="w-4.5 h-4.5 animate-spin-slow" />
                  Rempoter 100 ml (Cuve)
                </button>
                <span className="text-[10px] text-slate-500 text-center block">Soutire 100ml de la préparation active</span>
              </div>

              {/* Button 2: Refill from Recovery */}
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={handleRecoveryRefill}
                  disabled={(ragnarokBatch.recoveryVolume || 0) < 100}
                  className={`w-full py-4 rounded-2xl font-black text-xs uppercase tracking-widest font-display flex items-center justify-center gap-2 cursor-pointer transition-all ${
                    (ragnarokBatch.recoveryVolume || 0) >= 100
                      ? 'bg-purple-500 text-white hover:bg-purple-400 hover:scale-[1.02] shadow-lg shadow-purple-500/10'
                      : 'bg-slate-900 text-slate-600 border border-slate-850 cursor-not-allowed'
                  }`}
                >
                  <Beaker className="w-4.5 h-4.5 text-purple-200 animate-pulse" />
                  Rempoter 100 ml (Reste)
                </button>
                <span className="text-[10px] text-slate-500 text-center block">Soutire 100ml du flacon de reste (SANS décompter la cuve)</span>
              </div>
            </div>

            {/* Hint message when recovery bottle has >= 100 ml */}
            {(ragnarokBatch.recoveryVolume || 0) >= 100 && (
              <div className="p-3 bg-purple-500/10 border border-purple-500/20 rounded-xl text-[11px] text-purple-300 font-medium text-center">
                ✨ Votre flacon de reste a atteint ou dépassé 100 ml ({ragnarokBatch.recoveryVolume} ml) ! Vous pouvez le vider en rempotant un flacon de 100 ml sans décompter la cuve de 635 ml.
              </div>
            )}

            <div className="flex justify-between items-center text-[10px] text-slate-400 font-medium pt-2">
              <span>Dernier remplissage :</span>
              <span className="font-mono text-slate-300">
                {ragnarokBatch.lastRefilledAt || "Aucun pour le moment"}
              </span>
            </div>
          </div>
          </div>

          {/* RIGHT: Raw Stock & Mixing */}
          <div className="lg:col-span-5 bg-slate-950/40 border border-slate-850 p-5 rounded-2xl flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5 font-display mb-4">
                <Layers className="w-3.5 h-3.5 text-emerald-400" /> Vos Réserves d&apos;Ingrédients
              </span>

              {/* Ingredients list */}
              <div className="space-y-3.5">
                {/* BASE */}
                <div className="flex items-center justify-between p-2.5 bg-slate-900/60 rounded-xl border border-slate-850">
                  <div className="flex items-center gap-2.5">
                    <div className="p-1.5 bg-cyan-500/10 rounded-lg text-cyan-400 border border-cyan-500/10">
                      <Droplet className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-white block leading-none">Base Neutre</span>
                      <span className="text-[10px] text-slate-500 mt-1 block">(-500 ml par mélange)</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleAdjustStock('baseStock', -50)}
                      className="w-6 h-6 bg-slate-950 hover:bg-slate-850 border border-slate-800 text-slate-400 rounded flex items-center justify-center text-xs font-bold"
                    >
                      -
                    </button>
                    <span className="text-xs font-bold text-slate-200 font-mono w-16 text-center">
                      {ragnarokBatch.baseStock} ml
                    </span>
                    <button
                      type="button"
                      onClick={() => handleAdjustStock('baseStock', 50)}
                      className="w-6 h-6 bg-slate-950 hover:bg-slate-850 border border-slate-800 text-slate-400 rounded flex items-center justify-center text-xs font-bold"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* BOOSTERS */}
                <div className="flex items-center justify-between p-2.5 bg-slate-900/60 rounded-xl border border-slate-850">
                  <div className="flex items-center gap-2.5">
                    <div className="p-1.5 bg-amber-500/10 rounded-lg text-amber-400 border border-amber-500/10">
                      <Zap className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-white block leading-none">Boosters Nicotine</span>
                      <span className="text-[10px] text-slate-500 mt-1 block">(-10 u par mélange)</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleAdjustStock('boostersStock', -1)}
                      className="w-6 h-6 bg-slate-950 hover:bg-slate-850 border border-slate-800 text-slate-400 rounded flex items-center justify-center text-xs font-bold"
                    >
                      -
                    </button>
                    <span className="text-xs font-bold text-slate-200 font-mono w-16 text-center">
                      {ragnarokBatch.boostersStock} u
                    </span>
                    <button
                      type="button"
                      onClick={() => handleAdjustStock('boostersStock', 1)}
                      className="w-6 h-6 bg-slate-950 hover:bg-slate-850 border border-slate-800 text-slate-400 rounded flex items-center justify-center text-xs font-bold"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* AROMA PANEL */}
                <div className="p-3.5 bg-slate-900/60 rounded-xl border border-slate-850 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="p-1.5 bg-purple-500/10 rounded-lg text-purple-400 border border-purple-500/10">
                        <Sparkles className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-xs font-bold text-white block leading-none">Arômes Ragnarök</span>
                        <span className="text-[10px] text-slate-500 mt-1 block">(-35 ml par mélange)</span>
                      </div>
                    </div>
                    <span className="text-xs font-mono font-bold text-purple-400 bg-purple-500/10 px-2.5 py-0.5 rounded-full border border-purple-500/20">
                      Total: {ragnarokBatch.concentrateStock} ml
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-1.5 border-t border-slate-850/50">
                    {/* Flacons Entiers */}
                    <div className="bg-slate-950/50 p-2 rounded-lg border border-slate-850/50">
                      <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block">Flacons Entiers (30ml)</span>
                      <div className="flex items-center justify-between mt-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setRagnarokBatch(prev => {
                              const newFull = Math.max(0, prev.fullConcentrateBottles - 1);
                              return {
                                ...prev,
                                fullConcentrateBottles: newFull,
                                concentrateStock: newFull * 30 + prev.partialConcentrateVolume
                              };
                            });
                          }}
                          className="w-5 h-5 bg-slate-900 hover:bg-slate-850 border border-slate-800 text-slate-400 rounded flex items-center justify-center text-[10px] font-bold"
                        >
                          -
                        </button>
                        <span className="text-xs font-bold text-slate-200 font-mono">
                          {ragnarokBatch.fullConcentrateBottles} u
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setRagnarokBatch(prev => {
                              const newFull = prev.fullConcentrateBottles + 1;
                              return {
                                ...prev,
                                fullConcentrateBottles: newFull,
                                concentrateStock: newFull * 30 + prev.partialConcentrateVolume
                              };
                            });
                          }}
                          className="w-5 h-5 bg-slate-900 hover:bg-slate-850 border border-slate-800 text-slate-400 rounded flex items-center justify-center text-[10px] font-bold"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    {/* Flacon Entamé (Le 3ème) */}
                    <div className="bg-slate-950/50 p-2 rounded-lg border border-slate-850/50">
                      <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block">Le 3ème Flacon (Entamé)</span>
                      <div className="flex items-center justify-between mt-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setRagnarokBatch(prev => {
                              const newPartial = Math.max(0, prev.partialConcentrateVolume - 1);
                              return {
                                ...prev,
                                partialConcentrateVolume: newPartial,
                                concentrateStock: prev.fullConcentrateBottles * 30 + newPartial
                              };
                            });
                          }}
                          className="w-5 h-5 bg-slate-900 hover:bg-slate-850 border border-slate-800 text-slate-400 rounded flex items-center justify-center text-[10px] font-bold"
                        >
                          -
                        </button>
                        <span className="text-xs font-bold text-slate-200 font-mono">
                          {ragnarokBatch.partialConcentrateVolume} ml
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setRagnarokBatch(prev => {
                              const newPartial = Math.min(30, prev.partialConcentrateVolume + 1);
                              return {
                                ...prev,
                                partialConcentrateVolume: newPartial,
                                concentrateStock: prev.fullConcentrateBottles * 30 + newPartial
                              };
                            });
                          }}
                          className="w-5 h-5 bg-slate-900 hover:bg-slate-850 border border-slate-800 text-slate-400 rounded flex items-center justify-center text-[10px] font-bold"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Visual Glance Widget */}
                  <div className="mt-2.5 p-2.5 bg-slate-950 border border-slate-850/60 rounded-xl space-y-2">
                    <div className="flex justify-between items-center text-[10px] font-bold">
                      <span className="text-slate-400">Reste dans le flacon entamé :</span>
                      <span className="text-cyan-400 font-mono">{ragnarokBatch.partialConcentrateVolume} ml / 30 ml</span>
                    </div>

                    {/* Progress indicators for the 6 preparations of 5ml */}
                    <div className="grid grid-cols-6 gap-1">
                      {Array.from({ length: 6 }).map((_, idx) => {
                        const threshold = (idx + 1) * 5;
                        const isAvailable = ragnarokBatch.partialConcentrateVolume >= threshold;
                        return (
                          <div
                            key={idx}
                            className={`h-2 rounded transition-all duration-300 ${
                              isAvailable
                                ? 'bg-purple-500 shadow-[0_0_6px_rgba(168,85,247,0.4)]'
                                : 'bg-slate-850'
                            }`}
                            title={`Préparation ${idx + 1} (${threshold}ml)`}
                          />
                        );
                      })}
                    </div>

                    <div className="flex justify-between items-center text-[10px] pt-1.5 border-t border-slate-850/40">
                      <span className="text-slate-500">Préparations possibles avec ce 3ème flacon :</span>
                      <span className="font-mono font-bold text-white text-xs bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                        {Math.floor(ragnarokBatch.partialConcentrateVolume / 5)} / 6
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Mix/Prepare Trigger Button */}
            <div className="mt-6 border-t border-slate-850/60 pt-5">
              <button
                type="button"
                onClick={handleRagnarokPrepareBatch}
                className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl cursor-pointer transition-all flex items-center justify-center gap-2 font-display shadow-lg shadow-emerald-500/10"
              >
                <Beaker className="w-4 h-4" />
                Lancer un mélange de 635 ml
              </button>
              
              <div className="flex justify-between items-center mt-3 text-[10px] text-slate-500">
                <span>Mélanges complets réalisés :</span>
                <span className="font-mono font-bold text-slate-400">{ragnarokBatch.totalPrepared}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main trigger and Add Form */}
      <div className="bg-slate-900 rounded-3xl border border-slate-800/80 p-6 md:p-8" id="liquid-form-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-850 pb-5 mb-5 gap-4">
          <div>
            <h2 className="text-2xl font-black text-white font-display">Préparer mon E-Liquide (DIY)</h2>
            <p className="text-slate-400 text-xs mt-1">Enregistrez la date et la quantité quand vous refaites votre liquide.</p>
          </div>
          {!showAddForm && (
            <button
              onClick={() => setShowAddForm(true)}
              className="px-5 py-3 bg-cyan-500 text-slate-950 font-black rounded-2xl hover:bg-cyan-400 shadow-lg shadow-cyan-500/10 transition-all flex items-center gap-2 cursor-pointer text-xs uppercase tracking-wider font-display"
              id="btn-show-add-liquid-form"
            >
              <Plus className="w-4 h-4" />
              Refaire un produit
            </button>
          )}
        </div>

        <AnimatePresence>
          {showAddForm && (
            <motion.div
              key="add-liquid-form-wrapper"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <form onSubmit={handleSubmit} className="space-y-4 bg-slate-950/40 p-5 rounded-2xl border border-slate-850">
                <div className="flex items-center justify-between border-b border-slate-850/60 pb-3">
                  <h3 className="font-bold text-white font-display">Nouveau flacon de liquide</h3>
                  <button 
                    type="button" 
                    onClick={() => setShowAddForm(false)}
                    className="text-xs text-slate-500 hover:text-slate-300 underline font-semibold"
                  >
                    Annuler
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      Nom du e-liquide / Arôme <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Menthe Glaciale, Classic Tabac, Fruits Rouges..."
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/15 focus:border-cyan-500 transition-all"
                    />
                    <div className="flex gap-1.5 mt-2 flex-wrap">
                      {['Menthe Glaciale DIY', 'Classic Caramel', 'Red Astaire Remix', 'Vampire Vape Heis'].map(p => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setName(p)}
                          className="text-[10px] bg-slate-850 hover:bg-slate-800 border border-slate-800 text-slate-300 font-semibold px-2 py-0.5 rounded"
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                        Quantité (ml) <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="number"
                        required
                        min="1"
                        max="1000"
                        placeholder="Ex: 50"
                        value={quantityMl}
                        onChange={(e) => setQuantityMl(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/15 focus:border-cyan-500 transition-all font-mono"
                      />
                      <div className="flex gap-1.5 mt-2">
                        {['30', '50', '100', '200'].map(p => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => setQuantityMl(p)}
                            className="text-[10px] bg-slate-850 hover:bg-slate-800 border border-slate-800 text-slate-300 font-semibold px-2 py-0.5 rounded font-mono"
                          >
                            {p}ml
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                        Taux Nicotine (mg/ml)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        max="50"
                        placeholder="Ex: 3"
                        value={nicotineMg}
                        onChange={(e) => setNicotineMg(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/15 focus:border-cyan-500 transition-all font-mono"
                      />
                      <div className="flex gap-1.5 mt-2">
                        {['0', '3', '6', '12'].map(p => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => setNicotineMg(p)}
                            className="text-[10px] bg-slate-850 hover:bg-slate-800 border border-slate-800 text-slate-300 font-semibold px-2 py-0.5 rounded font-mono"
                          >
                            {p}mg
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      Date de fabrication
                    </label>
                    <input
                      type="datetime-local"
                      required
                      value={preparedAt}
                      onChange={(e) => setPreparedAt(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/15 focus:border-cyan-500 transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      Ratio PG/VG
                    </label>
                    <select
                      value={pgVgRatio}
                      onChange={(e) => setPgVgRatio(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/15 focus:border-cyan-500 transition-all"
                    >
                      <option value="50/50">50/50 (Standard - Idéal MTL)</option>
                      <option value="30/70">30/70 (Grosse vapeur - Sub-ohm)</option>
                      <option value="70/30">70/30 (Fluide - Tirage serré)</option>
                      <option value="20/80">20/80 (Très épais)</option>
                      <option value="100% VG">100% VG (Full Glycérine)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      Dosage Arôme (%)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="50"
                      placeholder="Ex: 15"
                      value={aromaPercent}
                      onChange={(e) => setAromaPercent(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/15 focus:border-cyan-500 transition-all font-mono"
                    />
                    <div className="flex gap-1.5 mt-2">
                      {['10', '12', '15', '20'].map(p => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setAromaPercent(p)}
                          className="text-[10px] bg-slate-850 hover:bg-slate-800 border border-slate-800 text-slate-300 font-semibold px-2 py-0.5 rounded font-mono"
                        >
                          {p}%
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    Notes de préparation (facultatif)
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Ex: Steep conseillé : 5 jours. Dosé à 1.2% d'additif frais..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/15 focus:border-cyan-500 transition-all placeholder:text-slate-600 text-white"
                  />
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs uppercase tracking-widest rounded-xl transition-all flex items-center gap-1.5 cursor-pointer font-display shadow-lg shadow-cyan-500/10"
                  >
                    <Check className="w-4 h-4" />
                    Enregistrer la préparation
                  </button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Lists Section: Active Stock and Finished Batches */}
      <div className="space-y-8">
        {/* Active Stock list */}
        <div className="space-y-4">
          <h3 className="text-xl font-bold text-white tracking-tight flex items-center gap-2.5 font-display">
            <Beaker className="w-5 h-5 text-emerald-400" />
            Flacons en cours d&apos;utilisation ({activeLiquids.length})
          </h3>

          {activeLiquids.length === 0 ? (
            <div className="bg-slate-900 rounded-3xl border border-slate-850 p-8 text-center text-slate-500">
              <Package2 className="w-10 h-10 mx-auto text-slate-700 mb-3" />
              <p className="font-semibold text-slate-400">Aucun eliquide en cours d&apos;utilisation.</p>
              <p className="text-xs mt-1 text-slate-500">Cliquez sur « Refaire un produit » pour enregistrer votre nouvelle préparation.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4" id="active-liquids-list">
              {activeLiquids.map((liquid) => {
                const durationText = (() => {
                  try {
                    if (!liquid.preparedAt) return null;
                    const dateCurrent = new Date(liquid.preparedAt);
                    const dateEnd = new Date();
                    if (isNaN(dateCurrent.getTime())) return null;
                    const diffMs = dateEnd.getTime() - dateCurrent.getTime();
                    if (diffMs <= 0) return "0 j";
                    const totalDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
                    const weeks = Math.floor(totalDays / 7);
                    const days = totalDays % 7;
                    
                    const parts = [];
                    if (weeks > 0) parts.push(`${weeks} sem`);
                    if (days > 0 || weeks === 0) parts.push(`${days} j`);
                    return parts.join(' et ');
                  } catch (e) {
                    return null;
                  }
                })();

                return (
                  <div 
                    key={liquid.id} 
                    className="bg-slate-900 border border-slate-850/80 p-5 rounded-2xl hover:border-slate-800 transition-all flex flex-col justify-between relative overflow-hidden"
                    id={`liquid-item-${liquid.id}`}
                  >
                    <div className="space-y-3">
                      <div className="flex justify-between items-start gap-4">
                        <div>
                          <h4 className="font-bold text-white text-base font-display">{liquid.name}</h4>
                          <p className="text-xs text-slate-400 mt-1 flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-slate-500" /> Rempoté le {formatDate(liquid.preparedAt)}
                          </p>
                          {durationText && (
                            <div className="text-[11px] text-emerald-400 font-medium flex items-center gap-1.5 mt-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                              <span>En cours : <span className="font-bold text-emerald-300">{durationText}</span></span>
                            </div>
                          )}
                        </div>
                        <span className="text-sm font-bold bg-slate-950 text-cyan-400 border border-slate-850 px-3 py-1 rounded-xl font-mono shrink-0">
                          {liquid.quantityMl} ml
                        </span>
                      </div>

                    <div className="flex gap-1.5 flex-wrap">
                      {liquid.nicotineMg !== undefined && (
                        <span className="text-[10px] font-bold bg-amber-500/10 text-amber-400 px-2.5 py-0.5 rounded border border-amber-500/20 font-mono">
                          {liquid.nicotineMg} mg/ml
                        </span>
                      )}
                      {liquid.pgVgRatio && (
                        <span className="text-[10px] font-bold bg-slate-950 text-slate-400 px-2.5 py-0.5 rounded border border-slate-850 font-mono">
                          {liquid.pgVgRatio} PG/VG
                        </span>
                      )}
                      {liquid.aromaPercent && (
                        <span className="text-[10px] font-bold bg-teal-500/10 text-teal-400 px-2.5 py-0.5 rounded border border-teal-500/20 font-mono">
                          {liquid.aromaPercent}% Arôme
                        </span>
                      )}
                    </div>

                    {liquid.notes && (
                      <p className="text-xs text-slate-300 bg-slate-950/60 p-3 rounded-xl border border-slate-850/60 italic">
                        &ldquo;{liquid.notes}&rdquo;
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-850/80 mt-4 pt-3 gap-2">
                    <button
                      onClick={() => onToggleFinished(liquid.id)}
                      className="text-xs font-bold text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 px-3 py-2 rounded-xl border border-emerald-500/20 flex items-center gap-1.5 cursor-pointer transition-all uppercase tracking-wider font-display"
                    >
                      <Check className="w-3.5 h-3.5" /> Terminer le flacon
                    </button>

                    <button
                      onClick={() => {
                        if(confirm('Supprimer définitivement ce flacon de l\'historique ?')) {
                          onDeleteLiquid(liquid.id);
                        }
                      }}
                      className="p-2 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all cursor-pointer border border-transparent hover:border-red-500/20"
                      title="Supprimer la fiche"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
            </div>
          )}
        </div>

        {/* Finished Batches list */}
        {finishedLiquids.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-400 tracking-tight flex items-center gap-2 font-display">
              <PackageCheck className="w-5 h-5 text-slate-500" />
              Préparations terminées / consommées ({finishedLiquids.length})
            </h3>

            <div className="bg-slate-900 border border-slate-850 rounded-2xl divide-y divide-slate-850 overflow-hidden" id="finished-liquids-list">
              {finishedLiquids.map((liquid) => {
                const isEditingLiquid = editingLiquidId === liquid.id;

                const durationText = (() => {
                  try {
                    if (!liquid.preparedAt) return null;
                    const dateCurrent = new Date(liquid.preparedAt);
                    const dateEnd = liquid.finishedAt ? new Date(liquid.finishedAt) : new Date();
                    if (isNaN(dateCurrent.getTime()) || isNaN(dateEnd.getTime())) return null;
                    const diffMs = dateEnd.getTime() - dateCurrent.getTime();
                    if (diffMs <= 0) return "0 j";
                    const totalDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
                    const weeks = Math.floor(totalDays / 7);
                    const days = totalDays % 7;
                    
                    const parts = [];
                    if (weeks > 0) parts.push(`${weeks} sem`);
                    if (days > 0 || weeks === 0) parts.push(`${days} j`);
                    return parts.join(' et ');
                  } catch (e) {
                    return null;
                  }
                })();

                return (
                  <div 
                    key={liquid.id} 
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/40 hover:bg-slate-900 transition-colors"
                    id={`finished-item-${liquid.id}`}
                  >
                    <div className="space-y-1 flex-grow">
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-slate-400 text-sm line-through decoration-slate-600 font-display">{liquid.name}</h4>
                        <span className="text-[10px] font-bold text-slate-500 bg-slate-950 border border-slate-850 px-2 py-0.5 rounded font-mono">
                          {liquid.quantityMl} ml
                        </span>
                      </div>

                      {isEditingLiquid ? (
                        <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-850/60 space-y-3 mt-2 max-w-xl">
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Modifier les dates du flacon</p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[10px] text-slate-500 font-bold uppercase mb-1">Rempoté le</label>
                              <input
                                type="datetime-local"
                                value={editLiquidPreparedAt}
                                onChange={(e) => setEditLiquidPreparedAt(e.target.value)}
                                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] text-slate-500 font-bold uppercase mb-1">Terminé le</label>
                              <input
                                type="datetime-local"
                                value={editLiquidFinishedAt}
                                onChange={(e) => setEditLiquidFinishedAt(e.target.value)}
                                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                              />
                            </div>
                          </div>
                          <div className="flex justify-end gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setEditingLiquidId(null)}
                              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-[10px] uppercase rounded-lg transition-all cursor-pointer"
                            >
                              Annuler
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveLiquidDates(liquid.id)}
                              className="px-3 py-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-[10px] uppercase rounded-lg transition-all cursor-pointer"
                            >
                              Sauvegarder
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex gap-4 text-xs text-slate-500 font-medium font-mono">
                            <span>Rempoté : {formatDate(liquid.preparedAt)}</span>
                            {liquid.finishedAt && (
                              <span>Terminé : {formatDate(liquid.finishedAt)}</span>
                            )}
                          </div>
                          {durationText && (
                            <div className="text-[11px] text-emerald-400 font-medium flex items-center gap-1.5 mt-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                              <span>Durée : <span className="font-bold text-emerald-300">{durationText}</span> {liquid.finishedAt ? "(de rempoté jusqu'à la date de fin)" : "(de rempoté jusqu'à aujourd'hui)"}</span>
                            </div>
                          )}
                          <div className="flex items-center gap-4 mt-1.5">
                            <button
                              type="button"
                              onClick={() => startEditingLiquidDates(liquid)}
                              className="text-[10px] text-cyan-400 hover:text-cyan-300 font-bold uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer"
                            >
                              <Calendar className="w-3.5 h-3.5 text-cyan-500" /> Modifier les dates
                            </button>
                          </div>
                        </>
                      )}

                      {liquid.notes && !isEditingLiquid && (
                        <p className="text-xs text-slate-500 italic font-normal mt-1">{liquid.notes}</p>
                      )}
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 border-t sm:border-t-0 border-slate-850 pt-2 sm:pt-0 shrink-0">
                      <button
                        onClick={() => onToggleFinished(liquid.id)}
                        className="text-xs text-slate-400 hover:text-emerald-400 font-bold border border-slate-800 hover:border-emerald-500/20 px-2.5 py-1.5 rounded-lg transition-all cursor-pointer bg-slate-950 hover:bg-emerald-500/5"
                      >
                        Remettre en cours
                      </button>
                      <button
                        onClick={() => onDeleteLiquid(liquid.id)}
                        className="p-2 text-slate-600 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all cursor-pointer"
                      >
                        <Trash2 className="w-4.5 h-4.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Historique des Cuves Ragnarök 635 ml */}
        {ragnarokHistory.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-400 tracking-tight flex items-center gap-2 font-display">
              <Database className="w-5 h-5 text-cyan-400" />
              Historique des Cuves Ragnarök (635 ml) ({ragnarokHistory.length})
            </h3>

            <div className="bg-slate-900 border border-slate-850 rounded-2xl divide-y divide-slate-850 overflow-hidden" id="ragnarok-history-list">
              {ragnarokHistory.map((item, index) => {
                // Le mélange suivant dans le temps est l'élément qui précède dans le tableau (car trié du plus récent au plus ancien)
                // Si index === 0, le suivant est la cuve active (ragnarokBatch)
                const nextBatch = index === 0 ? ragnarokBatch : ragnarokHistory[index - 1];
                
                const actualEndedAt = item.endedAt || nextBatch?.firstRefilledAt;
                
                const dateFinStr = actualEndedAt 
                  ? formatDate(actualEndedAt) 
                  : '-';

                const durationText = (() => {
                  try {
                    if (!item.firstRefilledAt) return null;
                    const dateCurrent = new Date(item.firstRefilledAt);
                    const dateEnd = actualEndedAt ? new Date(actualEndedAt) : new Date();
                    if (isNaN(dateCurrent.getTime()) || isNaN(dateEnd.getTime())) return null;
                    const diffMs = dateEnd.getTime() - dateCurrent.getTime();
                    if (diffMs <= 0) return null;
                    const totalDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
                    const weeks = Math.floor(totalDays / 7);
                    const days = totalDays % 7;
                    const parts = [];
                    if (weeks > 0) parts.push(`${weeks} semaine${weeks > 1 ? 's' : ''}`);
                    if (days > 0 || weeks === 0) parts.push(`${days} jour${days > 1 ? 's' : ''}`);
                    return parts.join(' et ');
                  } catch (e) {
                    console.error("Error calculating duration:", e);
                    return null;
                  }
                })();

                const isEditing = editingHistoryId === item.id;

                return (
                  <div 
                    key={item.id} 
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/40 hover:bg-slate-900 transition-colors"
                  >
                    <div className="space-y-1 flex-grow">
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-cyan-400 text-sm font-display">Mélange Ragnarök 635 ml</h4>
                        <span className="text-[10px] font-bold text-slate-500 bg-slate-950 border border-slate-850 px-2 py-0.5 rounded font-mono">
                          Cuve Archivée
                        </span>
                      </div>
                      
                      {isEditing ? (
                        <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-850/60 space-y-3 mt-2 max-w-xl">
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Modifier les dates de la cuve</p>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div>
                              <label className="block text-[10px] text-slate-500 font-bold uppercase mb-1">Préparation</label>
                              <input
                                type="datetime-local"
                                value={editPreparedAt}
                                onChange={(e) => setEditPreparedAt(e.target.value)}
                                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] text-slate-500 font-bold uppercase mb-1">1er rempotage</label>
                              <input
                                type="datetime-local"
                                value={editFirstRefilledAt}
                                onChange={(e) => setEditFirstRefilledAt(e.target.value)}
                                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] text-slate-500 font-bold uppercase mb-1">Date de fin</label>
                              <input
                                type="datetime-local"
                                value={editEndedAt}
                                onChange={(e) => setEditEndedAt(e.target.value)}
                                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                              />
                            </div>
                          </div>
                          <div className="flex justify-end gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setEditingHistoryId(null)}
                              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-[10px] uppercase rounded-lg transition-all cursor-pointer"
                            >
                              Annuler
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveHistoryDates(item.id)}
                              className="px-3 py-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-[10px] uppercase rounded-lg transition-all cursor-pointer"
                            >
                              Sauvegarder
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-1 text-xs text-slate-500 font-medium font-mono">
                            <span>Préparé : <span className="text-slate-400">{formatDate(item.preparedAt)}</span></span>
                            <span>1er rempotage : <span className="text-slate-400">{item.firstRefilledAt ? formatDate(item.firstRefilledAt) : 'Aucun'}</span></span>
                            <span>Date de fin : <span className="text-slate-400">{dateFinStr}</span></span>
                          </div>
                          <div className="flex items-center gap-4 mt-1">
                            <button
                              type="button"
                              onClick={() => startEditingHistoryDates(item, nextBatch?.firstRefilledAt)}
                              className="text-[10px] text-cyan-400 hover:text-cyan-300 font-bold uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer"
                            >
                              <Calendar className="w-3.5 h-3.5 text-cyan-500" /> Modifier les dates
                            </button>
                          </div>
                        </>
                      )}

                      {durationText && (
                        <div className="text-[11px] text-emerald-400 font-medium flex items-center gap-1.5 mt-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                          <span>Durée : <span className="font-bold text-emerald-300">{durationText}</span> {actualEndedAt ? "(du 1er rempotage de cette cuve jusqu'au 1er rempotage de la cuve suivante)" : "(du 1er rempotage de cette cuve jusqu'à aujourd'hui)"}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-end">
                      <button
                        onClick={() => {
                          if (confirm('Supprimer cette cuve de l\'historique ?')) {
                            setRagnarokHistory(prev => prev.filter(h => h.id !== item.id));
                          }
                        }}
                        className="p-2 text-slate-600 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all cursor-pointer border border-transparent hover:border-red-500/20"
                        title="Supprimer la cuve de l'historique"
                      >
                        <Trash2 className="w-4.5 h-4.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
