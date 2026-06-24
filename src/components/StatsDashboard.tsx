import { useMemo } from 'react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  PieChart, 
  Pie, 
  Cell,
  AreaChart,
  Area
} from 'recharts';
import { 
  Flame, 
  Clock, 
  Beaker, 
  TrendingUp, 
  Sparkles, 
  Award,
  Zap,
  Activity
} from 'lucide-react';
import { CoilLog, LiquidBatch } from '../types';
import { getDurationInDays, formatDate } from '../utils/vapeHelpers';

interface StatsDashboardProps {
  coils: CoilLog[];
  liquids: LiquidBatch[];
}

export default function StatsDashboard({ coils, liquids }: StatsDashboardProps) {
  // 1. Calculate general stats
  const replacedCoils = useMemo(() => coils.filter(c => !!c.replacedAt), [coils]);
  
  const stats = useMemo(() => {
    // Coil Lifespans in Days
    const lifespans = replacedCoils.map(c => getDurationInDays(c.installedAt, c.replacedAt!));
    const avgCoilLifespanDays = lifespans.length > 0 
      ? Number((lifespans.reduce((sum, d) => sum + d, 0) / lifespans.length).toFixed(1))
      : 0;
    const maxCoilLifespanDays = lifespans.length > 0 ? Math.max(...lifespans) : 0;

    // Liquids volume stats
    const totalMl = liquids.reduce((acc, curr) => acc + curr.quantityMl, 0);
    const activeMl = liquids.filter(l => !l.isFinished).reduce((acc, curr) => acc + curr.quantityMl, 0);
    const avgBatchMl = liquids.length > 0 
      ? Math.round(totalMl / liquids.length)
      : 0;

    // Average wattage used
    const wattages = coils.map(c => c.wattage).filter((w): w is number => w !== undefined);
    const avgWattage = wattages.length > 0
      ? Math.round(wattages.reduce((sum, w) => sum + w, 0) / wattages.length)
      : 0;

    return {
      avgCoilLifespanDays,
      maxCoilLifespanDays,
      totalMl,
      activeMl,
      avgBatchMl,
      avgWattage,
      coilsCount: coils.length,
      liquidsCount: liquids.length
    };
  }, [coils, replacedCoils, liquids]);

  // 2. Prepare Data for Coil Lifespan Bar Chart
  const coilLifespanChartData = useMemo(() => {
    return replacedCoils.map((c, idx) => {
      const days = getDurationInDays(c.installedAt, c.replacedAt!);
      return {
        name: `Coil #${replacedCoils.length - idx} (${c.resistanceOhm || 'N/A'}Ω)`,
        'Durée (jours)': days,
        'Note d\'avis': c.rating || 0,
        model: c.modelName
      };
    }).reverse(); // chronological order
  }, [replacedCoils]);

  // 3. Prepare Data for E-Liquides Volume by Recipe Pie Chart
  const liquidFlavorChartData = useMemo(() => {
    const counts: { [key: string]: number } = {};
    liquids.forEach(l => {
      // Group by approximate flavor name or category
      const simplifiedName = l.name.split(' (')[0].trim();
      counts[simplifiedName] = (counts[simplifiedName] || 0) + l.quantityMl;
    });

    return Object.entries(counts).map(([name, value]) => ({
      name,
      value
    }));
  }, [liquids]);

  // 4. Prepare E-Liquid Preparation Timeline (Area Chart)
  const liquidTimelineData = useMemo(() => {
    return liquids
      .map(l => ({
        date: new Date(l.preparedAt),
        ml: l.quantityMl,
        name: l.name
      }))
      .sort((a, b) => a.date.getTime() - b.date.getTime())
      .map(item => ({
        dateStr: item.date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' }),
        'Quantité (ml)': item.ml,
        juice: item.name
      }));
  }, [liquids]);

  // Theme colors
  const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4'];

  return (
    <div className="space-y-8" id="stats-dashboard-container">
      {/* Metrics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4" id="stats-metrics-grid">
        <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 relative overflow-hidden group">
          <div className="absolute -top-12 -right-12 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl pointer-events-none group-hover:bg-emerald-500/10 transition-colors"></div>
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Vie Résistance</span>
            <span className="p-2 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20 shadow-[0_0_10px_rgba(16,185,129,0.05)]">
              <Clock className="w-4 h-4" />
            </span>
          </div>
          <p className="text-3xl font-black text-white mt-2 font-mono tracking-tight">
            {stats.avgCoilLifespanDays} <span className="text-xs font-semibold text-slate-500 uppercase tracking-normal">jours</span>
          </p>
          <p className="text-[10px] text-slate-500 mt-1">Durée moyenne d&apos;utilisation</p>
        </div>

        <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 relative overflow-hidden group">
          <div className="absolute -top-12 -right-12 w-24 h-24 bg-amber-500/5 rounded-full blur-2xl pointer-events-none group-hover:bg-amber-500/10 transition-colors"></div>
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Max Longévité</span>
            <span className="p-2 bg-amber-500/10 text-amber-400 rounded-xl border border-amber-500/20 shadow-[0_0_10px_rgba(245,158,11,0.05)]">
              <Award className="w-4 h-4" />
            </span>
          </div>
          <p className="text-3xl font-black text-white mt-2 font-mono tracking-tight">
            {stats.maxCoilLifespanDays} <span className="text-xs font-semibold text-slate-500 uppercase tracking-normal">jours</span>
          </p>
          <p className="text-[10px] text-slate-500 mt-1">Record sur une résistance</p>
        </div>

        <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 relative overflow-hidden group">
          <div className="absolute -top-12 -right-12 w-24 h-24 bg-cyan-500/5 rounded-full blur-2xl pointer-events-none group-hover:bg-cyan-500/10 transition-colors"></div>
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Total Préparé</span>
            <span className="p-2 bg-cyan-500/10 text-cyan-400 rounded-xl border border-cyan-500/20 shadow-[0_0_10px_rgba(6,180,212,0.05)]">
              <Beaker className="w-4 h-4" />
            </span>
          </div>
          <p className="text-3xl font-black text-white mt-2 font-mono tracking-tight">
            {stats.totalMl} <span className="text-xs font-semibold text-slate-500 uppercase tracking-normal">ml</span>
          </p>
          <p className="text-[10px] text-slate-500 mt-1">Volume de e-liquide mélangé</p>
        </div>

        <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 relative overflow-hidden group">
          <div className="absolute -top-12 -right-12 w-24 h-24 bg-rose-500/5 rounded-full blur-2xl pointer-events-none group-hover:bg-rose-500/10 transition-colors"></div>
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Puissance Moyenne</span>
            <span className="p-2 bg-rose-500/10 text-rose-400 rounded-xl border border-rose-500/20 shadow-[0_0_10px_rgba(244,63,94,0.05)]">
              <Zap className="w-4 h-4" />
            </span>
          </div>
          <p className="text-3xl font-black text-white mt-2 font-mono tracking-tight">
            {stats.avgWattage} <span className="text-xs font-semibold text-slate-500 uppercase tracking-normal">W</span>
          </p>
          <p className="text-[10px] text-slate-500 mt-1">Réglage de puissance moyen</p>
        </div>
      </div>

      {/* Charts Block */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" id="stats-charts-grid">
        {/* Chart 1: Coil Lifespan history */}
        <div className="bg-slate-900 border border-slate-800/80 rounded-3xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-white text-lg flex items-center gap-2.5 font-display">
              <Activity className="w-5 h-5 text-rose-500" />
              Longévité des anciennes résistances
            </h3>
            <p className="text-slate-400 text-xs mt-1">Suivi de la durée de vie de chaque résistance remplacée (en jours).</p>
          </div>

          <div className="h-[280px] w-full mt-6" id="coil-lifespan-chart">
            {coilLifespanChartData.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-500 text-sm py-12">
                <Clock className="w-8 h-8 text-slate-700 mb-2" />
                <p className="font-semibold text-slate-400">Aucun historique de résistance disponible.</p>
                <p className="text-xs text-slate-500 mt-1">Les stats apparaîtront après votre premier changement de coil.</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={coilLifespanChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" />
                  <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', border: '1px solid #1e293b', fontSize: '12px', color: '#fff' }}
                    itemStyle={{ color: '#fff' }}
                    labelStyle={{ color: '#94a3b8', fontWeight: 'bold' }}
                    formatter={(value: any, name: any) => {
                      if (name === 'Durée (jours)') return [`${value} jours`, 'Durée de vie'];
                      return [`${value}/5 ★`, 'Avis'];
                    }}
                  />
                  <Legend verticalAlign="top" height={36} iconType="circle" wrapperStyle={{ fontSize: 11, color: '#94a3b8' }} />
                  <Bar dataKey="Durée (jours)" fill="#22d3ee" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Chart 2: E-Liquids Breakdown by Recipe */}
        <div className="bg-slate-900 border border-slate-800/80 rounded-3xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-white text-lg flex items-center gap-2.5 font-display">
              <Sparkles className="w-5 h-5 text-cyan-400" />
              Répartition des volumes de E-Liquides
            </h3>
            <p className="text-slate-400 text-xs mt-1">Total des volumes préparés par recette/saveur (en ml).</p>
          </div>

          <div className="h-[280px] w-full mt-6 flex flex-col md:flex-row items-center justify-center" id="liquids-pie-chart">
            {liquidFlavorChartData.length === 0 ? (
              <div className="h-full w-full flex flex-col items-center justify-center text-slate-500 text-sm py-12">
                <Beaker className="w-8 h-8 text-slate-700 mb-2" />
                <p className="font-semibold text-slate-400">Aucune donnée de e-liquide enregistrée.</p>
              </div>
            ) : (
              <>
                <div className="h-[200px] w-[200px] shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={liquidFlavorChartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {liquidFlavorChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', border: '1px solid #1e293b', fontSize: '12px', color: '#fff' }}
                        itemStyle={{ color: '#fff' }}
                        formatter={(value: any) => [`${value} ml`, 'Volume']}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex flex-col gap-2 md:pl-6 w-full max-h-[180px] overflow-y-auto mt-4 md:mt-0 custom-scrollbar">
                  {liquidFlavorChartData.map((entry, index) => (
                    <div key={entry.name} className="flex items-center justify-between text-xs font-semibold text-slate-300">
                      <div className="flex items-center gap-2 truncate">
                        <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: COLORS[index % COLORS.length] }}></span>
                        <span className="truncate">{entry.name}</span>
                      </div>
                      <span className="font-mono text-cyan-400 shrink-0">{entry.value} ml</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Chart 3: E-liquid preparation timeline */}
      <div className="bg-slate-900 border border-slate-800/80 rounded-3xl p-6">
        <div>
          <h3 className="font-bold text-white text-lg flex items-center gap-2.5 font-display">
            <TrendingUp className="w-5 h-5 text-emerald-400" />
            Historique chronologique des préparations (DIY)
          </h3>
          <p className="text-slate-400 text-xs mt-1">Volume préparé (ml) au fil du temps lors du renouvellement des flacons.</p>
        </div>

        <div className="h-[250px] w-full mt-6" id="liquids-timeline-chart">
          {liquidTimelineData.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-500 text-sm py-12">
              <TrendingUp className="w-8 h-8 text-slate-700 mb-2" />
              <p className="font-semibold text-slate-400">Ajoutez des préparations de e-liquides pour afficher la courbe d&apos;évolution.</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={liquidTimelineData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorMl" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" />
                <XAxis dataKey="dateStr" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', border: '1px solid #1e293b', fontSize: '12px', color: '#fff' }}
                  itemStyle={{ color: '#fff' }}
                  labelStyle={{ color: '#94a3b8' }}
                  formatter={(value: any, name: any, props: any) => [`${value} ml`, `Recette: ${props.payload.juice}`]}
                />
                <Area type="monotone" dataKey="Quantité (ml)" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#colorMl)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
