import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShoppingBag, 
  Calendar, 
  Trash2, 
  AlertTriangle,
  Plus,
  Package,
  FileText
} from 'lucide-react';
import { PurchaseLog } from '../types';
import { formatDate, getParisDateTimeLocalString, parisDateTimeLocalToISO } from '../utils/vapeHelpers';

interface PurchaseTrackerProps {
  purchases: PurchaseLog[];
  onAddPurchase: (title: string, description: string, date?: string) => void;
  onDeletePurchase: (id: string) => void;
  purchaseProducts?: string[];
  onAddPresetProduct?: (name: string) => boolean;
  onUpdatePurchaseDate?: (id: string, newDate: string) => void;
}

export default function PurchaseTracker({ 
  purchases, 
  onAddPurchase, 
  onDeletePurchase,
  purchaseProducts,
  onAddPresetProduct,
  onUpdatePurchaseDate
}: PurchaseTrackerProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(getParisDateTimeLocalString());
  const [purchaseIdToDelete, setPurchaseIdToDelete] = useState<string | null>(null);
  const [editingPurchaseId, setEditingPurchaseId] = useState<string | null>(null);
  const [tempEditDate, setTempEditDate] = useState<string>('');

  const handleStartEditDate = (id: string, currentDateISO: string) => {
    setEditingPurchaseId(id);
    const dateObj = new Date(currentDateISO);
    setTempEditDate(getParisDateTimeLocalString(isNaN(dateObj.getTime()) ? new Date() : dateObj));
  };

  const handleSaveEditDate = (id: string) => {
    if (onUpdatePurchaseDate) {
      onUpdatePurchaseDate(id, parisDateTimeLocalToISO(tempEditDate));
    }
    setEditingPurchaseId(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    onAddPurchase(
      title.trim(),
      description.trim() || 'Aucun détail fourni.',
      parisDateTimeLocalToISO(purchaseDate)
    );

    setTitle('');
    setDescription('');
    setPurchaseDate(getParisDateTimeLocalString());
    setShowAddForm(false);
  };

  return (
    <div className="space-y-8" id="purchase-tracker-container">
      {/* Overview Cards / Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4" id="purchase-stats">
        <div className="bg-slate-900 rounded-3xl border border-slate-800/80 p-5 relative overflow-hidden flex items-center gap-4">
          <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/[0.02] rounded-full blur-2xl pointer-events-none" />
          <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 flex items-center justify-center shrink-0">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider leading-none">Total des Achats</p>
            <p className="text-2xl font-black text-white font-mono mt-1">{purchases.length}</p>
          </div>
        </div>

        <div className="bg-slate-900 rounded-3xl border border-slate-800/80 p-5 relative overflow-hidden flex items-center gap-4">
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/[0.02] rounded-full blur-2xl pointer-events-none" />
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center shrink-0">
            <Calendar className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider leading-none">Dernier Achat</p>
            <p className="text-xs font-bold text-slate-300 mt-1.5 leading-tight">
              {purchases.length > 0 ? formatDate(purchases[0].date) : 'Aucun achat enregistré'}
            </p>
          </div>
        </div>
      </div>

      {/* Main Form and Action Trigger */}
      <div className="bg-slate-900 rounded-3xl border border-slate-800/80 p-6 md:p-8" id="purchase-form-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-850 pb-5 mb-5 gap-4">
          <div>
            <h2 className="text-lg md:text-xl font-black text-white font-display">
              Historique de mes Achats
            </h2>
            <p className="text-slate-400 text-xs mt-1">
              Retrouvez l&apos;historique de vos approvisionnements et kits DIY enregistrés.
            </p>
          </div>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className={`px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-all font-display border ${
              showAddForm 
                ? 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white' 
                : 'bg-cyan-500 border-transparent text-slate-950 hover:bg-cyan-400 shadow-lg shadow-cyan-500/10'
            }`}
            id="btn-toggle-purchase-form"
          >
            <Plus className={`w-4 h-4 transition-transform duration-200 ${showAddForm ? 'rotate-45' : ''}`} />
            Saisir un Achat Manuel
          </button>
        </div>

        {/* Expandable Add Form */}
        <AnimatePresence>
          {showAddForm && (
            <motion.form
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              onSubmit={handleSubmit}
              className="overflow-hidden border-b border-slate-850 pb-6 mb-6 space-y-4"
              id="purchase-form"
            >
              <div className="grid grid-cols-1 gap-4">
                {/* Title with Datalist Autocomplete / Dropdown */}
                <div className="space-y-1.5">
                  <label htmlFor="purchase-title" className="text-[10px] font-black uppercase tracking-wider text-slate-400 font-display">
                    Désignation / Titre de l&apos;achat *
                  </label>
                  <div className="relative">
                    <input
                      id="purchase-title"
                      type="text"
                      required
                      list="purchase-products-list"
                      placeholder="Ex: Booster Nicotine x10, Base 1L..."
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800/80 hover:border-slate-700 focus:border-cyan-500 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 outline-none transition-all font-medium"
                    />
                    <datalist id="purchase-products-list">
                      {purchaseProducts?.map((p, idx) => (
                        <option key={idx} value={p} />
                      ))}
                    </datalist>
                  </div>
                  {title.trim() && purchaseProducts && !purchaseProducts.includes(title.trim()) && (
                    <div className="mt-1.5 flex items-center justify-between bg-slate-950/40 p-2 rounded-xl border border-slate-850/50">
                      <p className="text-[10px] text-slate-500 font-medium">Ce produit n&apos;est pas dans votre liste prédéfinie.</p>
                      <button
                        type="button"
                        onClick={() => {
                          if (onAddPresetProduct) {
                            onAddPresetProduct(title.trim());
                          }
                        }}
                        className="flex items-center gap-1 px-2.5 py-1.5 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 hover:text-cyan-300 border border-cyan-500/20 rounded-lg text-[10px] font-bold uppercase transition-all cursor-pointer"
                      >
                        <Plus className="w-3 h-3 text-cyan-400 animate-pulse" />
                        Enregistrer
                      </button>
                    </div>
                  )}
                </div>

                {/* Date */}
                <div className="space-y-1.5">
                  <label htmlFor="purchase-date" className="text-[10px] font-black uppercase tracking-wider text-slate-400 font-display">
                    Date de l&apos;achat *
                  </label>
                  <input
                    id="purchase-date"
                    type="datetime-local"
                    required
                    value={purchaseDate}
                    onChange={(e) => setPurchaseDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800/80 hover:border-slate-700 focus:border-cyan-500 rounded-xl px-4 py-3 text-sm text-white outline-none transition-all font-medium font-sans"
                  />
                </div>

                {/* Description */}
                <div className="space-y-1.5">
                  <label htmlFor="purchase-description" className="text-[10px] font-black uppercase tracking-wider text-slate-400 font-display">
                    Détails ou Notes optionnels
                  </label>
                  <textarea
                    id="purchase-description"
                    placeholder="Ex: Acheté à la boutique de Chambéry, ratio PG/VG..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={2}
                    className="w-full bg-slate-950 border border-slate-800/80 hover:border-slate-700 focus:border-cyan-500 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 outline-none transition-all font-medium resize-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-4 py-2 bg-slate-950 border border-slate-850 hover:border-slate-800 text-slate-400 hover:text-white rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer font-display transition-all"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-xl text-xs font-black uppercase tracking-wider cursor-pointer font-display transition-all shadow-lg shadow-cyan-500/10"
                >
                  Enregistrer l&apos;achat
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        {/* List of Purchases */}
        <div className="space-y-4" id="purchase-list">
          {purchases.length === 0 ? (
            <div className="text-center py-10 border-2 border-dashed border-slate-850 rounded-3xl" id="purchase-empty-state">
              <Package className="w-10 h-10 text-slate-700 mx-auto mb-3" />
              <p className="text-slate-400 text-sm font-semibold">Aucun achat enregistré</p>
              <p className="text-slate-500 text-xs mt-1">Utilisez le bouton ci-dessus ou cliquez sur &quot;Enregistrer mes achats&quot; dans l&apos;onglet DIY.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5">
              {purchases.map((purchase) => (
                <div
                  key={purchase.id}
                  className="p-4 bg-slate-950/40 hover:bg-slate-950/60 rounded-2xl border border-slate-850/80 hover:border-slate-800 flex items-start justify-between gap-4 transition-all"
                >
                  <div className="flex items-start gap-3">
                    <div className="p-2.5 bg-cyan-500/10 text-cyan-400 border border-cyan-500/10 rounded-xl shrink-0 mt-0.5">
                      <ShoppingBag className="w-4.5 h-4.5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white leading-snug">{purchase.title}</h4>
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed whitespace-pre-wrap">{purchase.description}</p>
                      
                      {editingPurchaseId === purchase.id ? (
                        <div className="flex flex-wrap items-center gap-2 mt-2" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="datetime-local"
                            value={tempEditDate}
                            onChange={(e) => setTempEditDate(e.target.value)}
                            className="bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-lg px-2.5 py-1.5 text-xs text-white font-medium outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveEditDate(purchase.id)}
                            className="px-2.5 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 hover:text-emerald-300 border border-emerald-500/20 rounded-lg text-[10px] font-bold uppercase transition-all cursor-pointer"
                            title="Enregistrer"
                          >
                            Valider
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingPurchaseId(null)}
                            className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 rounded-lg text-[10px] font-bold uppercase transition-all cursor-pointer"
                            title="Annuler"
                          >
                            Annuler
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleStartEditDate(purchase.id, purchase.date)}
                          className="flex items-center gap-1.5 mt-2.5 text-[10px] text-slate-500 hover:text-cyan-400 font-bold uppercase tracking-wider font-mono transition-colors text-left bg-transparent border-0 cursor-pointer p-0"
                          title="Cliquez pour changer la date"
                        >
                          <Calendar className="w-3.5 h-3.5 text-slate-600" />
                          <span>Enregistré le {formatDate(purchase.date)} <span className="text-cyan-500/60 normal-case font-sans ml-1 hover:underline">(Cliquer pour modifier)</span></span>
                        </button>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => setPurchaseIdToDelete(purchase.id)}
                    className="p-2 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all cursor-pointer border border-transparent hover:border-red-500/20"
                    title="Supprimer l'achat"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Validation Modal for deletion */}
      <AnimatePresence>
        {purchaseIdToDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPurchaseIdToDelete(null)}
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
                    Supprimer l&apos;achat
                  </h3>
                  <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                    Êtes-vous certain de vouloir supprimer cet achat de votre historique ? Cette action est définitive.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 mt-5 sm:mt-6 border-t border-slate-800/60 pt-4">
                <button
                  type="button"
                  onClick={() => setPurchaseIdToDelete(null)}
                  className="px-4 py-2 text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-all cursor-pointer font-display border border-transparent hover:border-slate-700/50"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (purchaseIdToDelete) {
                      onDeletePurchase(purchaseIdToDelete);
                      setPurchaseIdToDelete(null);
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
