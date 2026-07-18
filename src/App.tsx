import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Zap, 
  Beaker, 
  TrendingUp, 
  Download, 
  Upload, 
  RotateCcw, 
  Settings,
  HelpCircle,
  AlertTriangle,
  Heart,
  Calendar,
  Layers,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  Database,
  Check,
  X,
  ShoppingBag
} from 'lucide-react';
import { CoilLog, LiquidBatch, ActiveTab, PurchaseLog } from './types';
import { getMockCoils, getMockLiquids } from './utils/vapeHelpers';
import CoilTracker from './components/CoilTracker';
import LiquidTracker from './components/LiquidTracker';
import StatsDashboard from './components/StatsDashboard';
import PurchaseTracker from './components/PurchaseTracker';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('liquids');
  const [showHeader, setShowHeader] = useState<boolean>(() => {
    const saved = localStorage.getItem('vape_show_header');
    const initialized = localStorage.getItem('vape_header_initialized');
    if (initialized === null) {
      localStorage.setItem('vape_header_initialized', 'true');
      localStorage.setItem('vape_show_header', 'false');
      return false;
    }
    return saved === 'true';
  });
  const [coils, setCoils] = useState<CoilLog[]>([]);
  const [liquids, setLiquids] = useState<LiquidBatch[]>([]);
  const [purchases, setPurchases] = useState<PurchaseLog[]>([]);
  const [showSettings, setShowSettings] = useState(false);
  const [confirmModalType, setConfirmModalType] = useState<'clear' | 'demo' | null>(null);
  const [showSuccessToast, setShowSuccessToast] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Default products list for Purchases
  const DEFAULT_PURCHASE_PRODUCTS = [
    "Base 1l",
    "Concentré Ragnarök Ultimate 30 ml",
    "Booster Nicotine",
    "Flacon 100 ml",
    "DIP TIP 810 AG+01 HELLVAPE",
    "Résistances GTI Coils VAPORESSO",
    "Pack Duo 21700 VAPE POWER"
  ];

  const [purchaseProducts, setPurchaseProducts] = useState<string[]>(() => {
    const saved = localStorage.getItem('vape_purchase_products');
    let loaded = DEFAULT_PURCHASE_PRODUCTS;
    if (saved) {
      try {
        loaded = JSON.parse(saved);
      } catch (e) {
        loaded = DEFAULT_PURCHASE_PRODUCTS;
      }
    }
    return [...loaded].sort((a, b) => a.localeCompare(b, 'fr'));
  });

  const [newProductName, setNewProductName] = useState('');
  const [selectedSettingProduct, setSelectedSettingProduct] = useState('');

  const handleAddPurchaseProduct = (name: string) => {
    const cleaned = name.trim();
    if (cleaned && !purchaseProducts.includes(cleaned)) {
      const updated = [...purchaseProducts, cleaned].sort((a, b) => a.localeCompare(b, 'fr'));
      setPurchaseProducts(updated);
      localStorage.setItem('vape_purchase_products', JSON.stringify(updated));
      return true;
    }
    return false;
  };

  const handleAddSettingProduct = () => {
    const name = newProductName.trim();
    if (name) {
      handleAddPurchaseProduct(name);
      setNewProductName('');
      setSelectedSettingProduct(name);
    }
  };

  const handleDeleteSettingProduct = () => {
    if (selectedSettingProduct) {
      const updated = purchaseProducts.filter(p => p !== selectedSettingProduct);
      setPurchaseProducts(updated);
      localStorage.setItem('vape_purchase_products', JSON.stringify(updated));
      setSelectedSettingProduct('');
    }
  };

  // Sync showHeader to localStorage
  useEffect(() => {
    localStorage.setItem('vape_show_header', String(showHeader));
  }, [showHeader]);

  // Auto-hide success toast after 4 seconds
  useEffect(() => {
    if (showSuccessToast) {
      const timer = setTimeout(() => {
        setShowSuccessToast(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [showSuccessToast]);

  // Show success toast on mount if we just reset all data
  useEffect(() => {
    const showReset = localStorage.getItem('vape_show_reset_toast');
    if (showReset === 'true') {
      setShowSuccessToast('Toutes vos données (stocks, historiques, cuve, ingrédients et achats) ont été remises à zéro !');
      localStorage.removeItem('vape_show_reset_toast');
    }
  }, []);

  // Load initial data from localStorage or fallback to premium mocks
  useEffect(() => {
    const storedCoils = localStorage.getItem('vape_coils');
    const storedLiquids = localStorage.getItem('vape_liquids');
    const storedPurchases = localStorage.getItem('vape_purchases');

    if (storedCoils) {
      setCoils(JSON.parse(storedCoils));
    } else {
      const initialCoils = getMockCoils();
      setCoils(initialCoils);
      localStorage.setItem('vape_coils', JSON.stringify(initialCoils));
    }

    if (storedLiquids) {
      setLiquids(JSON.parse(storedLiquids));
    } else {
      const initialLiquids = getMockLiquids();
      setLiquids(initialLiquids);
      localStorage.setItem('vape_liquids', JSON.stringify(initialLiquids));
    }

    if (storedPurchases) {
      setPurchases(JSON.parse(storedPurchases));
    } else {
      const initialPurchases: PurchaseLog[] = [
        {
          id: 'p-initial',
          date: new Date('2026-06-24T08:00:00.000Z').toISOString(),
          title: "Achat Initial DIY Ragnarök Ultimate",
          description: "1 Litre de Base neutre, 20 Boosters de nicotine de 10ml, et 3 Concentrés de 30ml Ragnarök Ultimate."
        }
      ];
      setPurchases(initialPurchases);
      localStorage.setItem('vape_purchases', JSON.stringify(initialPurchases));
    }
  }, []);

  // Save state helper
  const saveCoils = (updatedCoils: CoilLog[]) => {
    setCoils(updatedCoils);
    localStorage.setItem('vape_coils', JSON.stringify(updatedCoils));
  };

  const saveLiquids = (updatedLiquids: LiquidBatch[]) => {
    setLiquids(updatedLiquids);
    localStorage.setItem('vape_liquids', JSON.stringify(updatedLiquids));
  };

  const savePurchases = (updatedPurchases: PurchaseLog[]) => {
    setPurchases(updatedPurchases);
    localStorage.setItem('vape_purchases', JSON.stringify(updatedPurchases));
  };

  const handleAddPurchase = (title: string, description: string, date?: string) => {
    const newPurchase: PurchaseLog = {
      id: `purch-${Date.now()}`,
      date: date || new Date().toISOString(),
      title,
      description
    };
    savePurchases([newPurchase, ...purchases]);
  };

  const handleDeletePurchase = (id: string) => {
    const filtered = purchases.filter(p => p.id !== id);
    savePurchases(filtered);
  };

  const handleUpdatePurchaseDate = (id: string, newDate: string) => {
    const updated = purchases.map(p => p.id === id ? { ...p, date: newDate } : p);
    savePurchases(updated);
  };

  // --- COIL HANDLERS ---
  const handleAddCoil = (newCoilData: Omit<CoilLog, 'id'>) => {
    // Auto-replace any current active coil
    const archivedCoils = coils.map(c => {
      if (!c.replacedAt) {
        return {
          ...c,
          replacedAt: newCoilData.installedAt,
          reasonForChange: 'Remplacée (nouvelle installée)',
          rating: 4,
          notes: c.notes ? `${c.notes} [Archivée automatiquement lors du changement]` : 'Archivée automatiquement lors de l\'installation de la nouvelle résistance.'
        };
      }
      return c;
    });

    const newCoil: CoilLog = {
      ...newCoilData,
      id: `coil-${Date.now()}`
    };

    saveCoils([newCoil, ...archivedCoils]);
  };

  const handleReplaceCoil = (id: string, replacedAt: string, reason: string, rating: number, notes?: string) => {
    const updated = coils.map(c => {
      if (c.id === id) {
        return {
          ...c,
          replacedAt,
          reasonForChange: reason,
          rating,
          notes: notes || c.notes
        };
      }
      return c;
    });
    saveCoils(updated);
  };

  const handleUpdateCoilDates = (id: string, installedAt: string, replacedAt?: string) => {
    const updated = coils.map(c => {
      if (c.id === id) {
        return {
          ...c,
          installedAt,
          replacedAt: replacedAt || undefined
        };
      }
      return c;
    });
    saveCoils(updated);
  };

  const handleDeleteCoil = (id: string) => {
    const filtered = coils.filter(c => c.id !== id);
    saveCoils(filtered);
  };

  // --- LIQUID HANDLERS ---
  const handleAddLiquid = (newLiquidData: Omit<LiquidBatch, 'id' | 'isFinished'>, autoFinishActive = false) => {
    const nowISO = new Date().toISOString();
    const cleanActiveLiquids = autoFinishActive
      ? liquids.map(l => l.isFinished ? l : { ...l, isFinished: true, finishedAt: nowISO })
      : liquids;

    const newLiquid: LiquidBatch = {
      ...newLiquidData,
      id: `liq-${Date.now()}`,
      isFinished: false
    };
    saveLiquids([newLiquid, ...cleanActiveLiquids]);
  };

  const handleToggleFinished = (id: string) => {
    const updated = liquids.map(l => {
      if (l.id === id) {
        const isNowFinished = !l.isFinished;
        return {
          ...l,
          isFinished: isNowFinished,
          finishedAt: isNowFinished ? new Date().toISOString() : undefined
        };
      }
      return l;
    });
    saveLiquids(updated);
  };

  const handleDeleteLiquid = (id: string) => {
    const filtered = liquids.filter(l => l.id !== id);
    saveLiquids(filtered);
  };

  const handleUpdateLiquidDates = (id: string, preparedAt: string, finishedAt?: string) => {
    const updated = liquids.map(l => {
      if (l.id === id) {
        return {
          ...l,
          preparedAt,
          finishedAt: finishedAt || undefined
        };
      }
      return l;
    });
    saveLiquids(updated);
  };

  // --- BACKUP & EXPORT/IMPORT HANDLERS ---
  const handleExportData = () => {
    const backupData = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      coils,
      liquids
    };

    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(backupData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `suivi_vape_backup_${new Date().toISOString().substring(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const imported = JSON.parse(event.target?.result as string);
        if (Array.isArray(imported.coils) && Array.isArray(imported.liquids)) {
          saveCoils(imported.coils);
          saveLiquids(imported.liquids);
          alert('Données importées avec succès !');
          setShowSettings(false);
        } else {
          alert('Format de fichier invalide. Veuillez importer un fichier JSON de sauvegarde Suivi Vape.');
        }
      } catch (err) {
        alert('Erreur lors de la lecture du fichier de sauvegarde.');
      }
    };
    reader.readAsText(file);
  };

  const handleResetToMocks = () => {
    setConfirmModalType('demo');
  };

  const handleClearAll = () => {
    setConfirmModalType('clear');
  };

  const executeResetToMocks = () => {
    const mockC = getMockCoils();
    const mockL = getMockLiquids();
    saveCoils(mockC);
    saveLiquids(mockL);
    setConfirmModalType(null);
    setShowSettings(false);
    setShowSuccessToast('Application réinitialisée aux données de démonstration !');
  };

  const executeClearAll = () => {
    localStorage.setItem('vape_coils', JSON.stringify([]));
    localStorage.setItem('vape_liquids', JSON.stringify([]));
    localStorage.setItem('vape_purchases', JSON.stringify([]));
    localStorage.setItem('vape_coils_stock', '0');
    localStorage.setItem('vape_ragnarok_history', JSON.stringify([]));
    
    const zeroedBatch = {
      currentVolume: 0,
      baseStock: 0,
      boostersStock: 0,
      concentrateStock: 0,
      fullConcentrateBottles: 0,
      partialConcentrateVolume: 0,
      totalPrepared: 0,
      recoveryVolume: 0
    };
    localStorage.setItem('vape_ragnarok_batch', JSON.stringify(zeroedBatch));
    
    localStorage.setItem('vape_show_reset_toast', 'true');
    window.location.reload();
  };

  const [parisTimeStr, setParisTimeStr] = useState('');

  useEffect(() => {
    const updateParisTime = () => {
      try {
        const now = new Date();
        const dateStr = now.toLocaleDateString('fr-FR', { 
          weekday: 'long', 
          day: 'numeric', 
          month: 'long',
          timeZone: 'Europe/Paris'
        });
        const timeStr = now.toLocaleTimeString('fr-FR', {
          hour: '2-digit',
          minute: '2-digit',
          timeZone: 'Europe/Paris'
        });
        const formattedDate = dateStr.charAt(0).toUpperCase() + dateStr.slice(1);
        setParisTimeStr(`${formattedDate} à ${timeStr}`);
      } catch (e) {
        setParisTimeStr('');
      }
    };

    updateParisTime();
    const timer = setInterval(updateParisTime, 15000); // 15s interval
    return () => clearInterval(timer);
  }, []);

  const formattedTodayStr = (() => {
    try {
      const today = new Date();
      const str = today.toLocaleDateString('fr-FR', { 
        weekday: 'long', 
        day: 'numeric', 
        month: 'long',
        timeZone: 'Europe/Paris'
      });
      return str.charAt(0).toUpperCase() + str.slice(1);
    } catch (e) {
      return 'Mercredi, 24 Juin';
    }
  })();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans antialiased pb-16" id="vape-tracker-root">
      {/* Container sticky global pour l'en-tête et le bouton de masquage */}
      <div className="sticky top-0 z-20" id="sticky-header-container">
        <AnimatePresence initial={false}>
          {showHeader && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: 'easeInOut' }}
              className="overflow-hidden bg-slate-950/85 backdrop-blur-md border-b border-slate-900"
            >
              <header className="py-4 md:py-6" id="main-header">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-4 md:gap-6">
                  <div className="flex items-center gap-3 md:gap-4">
                    <div className="w-10 h-10 md:w-12 md:h-12 rounded-2xl bg-gradient-to-tr from-cyan-500 to-emerald-500 flex items-center justify-center text-slate-950 shadow-lg shadow-cyan-500/10 shrink-0">
                      <Zap className="w-5 h-5 md:w-6 md:h-6 fill-slate-950" />
                    </div>
                    <div>
                      <h1 className="text-2xl md:text-3xl font-black tracking-tight text-white font-display">
                        Vape<span className="text-cyan-500">Manager</span>
                      </h1>
                      <p className="text-[11px] md:text-xs text-slate-400 font-medium">Tableau de bord de maintenance & DIY</p>
                    </div>
                  </div>

                  {/* Navigation Tabs */}
                  <nav className="flex items-center bg-slate-900/60 p-1 rounded-2xl border border-slate-800/80 w-full md:w-auto" id="nav-tabs">
                    <button
                      onClick={() => setActiveTab('coils')}
                      className={`flex-1 md:flex-initial flex items-center justify-center gap-1.5 md:gap-2 px-2.5 sm:px-4 md:px-5 py-2 md:py-2.5 text-[10px] sm:text-xs font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer font-display ${
                        activeTab === 'coils' 
                          ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20' 
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                      id="tab-coils"
                    >
                      <Zap className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                      <span className="hidden xs:inline">Résistances</span>
                      <span className="xs:hidden">Coils</span>
                    </button>
                    <button
                      onClick={() => setActiveTab('liquids')}
                      className={`flex-1 md:flex-initial flex items-center justify-center gap-1.5 md:gap-2 px-2.5 sm:px-4 md:px-5 py-2 md:py-2.5 text-[10px] sm:text-xs font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer font-display ${
                        activeTab === 'liquids' 
                          ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20' 
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                      id="tab-liquids"
                    >
                      <Beaker className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                      <span>DIY</span>
                    </button>
                    <button
                      onClick={() => setActiveTab('stats')}
                      className={`flex-1 md:flex-initial flex items-center justify-center gap-1.5 md:gap-2 px-2.5 sm:px-4 md:px-5 py-2 md:py-2.5 text-[10px] sm:text-xs font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer font-display ${
                        activeTab === 'stats' 
                          ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20' 
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                      id="tab-stats"
                    >
                      <TrendingUp className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                      <span>Stats</span>
                    </button>
                    <button
                      onClick={() => setActiveTab('achats')}
                      className={`flex-1 md:flex-initial flex items-center justify-center gap-1.5 md:gap-2 px-2.5 sm:px-4 md:px-5 py-2 md:py-2.5 text-[10px] sm:text-xs font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer font-display ${
                        activeTab === 'achats' 
                          ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20' 
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                      id="tab-achats"
                    >
                      <ShoppingBag className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                      <span>Achats</span>
                    </button>
                  </nav>

                  {/* Today Widget & Settings Trigger */}
                  <div className="flex items-center justify-between md:justify-end gap-4 w-full md:w-auto border-t md:border-t-0 border-slate-900 pt-3 md:pt-0">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0">
                        <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981]"></div>
                      </div>
                      <div className="text-left">
                        <p className="text-[9px] text-slate-500 uppercase font-bold tracking-wider leading-none">Heure Paris</p>
                        <p className="text-[11px] font-semibold text-slate-300 leading-tight">{parisTimeStr || formattedTodayStr}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setShowSettings(!showSettings)}
                      className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                        showSettings 
                          ? 'bg-cyan-500/10 border-cyan-500/40 text-cyan-400' 
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-850'
                      }`}
                      title="Paramètres de sauvegarde"
                      id="btn-settings-toggle"
                    >
                      <Settings className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </header>

              {/* Slide-out / Dropdown Settings Section */}
              <AnimatePresence>
                {showSettings && (
                  <motion.div
                    initial={{ opacity: 0, y: -15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -15 }}
                    className="bg-slate-900 border-t border-slate-850 py-6 px-4"
                    id="settings-panel"
                  >
                    <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div className="space-y-2">
                        <h4 className="font-bold text-white text-sm flex items-center gap-2 font-display">
                          <Database className="w-4 h-4 text-cyan-500" />
                          Sauvegarde & Restauration
                        </h4>
                        <p className="text-xs text-slate-400">
                          Exportez un fichier JSON de vos logs pour pouvoir le restaurer sur un autre appareil ou conserver un historique externe.
                        </p>
                        <div className="flex gap-2 pt-2">
                          <button
                            onClick={handleExportData}
                            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-all border border-slate-700/60"
                          >
                            <Download className="w-3.5 h-3.5 text-cyan-400" /> Export (JSON)
                          </button>
                          <button
                            onClick={() => fileInputRef.current?.click()}
                            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-all border border-slate-700/60"
                          >
                            <Upload className="w-3.5 h-3.5 text-emerald-400" /> Import (.json)
                          </button>
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept=".json"
                            onChange={handleImportData}
                            className="hidden"
                          />
                        </div>
                      </div>

                      <div className="space-y-2 border-t md:border-t-0 md:border-l border-slate-800/80 pt-4 md:pt-0 md:pl-6">
                        <h4 className="font-bold text-white text-sm flex items-center gap-2 font-display">
                          <ShoppingBag className="w-4 h-4 text-cyan-500" />
                          Achats
                        </h4>
                        <p className="text-xs text-slate-400">
                          Gérez votre liste de produits d&apos;achats prédéfinis.
                        </p>
                        <div className="space-y-2 pt-1">
                          <div className="flex gap-2">
                            <select
                              value={selectedSettingProduct}
                              onChange={(e) => setSelectedSettingProduct(e.target.value)}
                              className="flex-grow bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-200 outline-none focus:border-cyan-500 transition-all font-medium font-sans"
                            >
                              <option value="">-- Liste des produits --</option>
                              {purchaseProducts.map((p, idx) => (
                                <option key={idx} value={p}>{p}</option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={handleDeleteSettingProduct}
                              disabled={!selectedSettingProduct}
                              className="px-2.5 py-1.5 bg-red-950/40 hover:bg-red-950/60 disabled:opacity-40 disabled:cursor-not-allowed text-red-400 rounded-xl font-bold text-xs cursor-pointer transition-all border border-red-900/30 shrink-0"
                              title="Supprimer ce produit"
                            >
                              Supprimer
                            </button>
                          </div>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              placeholder="Nouveau produit..."
                              value={newProductName}
                              onChange={(e) => setNewProductName(e.target.value)}
                              className="flex-grow bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-white placeholder-slate-600 outline-none focus:border-cyan-500 transition-all font-medium font-sans"
                            />
                            <button
                              type="button"
                              onClick={handleAddSettingProduct}
                              disabled={!newProductName.trim()}
                              className="px-3 py-1.5 bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 rounded-xl font-black text-xs cursor-pointer transition-all shrink-0"
                            >
                              Ajouter
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2 border-t md:border-t-0 md:border-l border-slate-800/80 pt-4 md:pt-0 md:pl-6">
                        <h4 className="font-bold text-red-400 text-sm flex items-center gap-2 font-display">
                          <AlertTriangle className="w-4 h-4 text-red-500" />
                          Zone de danger
                        </h4>
                        <p className="text-xs text-slate-400">
                          Effacez l&apos;intégralité des données enregistrées localement de votre navigateur. Cette action est définitive.
                        </p>
                        <button
                          onClick={handleClearAll}
                          className="px-4 py-2 bg-red-950/40 hover:bg-red-950/60 text-red-400 rounded-xl font-bold text-xs cursor-pointer transition-all mt-2 border border-red-900/30"
                        >
                          Réinitialiser l&apos;application
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bouton flèche pour masquer ou afficher le bandeau */}
        <div className="flex justify-center h-0 overflow-visible pointer-events-none">
          <button
            type="button"
            onClick={() => setShowHeader(!showHeader)}
            className="pointer-events-auto bg-slate-900/95 hover:bg-slate-850 border border-t-0 border-slate-800 hover:border-slate-700 text-slate-400 hover:text-white px-4 py-1 rounded-b-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 shadow-xl shadow-black/50 transition-all cursor-pointer"
            title={showHeader ? "Masquer le bandeau" : "Afficher le bandeau"}
            id="toggle-header-btn"
          >
            {showHeader ? (
              <>
                <ChevronUp className="w-3.5 h-3.5 text-cyan-400" />
                <span>Masquer</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
                <span>Afficher le menu</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 mt-8" id="main-content">
        <AnimatePresence mode="wait">
          {activeTab === 'coils' && (
            <motion.div
              key="coils-tab"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.15 }}
            >
              <CoilTracker 
                coils={coils}
                onAddCoil={handleAddCoil}
                onReplaceCoil={handleReplaceCoil}
                onDeleteCoil={handleDeleteCoil}
                onAddPurchase={handleAddPurchase}
                onUpdateCoilDates={handleUpdateCoilDates}
              />
            </motion.div>
          )}

          {activeTab === 'liquids' && (
            <motion.div
              key="liquids-tab"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.15 }}
            >
              <LiquidTracker
                liquids={liquids}
                onAddLiquid={handleAddLiquid}
                onToggleFinished={handleToggleFinished}
                onDeleteLiquid={handleDeleteLiquid}
                onAddPurchase={handleAddPurchase}
                onUpdateLiquidDates={handleUpdateLiquidDates}
              />
            </motion.div>
          )}

          {activeTab === 'stats' && (
            <motion.div
              key="stats-tab"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.15 }}
            >
              <StatsDashboard
                coils={coils}
                liquids={liquids}
              />
            </motion.div>
          )}

          {activeTab === 'achats' && (
            <motion.div
              key="achats-tab"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.15 }}
            >
              <PurchaseTracker
                purchases={purchases}
                onAddPurchase={handleAddPurchase}
                onDeletePurchase={handleDeletePurchase}
                purchaseProducts={purchaseProducts}
                onAddPresetProduct={handleAddPurchaseProduct}
                onUpdatePurchaseDate={handleUpdatePurchaseDate}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer info and compliance */}
      <footer className="max-w-5xl mx-auto px-4 sm:px-6 mt-16 text-center border-t border-slate-900 pt-6">
        <p className="text-xs text-slate-500 flex items-center justify-center gap-1.5">
          <span>Développé pour la gestion de vape & DIY.</span>
          <Heart className="w-3.5 h-3.5 text-rose-500/80 fill-rose-500/20" />
          <span>Fait localement et sécurisé dans votre navigateur.</span>
        </p>
      </footer>

      {/* Validation Modal */}
      <AnimatePresence>
        {confirmModalType && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setConfirmModalType(null)}
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm"
            />
            
            {/* Modal Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ type: 'spring', duration: 0.3 }}
              className="relative w-full max-w-sm sm:max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-2xl shadow-slate-950/75 z-10 overflow-hidden max-h-[90vh] overflow-y-auto"
            >
              {/* Decorative light effect */}
              <div className={`absolute -top-12 -right-12 w-24 h-24 rounded-full blur-2xl pointer-events-none ${
                confirmModalType === 'clear' ? 'bg-red-500/10' : 'bg-cyan-500/10'
              }`} />

              <div className="flex items-start gap-3 sm:gap-4">
                <div className={`p-3 rounded-2xl shrink-0 ${
                  confirmModalType === 'clear' 
                    ? 'bg-red-500/10 text-red-400 border border-red-500/20' 
                    : 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                }`}>
                  <AlertTriangle className="w-5 h-5 sm:w-6 sm:h-6" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-black text-white font-display">
                    {confirmModalType === 'clear' ? 'Réinitialisation complète' : 'Charger la démo'}
                  </h3>
                  <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                    {confirmModalType === 'clear' 
                      ? "Êtes-vous certain de vouloir vider complètement tout l'historique ? Cette action est irréversible et supprimera définitivement toutes vos résistances et préparations."
                      : "Voulez-vous réinitialiser l'application avec les données de démonstration ? Vos données actuelles de résistances et de e-liquides seront écrasées."
                    }
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 mt-5 sm:mt-6 border-t border-slate-800/60 pt-4">
                <button
                  type="button"
                  onClick={() => setConfirmModalType(null)}
                  className="px-4 py-2 text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-all cursor-pointer font-display border border-transparent hover:border-slate-700/50"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={confirmModalType === 'clear' ? executeClearAll : executeResetToMocks}
                  className={`px-4 sm:px-5 py-2.5 text-[10px] sm:text-xs font-black uppercase tracking-wider rounded-xl cursor-pointer transition-all font-display shadow-lg ${
                    confirmModalType === 'clear' 
                      ? 'bg-red-500 text-slate-950 hover:bg-red-400 shadow-red-500/10' 
                      : 'bg-cyan-500 text-slate-950 hover:bg-cyan-400 shadow-cyan-500/10'
                  }`}
                >
                  {confirmModalType === 'clear' ? 'Oui, réinitialiser' : 'Oui, charger'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Toast Notification */}
      <AnimatePresence>
        {showSuccessToast && (
          <div className="fixed bottom-6 left-4 right-4 md:left-auto md:right-6 z-50 flex justify-center">
            <motion.div
              initial={{ opacity: 0, y: 50, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }}
              className="bg-slate-900 border border-emerald-500/30 text-emerald-400 px-4 py-3 rounded-2xl shadow-xl shadow-slate-950/40 flex items-center gap-3 max-w-sm w-full"
            >
              <div className="p-1 bg-emerald-500/10 rounded-lg border border-emerald-500/20 shrink-0">
                <Check className="w-4 h-4 text-emerald-400" />
              </div>
              <p className="text-xs font-semibold text-slate-200">{showSuccessToast}</p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
