import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  RotateCcw, 
  Trash2, 
  Clock, 
  Flame, 
  Zap, 
  AlertTriangle, 
  Star, 
  Calendar,
  Check,
  CheckCircle,
  HelpCircle,
  TrendingUp,
  FileText,
  ShoppingBag
} from 'lucide-react';
import { CoilLog } from '../types';
import { formatDate, formatDuration, getParisDateTimeLocalString, parisDateTimeLocalToISO } from '../utils/vapeHelpers';

interface CoilTrackerProps {
  coils: CoilLog[];
  onAddCoil: (coil: Omit<CoilLog, 'id'>) => void;
  onReplaceCoil: (id: string, replacedAt: string, reason: string, rating: number, notes?: string) => void;
  onDeleteCoil: (id: string) => void;
  onAddPurchase?: (title: string, description: string) => void;
  onUpdateCoilDates: (id: string, installedAt: string, replacedAt?: string) => void;
}

export default function CoilTracker({ coils, onAddCoil, onReplaceCoil, onDeleteCoil, onAddPurchase, onUpdateCoilDates }: CoilTrackerProps) {
  const currentCoil = coils.find(c => !c.replacedAt);
  const historicalCoils = coils.filter(c => !!c.replacedAt).sort(
    (a, b) => new Date(b.installedAt).getTime() - new Date(a.installedAt).getTime()
  );

  // Stock tracker for coils (bought in packs of 5)
  const [coilStock, setCoilStock] = useState<number>(() => {
    const saved = localStorage.getItem('vape_coils_stock');
    if (saved !== null) {
      const parsed = parseInt(saved, 10);
      if (!isNaN(parsed)) return parsed;
    }
    return 5; // Default stock to 5 (one pack of 5)
  });

  useEffect(() => {
    localStorage.setItem('vape_coils_stock', coilStock.toString());
  }, [coilStock]);

  const handleBuyPackOfCoils = () => {
    setCoilStock(prev => prev + 5);
    if (onAddPurchase) {
      onAddPurchase(
        "Achat Lot de 5 Résistances GTI COILS VAPORESSO (0.2 Ω)",
        "Achat enregistré pour reconstituer le stock (+5 résistances GTI COILS VAPORESSO 0.2 ohms de 60 à 75 W)."
      );
    }
  };

  // Form states for installing a new coil
  const [showAddForm, setShowAddForm] = useState(false);
  const [modelName, setModelName] = useState('GTI COILS VAPORESSO 0.2 ohms');
  const [resistanceOhm, setResistanceOhm] = useState<string>('0.2');
  const [wattage, setWattage] = useState<string>('68');
  const [installedAt, setInstalledAt] = useState(getParisDateTimeLocalString());
  const [newCoilNotes, setNewCoilNotes] = useState('');

  // Form states for replacing the current coil
  const [showReplaceForm, setShowReplaceForm] = useState(false);
  const [replacedAt, setReplacedAt] = useState(getParisDateTimeLocalString());
  const [reasonForChange, setReasonForChange] = useState('Goût de brûlé');
  const [rating, setRating] = useState(5);
  const [replaceNotes, setReplaceNotes] = useState('');
  const [coilIdToDelete, setCoilIdToDelete] = useState<string | null>(null);

  // Date editing states for historical coils
  const [editingCoilId, setEditingCoilId] = useState<string | null>(null);
  const [editInstalledAt, setEditInstalledAt] = useState('');
  const [editReplacedAt, setEditReplacedAt] = useState('');

  const startEditingDates = (coil: CoilLog) => {
    setEditingCoilId(coil.id);
    setEditInstalledAt(getParisDateTimeLocalString(new Date(coil.installedAt)));
    setEditReplacedAt(coil.replacedAt ? getParisDateTimeLocalString(new Date(coil.replacedAt)) : '');
  };

  const handleSaveDates = (id: string) => {
    onUpdateCoilDates(
      id,
      parisDateTimeLocalToISO(editInstalledAt),
      editReplacedAt ? parisDateTimeLocalToISO(editReplacedAt) : undefined
    );
    setEditingCoilId(null);
  };

  // Update times when forms open
  useEffect(() => {
    if (showAddForm) {
      setInstalledAt(getParisDateTimeLocalString());
    }
  }, [showAddForm]);

  useEffect(() => {
    if (showReplaceForm) {
      setReplacedAt(getParisDateTimeLocalString());
    }
  }, [showReplaceForm]);

  // Auto-refresh timer for current coil age
  const [currentAgeStr, setCurrentAgeStr] = useState('');

  useEffect(() => {
    if (currentCoil) {
      setCurrentAgeStr(formatDuration(currentCoil.installedAt));
      const interval = setInterval(() => {
        setCurrentAgeStr(formatDuration(currentCoil.installedAt));
      }, 60000); // refresh every minute
      return () => clearInterval(interval);
    }
  }, [currentCoil]);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modelName.trim()) return;

    onAddCoil({
      modelName: modelName.trim(),
      resistanceOhm: resistanceOhm ? parseFloat(resistanceOhm) : undefined,
      wattage: wattage ? parseInt(wattage) : undefined,
      installedAt: parisDateTimeLocalToISO(installedAt),
      notes: newCoilNotes.trim() || undefined
    });

    // Substract 1 from coil stock when a new coil is installed
    setCoilStock(prev => Math.max(0, prev - 1));

    // Reset fields to the user's primary coil model
    setModelName('GTI COILS VAPORESSO 0.2 ohms');
    setResistanceOhm('0.2');
    setWattage('68');
    setInstalledAt(getParisDateTimeLocalString());
    setNewCoilNotes('');
    setShowAddForm(false);
  };

  const handleReplaceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentCoil) return;

    const replacedISO = parisDateTimeLocalToISO(replacedAt);

    // 1. Archiver la résistance active actuelle
    onReplaceCoil(
      currentCoil.id,
      replacedISO,
      reasonForChange,
      rating,
      replaceNotes.trim() || undefined
    );

    // 2. Réinstaller automatiquement une résistance identique
    onAddCoil({
      modelName: currentCoil.modelName,
      resistanceOhm: currentCoil.resistanceOhm,
      wattage: currentCoil.wattage,
      installedAt: replacedISO, // Date d'installation égale à la date de remplacement
      notes: "Installation automatique suite à remplacement identique"
    });

    // 3. Décompter le stock de 1
    setCoilStock(prev => Math.max(0, prev - 1));

    // Reset fields
    setShowReplaceForm(false);
    setReasonForChange('Goût de brûlé');
    setRating(5);
    setReplaceNotes('');
  };

  return (
    <div className="space-y-8" id="coil-tracker-container">
      {/* Grille pour la Résistance active et le Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="coils-top-grid">
        
        {/* Left: Active Coil Section (2 columns on large screens) */}
        <div className="lg:col-span-2 bg-slate-900 rounded-3xl border border-slate-800/80 p-6 md:p-8 relative overflow-hidden flex flex-col justify-between" id="active-coil-card">
          {/* Subtle background glow */}
          <div className="absolute -top-24 -right-24 w-48 h-48 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none"></div>
          
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 text-xs font-bold uppercase tracking-wider rounded-full mb-4">
                <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-pulse shadow-[0_0_8px_#22d3ee]"></span>
                Résistance active
              </div>
              {currentCoil ? (
                <div>
                  <h2 className="text-3xl md:text-4xl font-black text-white tracking-tight flex items-baseline gap-2 font-display">
                    {currentCoil.modelName}
                    {currentCoil.resistanceOhm && (
                      <span className="text-xl font-bold text-cyan-400 bg-slate-950 border border-slate-800 px-3 py-1 rounded-xl font-mono">
                        {currentCoil.resistanceOhm} Ω
                      </span>
                    )}
                  </h2>
                  <p className="text-slate-400 mt-2 font-medium flex items-center gap-2 text-xs uppercase tracking-wider">
                    <Calendar className="w-4 h-4 text-slate-500" />
                    Installée le {formatDate(currentCoil.installedAt)}
                  </p>
                  {currentCoil.notes && (
                    <p className="text-slate-300 mt-4 text-sm bg-slate-950/80 p-4 rounded-2xl border border-slate-850 italic">
                      &ldquo;{currentCoil.notes}&rdquo;
                    </p>
                  )}
                </div>
              ) : (
                <div>
                  <h2 className="text-2xl font-black text-white font-display">Aucune résistance active</h2>
                  <p className="text-slate-400 mt-2 text-sm">Vous n&apos;avez pas de résistance déclarée en cours d&apos;utilisation.</p>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-4 min-w-[240px]">
              {currentCoil ? (
                <>
                  {/* Visual Duration Gauge */}
                  <div className="bg-slate-950 rounded-2xl p-4 border border-slate-850">
                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest block">Temps d&apos;utilisation</span>
                    <span className="text-2xl font-black text-white block mt-1 font-mono tracking-tight">{currentAgeStr || 'Calcul...'}</span>
                    <div className="flex gap-4 mt-3 text-xs text-slate-400 font-semibold border-t border-slate-900 pt-2.5">
                      {currentCoil.wattage && (
                        <span className="flex items-center gap-1">
                          <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500/10" /> {currentCoil.wattage} W
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <Zap className="w-3.5 h-3.5 text-cyan-400" /> MTL/RDL
                      </span>
                    </div>
                  </div>

                  {!showReplaceForm && (
                    <button
                      onClick={() => {
                        setReplacedAt(new Date().toISOString().substring(0, 16));
                        setShowReplaceForm(true);
                      }}
                      className="w-full py-3.5 px-5 bg-gradient-to-r from-red-500/20 to-rose-600/20 hover:from-red-500/30 hover:to-rose-600/30 text-rose-300 font-bold rounded-2xl border border-rose-500/30 transition-all shadow-lg shadow-rose-950/10 flex items-center justify-center gap-2 text-xs uppercase tracking-wider font-display cursor-pointer"
                      id="btn-replace-coil"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Changer la résistance
                    </button>
                  )}
                </>
              ) : (
                <button
                  onClick={() => setShowAddForm(true)}
                  className="py-3.5 px-6 bg-cyan-500 text-slate-950 font-black rounded-2xl hover:bg-cyan-400 transition-all shadow-lg shadow-cyan-500/20 flex items-center justify-center gap-2 text-xs uppercase tracking-wider font-display cursor-pointer"
                  id="btn-install-first-coil"
                >
                  <Plus className="w-4 h-4" />
                  Installer une résistance
                </button>
              )}
            </div>
          </div>

          {/* 1b. Replace Active Coil Form */}
          <AnimatePresence>
            {showReplaceForm && currentCoil && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden border-t border-slate-850 mt-6 pt-6"
              >
                <form onSubmit={handleReplaceSubmit} className="space-y-4 bg-slate-950/40 p-5 rounded-2xl border border-slate-850">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-white text-base font-display">Retirer la résistance</h3>
                    <button 
                      type="button" 
                      onClick={() => setShowReplaceForm(false)}
                      className="text-xs text-slate-500 hover:text-slate-300 underline font-semibold"
                    >
                      Annuler
                    </button>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                        Date de changement
                      </label>
                      <input
                        type="datetime-local"
                        value={replacedAt}
                        onChange={(e) => setReplacedAt(e.target.value)}
                        required
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/15 focus:border-cyan-500 transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                        Raison du remplacement
                      </label>
                      <select
                        value={reasonForChange}
                        onChange={(e) => setReasonForChange(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/15 focus:border-cyan-500 transition-all"
                      >
                        <option value="Goût de brûlé">Goût de brûlé (dry hit)</option>
                        <option value="Baisse de vapeur">Baisse notable de vapeur</option>
                        <option value="Perte de saveur">Altération/perte de saveurs</option>
                        <option value="Changement de saveur">Nouveau e-liquide</option>
                        <option value="Fuite de eliquide">Fuites ou glouglous</option>
                        <option value="Autre">Autre / Entretien régulier</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      Évaluation de la résistance (Note)
                    </label>
                    <div className="flex items-center gap-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          className="p-1 focus:outline-none transition-transform active:scale-95"
                        >
                          <Star 
                            className={`w-6 h-6 ${
                              star <= rating ? 'fill-amber-400 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.3)]' : 'text-slate-700'
                            }`} 
                          />
                        </button>
                      ))}
                      <span className="text-xs font-bold text-slate-400 ml-2">
                        {rating === 5 ? 'Parfaite longévité et saveur' : 
                         rating === 4 ? 'Très bonne' : 
                         rating === 3 ? 'Correcte' : 
                         rating === 2 ? 'Moyenne (usée trop vite)' : 'Mauvaise / Brûlée prématurément'}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      Notes complémentaires (facultatif)
                    </label>
                    <textarea
                      rows={2}
                      value={replaceNotes}
                      onChange={(e) => setReplaceNotes(e.target.value)}
                      placeholder="Ex: Elle a eu du mal à s'imbiber au début, ou la vape était excellente..."
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/15 focus:border-cyan-500 transition-all placeholder:text-slate-600 text-white"
                    />
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="submit"
                      className="px-6 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs uppercase tracking-widest rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-md shadow-rose-950/20 font-display"
                    >
                      <Check className="w-4 h-4" />
                      Valider le remplacement
                    </button>
                  </div>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right: Coil Stock Section (1 column) */}
        <div className="bg-slate-900 rounded-3xl border border-slate-800/80 p-6 relative overflow-hidden flex flex-col justify-between" id="coil-stock-card">
          {/* Subtle background glow */}
          <div className="absolute -top-24 -right-24 w-48 h-48 bg-emerald-500/[0.03] rounded-full blur-3xl pointer-events-none"></div>
          
          <div className="relative z-10 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-bold uppercase tracking-wider rounded-full">
              <ShoppingBag className="w-3.5 h-3.5" />
              Stock de résistances
            </div>
            
            <div>
              <h3 className="text-xl font-black text-white font-display">Mon Stock de GTI Coils</h3>
              <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider mt-1">GTI COILS VAPORESSO 0.2 Ω</p>
            </div>

            <div className="py-4 flex items-center justify-center bg-slate-950/40 border border-slate-850 rounded-2xl">
              <div className="text-center">
                <span className="text-5xl font-black text-white font-mono tracking-tight">{coilStock}</span>
                <span className="text-xs text-slate-400 block mt-1.5 font-semibold">unités en réserve</span>
              </div>
            </div>

            {/* Warning if stock is low */}
            {coilStock <= 1 ? (
              <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl flex items-center gap-2.5 text-amber-400 text-xs font-medium">
                <AlertTriangle className="w-4 h-4 shrink-0 animate-pulse" />
                <span>Stock critique ! Pensez à acheter un lot de 5.</span>
              </div>
            ) : (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center gap-2.5 text-emerald-400 text-xs font-medium">
                <CheckCircle className="w-4 h-4 shrink-0" />
                <span>Stock opérationnel</span>
              </div>
            )}

            <div className="text-[11px] text-slate-400 leading-normal bg-slate-950/20 p-3 rounded-xl border border-slate-850/50">
              <span className="font-semibold text-slate-300">Fonctionnement :</span> Le stock diminue de 1 à chaque installation d&apos;une nouvelle résistance.
            </div>
          </div>

          <div className="relative z-10 mt-6 pt-4 border-t border-slate-850">
            <button
              onClick={handleBuyPackOfCoils}
              className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl cursor-pointer transition-all flex items-center justify-center gap-2 font-display shadow-lg shadow-emerald-500/10"
              id="btn-buy-coil-pack"
            >
              <ShoppingBag className="w-4 h-4" />
              Acheter un lot de 5 GTI
            </button>
            <p className="text-[10px] text-slate-500 text-center mt-2.5 font-medium">
              Enregistre l&apos;achat (+5 résistances) dans l&apos;onglet des Achats.
            </p>
          </div>
        </div>

      </div>

      {/* 2. Install New Coil Form Modal / Collapsible */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold text-white tracking-tight font-display">Historique des résistances</h3>
          {!showAddForm && (
            <button
              onClick={() => setShowAddForm(true)}
              className="px-4 py-2 bg-slate-900 border border-slate-800 text-slate-300 font-bold text-xs rounded-xl hover:bg-slate-800 transition-all flex items-center gap-1.5 cursor-pointer font-display"
              id="btn-show-add-form"
            >
              <Plus className="w-4 h-4 text-cyan-400" />
              Installer une nouvelle
            </button>
          )}
        </div>

        <AnimatePresence>
          {showAddForm && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="bg-slate-900 rounded-3xl border border-slate-800/80 p-6"
            >
              <form onSubmit={handleAddSubmit} className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-850 pb-3 mb-2">
                  <h4 className="font-bold text-white font-display">Installer une nouvelle résistance</h4>
                  <button 
                    type="button" 
                    onClick={() => setShowAddForm(false)}
                    className="text-xs text-slate-500 hover:text-slate-300 underline font-semibold"
                  >
                    Fermer
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      Modèle de résistance <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Zenith Z-Coil, PnP VM1..."
                      value={modelName}
                      onChange={(e) => setModelName(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/15 focus:border-cyan-500 transition-all"
                    />
                    <div className="flex gap-1.5 mt-2 flex-wrap">
                      {['Zenith Z-Coil', 'PnP VM6', 'Nautilus BVC', 'GTI Vaporesso'].map(preset => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => {
                            if (preset === 'GTI Vaporesso') {
                              setModelName('GTI COILS VAPORESSO 0.2 ohms');
                              setResistanceOhm('0.2');
                              setWattage('68');
                            } else {
                              setModelName(preset);
                            }
                          }}
                          className="text-[10px] bg-slate-850 hover:bg-slate-800 text-slate-300 font-semibold px-2 py-0.5 rounded border border-slate-800"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      Valeur de résistance (Ohms Ω)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.05"
                      max="5"
                      placeholder="Ex: 0.8"
                      value={resistanceOhm}
                      onChange={(e) => setResistanceOhm(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/15 focus:border-cyan-500 transition-all font-mono"
                    />
                    <div className="flex gap-1.5 mt-2 flex-wrap">
                      {['0.2', '0.3', '0.8', '1.2', '1.6'].map(preset => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setResistanceOhm(preset)}
                          className="text-[10px] bg-slate-850 hover:bg-slate-800 text-slate-300 font-semibold px-2 py-0.5 rounded font-mono border border-slate-800"
                        >
                          {preset}Ω
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      Puissance moyenne (Watts W)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="200"
                      placeholder="Ex: 16"
                      value={wattage}
                      onChange={(e) => setWattage(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/15 focus:border-cyan-500 transition-all font-mono"
                    />
                    <div className="flex gap-1.5 mt-2 flex-wrap">
                      {['12', '16', '25', '45', '68'].map(preset => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setWattage(preset)}
                          className="text-[10px] bg-slate-850 hover:bg-slate-800 text-slate-300 font-semibold px-2 py-0.5 rounded font-mono border border-slate-800"
                        >
                          {preset}W
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      Date & Heure d&apos;installation
                    </label>
                    <input
                      type="datetime-local"
                      required
                      value={installedAt}
                      onChange={(e) => setInstalledAt(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/15 focus:border-cyan-500 transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      Notes ou saveur de départ (facultatif)
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: Amorcée avec Menthe Glaciale DIY..."
                      value={newCoilNotes}
                      onChange={(e) => setNewCoilNotes(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/15 focus:border-cyan-500 transition-all placeholder:text-slate-600 text-white"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs uppercase tracking-widest rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-lg shadow-cyan-500/15 font-display"
                  >
                    <CheckCircle className="w-4 h-4" />
                    Enregistrer l&apos;installation
                  </button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 3. Timeline of Historical Coils */}
        <div className="space-y-4">
          {historicalCoils.length === 0 ? (
            <div className="bg-slate-900 rounded-2xl border border-slate-850 p-8 text-center text-slate-500" id="empty-history-coils">
              <Clock className="w-10 h-10 mx-auto text-slate-700 mb-3" />
              <p className="font-semibold text-slate-400">Aucune ancienne résistance dans l&apos;historique.</p>
              <p className="text-xs mt-1 text-slate-500">Les détails de vos résistances remplacées apparaîtront ici.</p>
            </div>
          ) : (
            <div className="space-y-4" id="historical-coils-list">
              {historicalCoils.map((coil) => (
                <div 
                  key={coil.id} 
                  className="bg-slate-900 border border-slate-850 p-5 rounded-2xl hover:border-slate-800 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
                  id={`historical-coil-${coil.id}`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-white text-base font-display">{coil.modelName}</h4>
                      {coil.resistanceOhm && (
                        <span className="text-xs font-mono font-bold bg-slate-950 text-cyan-400 border border-slate-850 px-2.5 py-0.5 rounded-lg">
                          {coil.resistanceOhm} Ω
                        </span>
                      )}
                      {coil.wattage && (
                        <span className="text-xs font-mono font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded-lg flex items-center gap-0.5">
                          <Flame className="w-3 h-3 fill-amber-400/10" /> {coil.wattage}W
                        </span>
                      )}
                    </div>

                    {editingCoilId === coil.id ? (
                      <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 space-y-3 mt-2 max-w-md">
                        <p className="text-xs font-bold text-white uppercase tracking-wider">Modifier les dates</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[10px] text-slate-500 font-bold uppercase mb-1">Date d'installation</label>
                            <input
                              type="datetime-local"
                              value={editInstalledAt}
                              onChange={(e) => setEditInstalledAt(e.target.value)}
                              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-slate-500 font-bold uppercase mb-1">Date de remplacement</label>
                            <input
                              type="datetime-local"
                              value={editReplacedAt}
                              onChange={(e) => setEditReplacedAt(e.target.value)}
                              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                            />
                          </div>
                        </div>
                        <div className="flex justify-end gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => setEditingCoilId(null)}
                            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-[10px] uppercase rounded-lg transition-all cursor-pointer"
                          >
                            Annuler
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveDates(coil.id)}
                            className="px-3 py-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-[10px] uppercase rounded-lg transition-all cursor-pointer"
                          >
                            Sauvegarder
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 text-xs text-slate-400 font-medium">
                          <p className="flex items-center gap-1.5">
                            <span className="text-slate-500">Installé :</span> {formatDate(coil.installedAt)}
                          </p>
                          <p className="flex items-center gap-1.5">
                            <span className="text-slate-500">Remplacé :</span> {coil.replacedAt ? formatDate(coil.replacedAt) : ''}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => startEditingDates(coil)}
                          className="text-[10px] text-cyan-400 hover:text-cyan-300 font-bold uppercase tracking-wider flex items-center gap-1 mt-1 transition-all cursor-pointer"
                        >
                          <Calendar className="w-3.5 h-3.5 text-cyan-500" /> Modifier les dates
                        </button>
                      </>
                    )}

                    {coil.notes && (
                      <p className="text-xs text-slate-300 bg-slate-950/60 p-3 rounded-xl border border-slate-850/60 italic flex items-start gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                        <span>{coil.notes}</span>
                      </p>
                    )}
                  </div>

                  <div className="flex md:flex-col items-start md:items-end justify-between md:justify-center border-t md:border-t-0 border-slate-850/80 pt-3 md:pt-0 gap-3">
                    <div className="text-left md:text-right">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-500">Durée :</span>
                        <span className="text-xs font-bold text-slate-300 font-mono bg-slate-950 px-2 py-0.5 rounded border border-slate-855">
                          {formatDuration(coil.installedAt, coil.replacedAt)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 mt-1.5 md:justify-end">
                        <span className="text-xs font-bold text-slate-500">État :</span>
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold uppercase tracking-wider bg-rose-500/10 text-rose-400 border border-rose-500/20 px-2.5 py-0.5 rounded-full">
                          <AlertTriangle className="w-3 h-3 text-rose-400" /> {coil.reasonForChange || 'Usée'}
                        </span>
                      </div>
                      
                      {coil.rating && (
                        <div className="flex items-center gap-0.5 mt-2.5 md:justify-end">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star 
                              key={star} 
                              className={`w-3.5 h-3.5 ${
                                star <= (coil.rating || 0) ? 'fill-amber-400 text-amber-400 drop-shadow-[0_0_4px_rgba(251,191,36,0.2)]' : 'text-slate-800'
                              }`} 
                            />
                          ))}
                        </div>
                      )}
                    </div>

                    <button
                      onClick={() => setCoilIdToDelete(coil.id)}
                      className="p-2 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all cursor-pointer border border-transparent hover:border-red-500/20"
                      title="Supprimer de l'historique"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Validation Modal for deletion */}
      <AnimatePresence>
        {coilIdToDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCoilIdToDelete(null)}
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm"
            />
            
            {/* Modal Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ type: 'spring', duration: 0.3 }}
              className="relative w-full max-w-sm sm:max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-2xl shadow-slate-950/75 z-10 overflow-hidden"
            >
              <div className="absolute -top-12 -right-12 w-24 h-24 rounded-full blur-2xl pointer-events-none bg-red-500/10" />

              <div className="flex items-start gap-3 sm:gap-4">
                <div className="p-3 rounded-2xl shrink-0 bg-red-500/10 text-red-400 border border-red-500/20">
                  <AlertTriangle className="w-5 h-5 sm:w-6 sm:h-6" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-black text-white font-display">
                    Supprimer de l&apos;historique
                  </h3>
                  <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                    Êtes-vous certain de vouloir supprimer cette résistance de votre historique ? Cette action est définitive.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 mt-5 sm:mt-6 border-t border-slate-800/60 pt-4">
                <button
                  type="button"
                  onClick={() => setCoilIdToDelete(null)}
                  className="px-4 py-2 text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-all cursor-pointer font-display border border-transparent hover:border-slate-700/50"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (coilIdToDelete) {
                      onDeleteCoil(coilIdToDelete);
                      setCoilIdToDelete(null);
                    }
                  }}
                  className="px-4 sm:px-5 py-2.5 text-[10px] sm:text-xs font-black uppercase tracking-wider rounded-xl cursor-pointer transition-all font-display shadow-lg bg-red-500 text-slate-950 hover:bg-red-400 shadow-red-500/10"
                >
                  Supprimer
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
