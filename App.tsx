import { useState, useEffect } from 'react';
import { 
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell 
} from 'recharts';
import { 
  PhoneCall, Users, Award, TrendingUp, AlertTriangle, 
  Play, Trash2, Copy, ArrowLeft, Plus 
} from 'lucide-react';
import { motion } from 'framer-motion';

interface Call {
  id: number;
  agent: string;
  score: number;
  risk: string;
  professionalism: number;
  date: string;
  strengths: string;
  improvements: string;
  coaching: string;
}

const RISK_COLORS: {[key: string]: string} = {
  'Low': 'bg-emerald-100 text-emerald-700 border-emerald-200',
  'Medium': 'bg-amber-100 text-amber-700 border-amber-200',
  'High': 'bg-red-100 text-red-700 border-red-200',
};

function App() {
  const [screen, setScreen] = useState<"dashboard" | "audit" | "calls" | "details" | "coaching" | "analytics">("dashboard");
  const [calls, setCalls] = useState<Call[]>([]);
  const [selectedCall, setSelectedCall] = useState<Call | null>(null);
  const [loading, setLoading] = useState(false);
  const [auditLoading, setAuditLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const fetchCalls = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/calls');
      if (!res.ok) throw new Error('Failed to fetch calls');
      const data = await res.json();
      setCalls(data);
    } catch (err) {
      console.error(err);
      setError('Failed to load calls. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCalls();
  }, []);

  const agents = [...new Set(calls.map(c => c.agent))];

  const avgScore = calls.length > 0 
    ? Math.round(calls.reduce((sum, c) => sum + c.score, 0) / calls.length) 
    : 0;

  const highRiskCount = calls.filter(c => c.risk === 'High').length;

  const agentTrends = (agent: string) => {
    return calls
      .filter((c) => c.agent === agent)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .map((c) => ({ 
        name: c.date.slice(5), 
        score: c.score,
        prof: c.professionalism 
      }));
  };

  const runAudit = async () => {
    setAuditLoading(true);
    setError(null);
    
    const agentsList = ["John Smith", "Sarah Lee", "David Kim", "Emma Watson", "Michael Chen"];
    const randomAgent = agentsList[Math.floor(Math.random() * agentsList.length)];
    const randomScore = Math.floor(Math.random() * 25) + 72;
    const risks = ["Low", "Medium", "High"];
    const randomRisk = risks[Math.floor(Math.random() * risks.length)];
    const randomProf = Math.floor(Math.random() * 18) + 78;

    const strengthsOptions = [
      ["Good tone", "Clear communication", "Empathetic listening"],
      ["Professional demeanor", "Strong closing"],
      ["Excellent rapport building", "Product knowledge"]
    ];
    const improvementsOptions = [
      ["Missed vulnerability", "Needs clearer closing"],
      ["Rushed explanation", "Could improve empathy"],
      ["Missed opportunity to probe deeper"]
    ];
    const coachingOptions = [
      ["Ask about financial difficulty", "Summarize next steps"],
      ["Practice active listening", "Address objections effectively"],
      ["Slow down and confirm understanding"]
    ];

    const newStrengths = strengthsOptions[Math.floor(Math.random() * strengthsOptions.length)];
    const newImprovements = improvementsOptions[Math.floor(Math.random() * improvementsOptions.length)];
    const newCoaching = coachingOptions[Math.floor(Math.random() * coachingOptions.length)];

    try {
      const res = await fetch('/api/calls', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agent: randomAgent,
          score: randomScore,
          risk: randomRisk,
          professionalism: randomProf,
          strengths: JSON.stringify(newStrengths),
          improvements: JSON.stringify(newImprovements),
          coaching: JSON.stringify(newCoaching)
        }),
      });

      if (!res.ok) throw new Error('Failed to create audit');

      const newCall = await res.json();
      setCalls([newCall, ...calls]);
      setScreen("calls");
      
      // Show success toast like
      setTimeout(() => setScreen("details"), 400);
      setSelectedCall(newCall);
    } catch (err) {
      console.error(err);
      setError('Failed to run audit. Please check your connection.');
    } finally {
      setAuditLoading(false);
    }
  };

  const deleteCall = async (id: number) => {
    if (!confirm('Delete this call audit?')) return;
    
    try {
      const res = await fetch('/api/calls', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      
      if (res.ok) {
        setCalls(calls.filter(c => c.id !== id));
        if (selectedCall?.id === id) {
          setSelectedCall(null);
          setScreen("calls");
        }
      }
    } catch (err) {
      console.error('Delete failed', err);
      setError('Failed to delete call');
    }
  };

  const generateEmail = (call: Call) => {
    let strengthsArr: string[] = [];
    let improvementsArr: string[] = [];
    let coachingArr: string[] = [];
    
    try {
      strengthsArr = typeof call.strengths === 'string' 
        ? JSON.parse(call.strengths) 
        : [];
      improvementsArr = typeof call.improvements === 'string' 
        ? JSON.parse(call.improvements) 
        : [];
      coachingArr = typeof call.coaching === 'string' 
        ? JSON.parse(call.coaching) 
        : [];
    } catch (e) {
      strengthsArr = call.strengths ? [call.strengths] : [];
      improvementsArr = call.improvements ? [call.improvements] : [];
      coachingArr = call.coaching ? [call.coaching] : [];
    }

    return `QA Feedback – ${call.agent}\n\n` +
      `Score: ${call.score}% | Risk: ${call.risk}\n` +
      `Date: ${call.date}\n\n` +
      `✅ WHAT WENT WELL:\n` +
      strengthsArr.map(s => `- ${s}`).join('\n') + '\n\n' +
      `⚠️ AREAS TO IMPROVE:\n` +
      improvementsArr.map(i => `- ${i}`).join('\n') + '\n\n' +
      `🎯 COACHING RECOMMENDATIONS:\n` +
      coachingArr.map(c => `- ${c}`).join('\n');
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Copy failed', err);
    }
  };

  const getParsedList = (jsonStr: string | undefined): string[] => {
    if (!jsonStr) return [];
    try {
      return JSON.parse(jsonStr);
    } catch {
      return [jsonStr];
    }
  };

  const pieData = [
    { name: 'Low Risk', value: calls.filter(c => c.risk === 'Low').length, color: '#10b981' },
    { name: 'Medium Risk', value: calls.filter(c => c.risk === 'Medium').length, color: '#f59e0b' },
    { name: 'High Risk', value: calls.filter(c => c.risk === 'High').length, color: '#ef4444' },
  ].filter(item => item.value > 0);

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      {/* Top Nav */}
      <nav className="bg-zinc-900 border-b border-zinc-800 px-8 py-4 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="bg-blue-600 w-9 h-9 rounded-xl flex items-center justify-center">
            <PhoneCall className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">QA Audit</h1>
            <p className="text-xs text-zinc-500 -mt-1">AI Call Quality Platform</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4 text-sm">
          <div className="px-4 py-1.5 bg-zinc-800 rounded-full flex items-center gap-2">
            <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
            <span className="text-emerald-400">LIVE</span>
          </div>
          <div className="text-zinc-400 text-sm">March 2025</div>
        </div>
      </nav>

      <div className="flex h-[calc(100vh-73px)]">
        {/* Sidebar */}
        <aside className="w-72 bg-zinc-900 border-r border-zinc-800 p-6 flex flex-col">
          <div className="mb-8">
            <div className="uppercase text-xs tracking-[1px] text-zinc-500 mb-3 px-3">MAIN</div>
            {[
              { id: "dashboard", label: "Dashboard", icon: TrendingUp },
              { id: "audit", label: "Run Audit", icon: Play },
              { id: "calls", label: "All Calls", icon: PhoneCall },
              { id: "coaching", label: "Coaching", icon: Award },
              { id: "analytics", label: "Analytics", icon: TrendingUp },
            ].map((item) => {
              const Icon = item.icon;
              const isActive = screen === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setScreen(item.id as any);
                    if (item.id === "dashboard" || item.id === "calls") setSelectedCall(null);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl mb-1 transition-all text-left ${
                    isActive 
                      ? 'bg-white text-zinc-900 shadow-lg shadow-zinc-950/50' 
                      : 'hover:bg-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                >
                  <Icon className={`w-5 h-5 ${isActive ? '' : ''}`} />
                  <span className="font-medium">{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-auto">
            <div className="bg-zinc-800/50 rounded-3xl p-5 text-xs">
              <div className="flex justify-between items-center mb-3">
                <div className="font-medium">Total Audits</div>
                <div className="font-mono text-lg text-white">{calls.length}</div>
              </div>
              <div className="h-1.5 bg-zinc-700 rounded-full overflow-hidden">
                <div className="h-1.5 w-[83%] bg-white rounded-full"></div>
              </div>
              <div className="text-[10px] text-zinc-500 mt-4">THIS MONTH • 83% AVG</div>
            </div>
            
            <button 
              onClick={runAudit}
              disabled={auditLoading}
              className="mt-6 w-full bg-white hover:bg-zinc-100 transition-colors text-zinc-900 font-semibold py-3.5 rounded-2xl flex items-center justify-center gap-2 disabled:opacity-70"
            >
              <Plus className="w-4 h-4" />
              {auditLoading ? "AUDITING..." : "NEW AI AUDIT"}
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 overflow-auto bg-zinc-950 p-8">
          {error && (
            <div className="bg-red-500/10 border border-red-500 text-red-400 px-5 py-3 rounded-2xl mb-6 flex items-center gap-3">
              <AlertTriangle className="w-5 h-5" />
              {error}
              <button onClick={() => setError(null)} className="ml-auto text-xs underline">dismiss</button>
            </div>
          )}

          {/* DASHBOARD */}
          {screen === "dashboard" && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <div className="flex justify-between items-end mb-8">
                <div>
                  <div className="uppercase tracking-[2px] text-xs text-blue-400 mb-1">OVERVIEW</div>
                  <h2 className="text-5xl font-semibold tracking-tighter">Call Quality Center</h2>
                </div>
                <div className="text-right">
                  <div className="text-xs text-zinc-500">UPDATED JUST NOW</div>
                </div>
              </div>

              <div className="grid grid-cols-12 gap-5">
                {/* KPI Cards */}
                <div className="col-span-12 lg:col-span-3">
                  <div className="bg-zinc-900 rounded-3xl p-7 h-full border border-zinc-800">
                    <div className="flex justify-between">
                      <div>
                        <div className="text-emerald-400 text-sm font-medium tracking-widest">AVERAGE SCORE</div>
                        <div className="text-[52px] font-semibold tabular-nums mt-1 leading-none">{avgScore}<span className="text-4xl align-super text-zinc-500">%</span></div>
                      </div>
                      <Award className="w-12 h-12 text-emerald-500/70" />
                    </div>
                    <div className="mt-6 text-xs flex items-center gap-2 text-emerald-500">
                      <span className="inline-block w-2 h-2 bg-current rounded-full"></span> 4.2% from last week
                    </div>
                  </div>
                </div>

                <div className="col-span-12 lg:col-span-3">
                  <div className="bg-zinc-900 rounded-3xl p-7 h-full border border-zinc-800">
                    <div className="flex justify-between">
                      <div>
                        <div className="text-amber-400 text-sm font-medium tracking-widest">HIGH RISK CALLS</div>
                        <div className="text-[52px] font-semibold tabular-nums mt-1 leading-none">{highRiskCount}</div>
                      </div>
                      <AlertTriangle className="w-12 h-12 text-amber-500/70" />
                    </div>
                    <div className="mt-8 h-2 bg-zinc-800 rounded-full">
                      <div className="bg-red-500 h-2 rounded-full w-1/3"></div>
                    </div>
                  </div>
                </div>

                <div className="col-span-12 lg:col-span-3">
                  <div className="bg-zinc-900 rounded-3xl p-7 h-full border border-zinc-800 flex flex-col">
                    <div className="text-sm font-medium tracking-widest text-zinc-400">AGENTS MONITORED</div>
                    <div className="flex-1 flex items-end">
                      <div className="text-[52px] font-semibold tabular-nums">{agents.length}</div>
                    </div>
                    <Users className="w-9 h-9 text-zinc-400 self-end" />
                  </div>
                </div>

                <div className="col-span-12 lg:col-span-3">
                  <div className="bg-zinc-900 rounded-3xl p-7 h-full border border-zinc-800 flex flex-col">
                    <div className="text-sm font-medium tracking-widest text-zinc-400">TOTAL AUDITS</div>
                    <div className="flex-1 flex items-end">
                      <div className="text-[52px] font-semibold tabular-nums">{calls.length}</div>
                    </div>
                    <div className="text-xs text-zinc-500">THIS QUARTER</div>
                  </div>
                </div>

                {/* Risk Distribution */}
                <div className="col-span-12 lg:col-span-5 bg-zinc-900 rounded-3xl p-7 border border-zinc-800">
                  <div className="flex items-center justify-between mb-6">
                    <div className="font-medium">Risk Distribution</div>
                    <div className="text-xs px-4 py-1 bg-zinc-800 rounded-full">LAST 30 DAYS</div>
                  </div>
                  <div className="h-80 flex items-center justify-center">
                    <ResponsiveContainer width="100%" height={280}>
                      <PieChart>
                        <Pie
                          data={pieData.length > 0 ? pieData : [{name: 'No Data', value: 1, color: '#3b82f6'}]}
                          cx="50%"
                          cy="48%"
                          innerRadius={88}
                          outerRadius={120}
                          dataKey="value"
                        >
                          {pieData.length > 0 ? pieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          )) : <Cell fill="#3b82f6" />}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex justify-center gap-6 text-sm mt-2">
                    {pieData.map((entry, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{backgroundColor: entry.color}}></div>
                        <span>{entry.name}</span>
                        <span className="font-mono text-xs text-zinc-400">({entry.value})</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recent Calls */}
                <div className="col-span-12 lg:col-span-7 bg-zinc-900 rounded-3xl p-7 border border-zinc-800">
                  <div className="flex items-center justify-between mb-6">
                    <div className="font-medium">Recent Audits</div>
                    <button 
                      onClick={() => setScreen("calls")} 
                      className="text-xs flex items-center gap-1 text-blue-400 hover:text-blue-300"
                    >
                      VIEW ALL <span className="text-lg leading-none">→</span>
                    </button>
                  </div>
                  
                  <div className="space-y-3">
                    {calls.slice(0, 5).map((call, index) => (
                      <motion.div 
                        key={call.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.03 }}
                        onClick={() => {
                          setSelectedCall(call);
                          setScreen("details");
                        }}
                        className="flex items-center justify-between bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 px-5 py-4 rounded-2xl cursor-pointer group"
                      >
                        <div className="flex items-center gap-4">
                          <div className="text-xl font-mono text-zinc-400 w-6">{String(index+1).padStart(2, '0')}</div>
                          <div>
                            <div className="font-medium">{call.agent}</div>
                            <div className="text-xs text-zinc-500">{call.date}</div>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-6">
                          <div className={`px-4 py-0.5 text-xs font-medium rounded-full border ${RISK_COLORS[call.risk] || ''}`}>
                            {call.risk}
                          </div>
                          <div className="text-right">
                            <div className="font-mono text-3xl font-semibold text-white tabular-nums leading-none">{call.score}</div>
                            <div className="text-[10px] text-zinc-500 -mt-1">SCORE</div>
                          </div>
                          <button 
                            onClick={(e) => { e.stopPropagation(); deleteCall(call.id); }}
                            className="opacity-0 group-hover:opacity-100 text-zinc-500 hover:text-red-400 p-2 transition-all"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </motion.div>
                    ))}
                    
                    {calls.length === 0 && (
                      <div className="text-center py-12 text-zinc-500">
                        No audits yet. Run an AI audit to begin.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* AUDIT CENTER */}
          {screen === "audit" && (
            <div className="max-w-md mx-auto pt-12">
              <div className="bg-zinc-900 rounded-3xl p-10 border border-zinc-800">
                <div className="mx-auto w-20 h-20 bg-blue-500/10 rounded-2xl flex items-center justify-center mb-8">
                  <Play className="w-10 h-10 text-blue-400" />
                </div>
                
                <h2 className="text-center text-4xl font-semibold tracking-tight mb-3">AI Call Auditor</h2>
                <p className="text-center text-zinc-400 mb-10">Upload a call recording or simulate a new audit.<br/>Our AI will analyze tone, compliance, and effectiveness.</p>
                
                <div 
                  onClick={runAudit} 
                  className="cursor-pointer border border-dashed border-zinc-700 hover:border-blue-500 transition-colors rounded-3xl h-64 flex flex-col items-center justify-center gap-4 mb-8"
                >
                  <div className="text-blue-400">
                    <Plus className="w-8 h-8" />
                  </div>
                  <div>
                    <div className="font-medium">Click to simulate new audit</div>
                    <div className="text-xs text-center text-zinc-500">or drop audio file here</div>
                  </div>
                </div>
                
                <button 
                  onClick={runAudit}
                  disabled={auditLoading}
                  className="w-full py-4 bg-white text-zinc-950 rounded-2xl font-semibold flex items-center justify-center gap-2 hover:bg-zinc-100 disabled:bg-zinc-700"
                >
                  {auditLoading ? (
                    <>PROCESSING WITH AI...</>
                  ) : (
                    <>RUN AI ANALYSIS <span className="text-xs opacity-60">→</span></>
                  )}
                </button>
                
                <div className="text-center text-[10px] text-zinc-500 mt-8">SUPPORTED: .mp3, .wav, .m4a</div>
              </div>
            </div>
          )}

          {/* CALLS LIST */}
          {screen === "calls" && (
            <div>
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h2 className="text-4xl font-semibold tracking-tighter">Call History</h2>
                  <p className="text-zinc-400">All quality audits • {calls.length} total</p>
                </div>
                <button 
                  onClick={runAudit} 
                  className="px-6 py-3 bg-white text-black rounded-2xl flex items-center gap-2 text-sm font-medium hover:bg-zinc-200"
                >
                  <Plus className="w-4 h-4" /> NEW AUDIT
                </button>
              </div>
              
              <div className="grid grid-cols-1 gap-3">
                {loading ? (
                  <div className="h-64 flex items-center justify-center text-zinc-400">Loading audits...</div>
                ) : calls.length === 0 ? (
                  <div>No calls found</div>
                ) : (
                  calls.map((call) => {
                    const strengthsList = getParsedList(call.strengths);
                    return (
                      <div 
                        key={call.id}
                        onClick={() => {
                          setSelectedCall(call);
                          setScreen("details");
                        }}
                        className="bg-zinc-900 border border-zinc-800 hover:border-zinc-700 px-8 py-6 rounded-3xl flex items-center cursor-pointer group"
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-4">
                            <div className="font-mono text-sm bg-zinc-800 px-3 py-1 rounded-lg text-zinc-400">{call.date}</div>
                            <div className="font-medium text-lg">{call.agent}</div>
                          </div>
                          <div className="mt-4 flex gap-2">
                            {strengthsList.slice(0, 2).map((s, i) => (
                              <div key={i} className="text-xs bg-zinc-950 px-3 py-1 rounded-lg text-zinc-400">{s}</div>
                            ))}
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-8">
                          <div>
                            <div className="text-xs text-right text-zinc-400 mb-px">SCORE</div>
                            <div className="font-mono text-6xl font-semibold text-white tabular-nums tracking-tighter leading-none">{call.score}</div>
                          </div>
                          
                          <div className={`px-5 py-2 text-sm font-semibold rounded-2xl border ${RISK_COLORS[call.risk]}`}>
                            {call.risk.toUpperCase()}
                          </div>
                          
                          <button
                            onClick={(e) => { e.stopPropagation(); deleteCall(call.id); }}
                            className="text-zinc-600 group-hover:text-red-400 p-3 -mr-3"
                          >
                            <Trash2 size={19} />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* DETAILS VIEW */}
          {screen === "details" && selectedCall && (
            <div className="max-w-4xl mx-auto">
              <button 
                onClick={() => { setScreen("calls"); setSelectedCall(null); }}
                className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white mb-8"
              >
                <ArrowLeft className="w-4 h-4" /> BACK TO CALLS
              </button>
              
              <div className="flex gap-6">
                <div className="flex-1">
                  <div className="flex justify-between items-start mb-8">
                    <div>
                      <div className="text-emerald-400 text-sm mb-1 font-mono">AUDIT COMPLETE</div>
                      <h2 className="text-5xl font-semibold tracking-tighter">{selectedCall.agent}</h2>
                      <div className="text-zinc-500">{selectedCall.date}</div>
                    </div>
                    
                    <div className="text-right">
                      <div className="text-8xl font-bold text-white tabular-nums tracking-[-4px] leading-none">{selectedCall.score}</div>
                      <div className="-mt-3 text-sm text-zinc-400">OVERALL SCORE</div>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-5">
                    <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-8">
                      <div className="uppercase text-xs tracking-widest mb-4 text-emerald-400">STRENGTHS</div>
                      <ul className="space-y-4">
                        {getParsedList(selectedCall.strengths).map((item, index) => (
                          <li key={index} className="flex gap-3">
                            <div className="text-emerald-400 mt-1">✔︎</div>
                            <div>{item}</div>
                          </li>
                        ))}
                      </ul>
                    </div>
                    
                    <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-8">
                      <div className="uppercase text-xs tracking-widest mb-4 text-rose-400">IMPROVEMENTS</div>
                      <ul className="space-y-4">
                        {getParsedList(selectedCall.improvements).map((item, index) => (
                          <li key={index} className="flex gap-3">
                            <div className="text-rose-400 mt-1">⚑</div>
                            <div>{item}</div>
                          </li>
                        ))}
                        {getParsedList(selectedCall.improvements).length === 0 && <li className="opacity-40">No improvements identified.</li>}
                      </ul>
                    </div>
                  </div>
                  
                  <div className="mt-5 bg-zinc-900 border border-zinc-800 rounded-3xl p-8">
                    <div className="uppercase text-xs tracking-widest mb-6 text-sky-400">COACHING TIPS</div>
                    <div className="space-y-6">
                      {getParsedList(selectedCall.coaching).map((tip, index) => (
                        <div key={index} className="flex gap-4">
                          <div className="font-mono text-xs w-6 h-6 flex items-center justify-center border border-sky-900 text-sky-400 rounded">0{index+1}</div>
                          <div className="text-zinc-200">{tip}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                
                <div className="w-96 bg-zinc-900 border border-zinc-800 rounded-3xl p-8 self-start sticky top-8">
                  <div className="mb-8">
                    <div className="flex justify-between mb-2">
                      <div className="text-sm text-zinc-400">PROFESSIONALISM</div>
                      <div className="font-mono text-xl">{selectedCall.professionalism}</div>
                    </div>
                    <div className="h-px bg-zinc-700 my-3"></div>
                    <div className="flex justify-between text-xs">
                      <div>CONVERSATION RISK</div>
                      <div className={`font-semibold ${selectedCall.risk === 'High' ? 'text-red-400' : selectedCall.risk === 'Medium' ? 'text-amber-400' : 'text-emerald-400' }`}>{selectedCall.risk}</div>
                    </div>
                  </div>
                  
                  <div 
                    onClick={() => copyToClipboard(generateEmail(selectedCall))}
                    className="cursor-pointer bg-zinc-950 hover:bg-zinc-900 border border-zinc-700 rounded-2xl p-6 group"
                  >
                    <div className="flex justify-between items-center mb-4">
                      <div className="font-medium text-sm">EMAIL SUMMARY</div>
                      <Copy className="w-4 h-4 text-zinc-400 group-active:scale-90 transition" />
                    </div>
                    <div className="text-xs leading-relaxed text-zinc-400 font-mono whitespace-pre-line h-64 overflow-hidden">
                      {generateEmail(selectedCall).slice(0, 240)}...
                    </div>
                    <div className="text-center text-blue-400 text-xs mt-6 tracking-widest">CLICK TO COPY TO CLIPBOARD</div>
                  </div>
                  
                  {copied && (
                    <div className="mt-3 text-center text-emerald-400 text-xs">✓ COPIED TO CLIPBOARD</div>
                  )}
                  
                  <button 
                    onClick={() => deleteCall(selectedCall.id)}
                    className="mt-8 w-full py-3.5 text-xs border border-red-900/70 text-red-400 hover:bg-red-950/30 rounded-2xl transition-colors flex items-center justify-center gap-2"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> DELETE THIS AUDIT
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* COACHING */}
          {screen === "coaching" && (
            <div>
              <h2 className="text-4xl font-semibold tracking-tight mb-2">Team Coaching Center</h2>
              <p className="text-zinc-400 mb-8">Personalized recommendations based on recent audits</p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {calls.slice(0, 6).map(call => {
                  const improvements = getParsedList(call.improvements);
                  const coachings = getParsedList(call.coaching);
                  
                  return (
                    <div key={call.id} className="bg-zinc-900 border border-zinc-800 p-8 rounded-3xl">
                      <div className="flex items-center justify-between mb-6">
                        <div className="font-medium">{call.agent}</div>
                        <div className="font-mono text-sm bg-zinc-800 px-3 py-1 rounded-lg">{call.score}%</div>
                      </div>
                      
                      {improvements.length > 0 && (
                        <div className="mb-8">
                          <div className="text-xs uppercase text-rose-400 tracking-widest mb-3">KEY ISSUE</div>
                          <div className="text-zinc-200">{improvements[0]}</div>
                        </div>
                      )}
                      
                      {coachings.length > 0 && (
                        <>
                          <div className="text-xs uppercase text-sky-400 tracking-widest mb-3">RECOMMENDED ACTION</div>
                          <div className="text-zinc-300 leading-snug">{coachings[0]}</div>
                        </>
                      )}
                      
                      <button 
                        onClick={() => {setSelectedCall(call); setScreen("details");}}
                        className="mt-8 text-xs border border-white/10 hover:bg-white/5 px-5 py-3 rounded-2xl transition"
                      >
                        VIEW FULL REPORT →
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ANALYTICS */}
          {screen === "analytics" && (
            <div>
              <div className="mb-8">
                <h2 className="text-4xl font-semibold tracking-tighter">Performance Trends</h2>
                <p className="text-zinc-400">Score history by agent</p>
              </div>
              
              {agents.length === 0 && <div className="p-12 text-center text-zinc-500">No data to analyze yet.</div>}
              
              {agents.map((agent, idx) => {
                const trendData = agentTrends(agent);
                return (
                  <div key={agent} className="mb-16 bg-zinc-900 border border-zinc-800 rounded-3xl p-9">
                    <div className="flex items-center gap-3 mb-8">
                      <div className="w-8 h-8 bg-white/5 text-white rounded-2xl flex items-center justify-center text-sm font-mono">A{idx+1}</div>
                      <div>
                        <div className="font-semibold">{agent}</div>
                        <div className="text-xs text-zinc-500">Average: {Math.round(trendData.reduce((sum, d) => sum + d.score, 0) / (trendData.length || 1))}%</div>
                      </div>
                    </div>
                    
                    <div className="h-80">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={trendData}>
                          <XAxis dataKey="name" stroke="#3f3f46" />
                          <YAxis domain={[60, 100]} stroke="#3f3f46" />
                          <Tooltip 
                            contentStyle={{ 
                              backgroundColor: '#18181b', 
                              border: 'none', 
                              borderRadius: '8px',
                              color: '#a1a1aa'
                            }} 
                          />
                          <Line 
                            type="natural" 
                            dataKey="score" 
                            stroke="#22d3ee" 
                            strokeWidth={3} 
                            dot={{ fill: '#67e8f9', r: 4, strokeWidth: 2, stroke: '#18181b' }} 
                            activeDot={{ r: 6 }}
                          />
                          <Line 
                            type="natural" 
                            dataKey="prof" 
                            stroke="#a3a3a3" 
                            strokeWidth={2} 
                            strokeDasharray="3 2"
                            dot={false}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="flex justify-between text-xs text-zinc-500 mt-2">
                      <div>SCORE</div>
                      <div className="text-zinc-400">PROFESSIONALISM (GREY DASHED)</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;

