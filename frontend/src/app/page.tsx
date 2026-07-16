'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  LayoutDashboard, 
  Sprout, 
  Handshake, 
  TrendingUp, 
  TrendingDown,
  Minus,
  UploadCloud, 
  Search,
  Bell,
  Settings,
  Leaf,
  DollarSign,
  Users,
  Activity,
  Globe,
  AlertCircle,
  ArrowUpRight,
  ArrowDownRight,
  UserCheck,
  Award,
  Zap,
  MessageSquare,
  Bot,
  Mic,
  MicOff,
  CheckCircle,
  X
} from 'lucide-react';

const API_BASE_URL = 'http://localhost:5000/api';

// Type for Web Speech API
declare global {
  interface Window {
    webkitSpeechRecognition: any;
    SpeechRecognition: any;
  }
}

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState('Dashboard');
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  
  const [marketTrends, setMarketTrends] = useState<any[]>([]);
  const [isLoadingTrends, setIsLoadingTrends] = useState(true);
  
  const [matchmakingQueue, setMatchmakingQueue] = useState<any[]>([]);
  const [isLoadingCrops, setIsLoadingCrops] = useState(true);

  const [marketInsight, setMarketInsight] = useState<any>(null);
  const [isLoadingInsight, setIsLoadingInsight] = useState(true);

  const [activeMatches, setActiveMatches] = useState<Record<string, any[]>>({});
  const [isMatching, setIsMatching] = useState<Record<string, boolean>>({});

  const [bidAmounts, setBidAmounts] = useState<Record<string, string>>({});
  const [isNegotiating, setIsNegotiating] = useState<Record<string, boolean>>({});
  const [negotiationResponses, setNegotiationResponses] = useState<Record<string, any>>({});

  // ── AgriVoice State ──
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  const [showVoiceModal, setShowVoiceModal] = useState(false);
  const [voiceForm, setVoiceForm] = useState<{ crop_name: string | null; quantity: number | null; expected_price: number | null }>({ crop_name: null, quantity: null, expected_price: null });
  const recognitionRef = useRef<any>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSpeechError = useCallback((event: any) => {
    const errorCode = event?.error ?? 'unknown';

    if (errorCode === 'aborted') {
      setVoiceTranscript('');
    } else if (errorCode === 'audio-capture' || errorCode === 'not-allowed') {
      setVoiceTranscript('Microphone access was denied or unavailable. Please allow microphone access and try again.');
    } else {
      setVoiceTranscript('Voice input is unavailable right now. Please try again.');
    }

    setIsListening(false);
  }, []);

  useEffect(() => {
    // Check browser speech support
    const SpeechAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechAPI) {
      setVoiceSupported(true);
      const recognition = new SpeechAPI();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onresult = async (event: any) => {
        const transcript = event.results[0][0].transcript;
        setVoiceTranscript(transcript);
        setIsListening(false);
        await parseVoiceTranscript(transcript);
      };

      recognition.onerror = handleSpeechError;

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }

    // Fetch live market trends
    const fetchTrends = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/market-trends`);
        if (response.ok) {
          const data = await response.json();
          if (data.success && data.trends) setMarketTrends(data.trends);
        }
      } catch (error) {
        console.error("Failed to fetch market trends", error);
      } finally {
        setIsLoadingTrends(false);
      }
    };
    
    const fetchCrops = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/crops`);
        if (response.ok) {
          const data = await response.json();
          if (data.success && data.crops) {
             const mappedCrops = data.crops.map((c: any) => ({
                id: c.id, crop: c.crop_type, quantity: c.quantity || '500 kg',
                grade: c.grade || 'A', suggestedPrice: `$${c.suggested_price || 0}/kg`,
                status: c.status || 'Pending Matchmaking',
                statusColor: c.status?.includes('Match') ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50' : 'bg-amber-500/20 text-amber-400 border-amber-500/50',
             }));
             setMatchmakingQueue(mappedCrops);
          }
        }
      } catch (error) {
        console.error("Failed to fetch crops", error);
      } finally {
        setIsLoadingCrops(false);
      }
    };

    const fetchInsight = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/market-insights`);
        if (response.ok) {
           const data = await response.json();
           if (data.success && data.insight) setMarketInsight(data.insight);
        }
      } catch (error) {
        console.error("Failed to fetch insight", error);
      } finally {
        setIsLoadingInsight(false);
      }
    };

    fetchTrends();
    fetchCrops();
    fetchInsight();
  }, []);

  const parseVoiceTranscript = async (transcript: string) => {
    setIsParsing(true);
    try {
      const response = await fetch(`${API_BASE_URL}/parse-voice`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript })
      });
      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data) {
          setVoiceForm(data.data);
          setShowVoiceModal(true);
        }
      }
    } catch (error) {
      console.error("Voice parse failed:", error);
      alert("Could not connect to backend. Ensure server is running.");
    } finally {
      setIsParsing(false);
    }
  };

  const toggleListening = () => {
    if (!recognitionRef.current) {
      setVoiceTranscript('Voice input is not supported in this browser.');
      setIsListening(false);
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      setVoiceTranscript('');
      setIsListening(true);
      try {
        recognitionRef.current.start();
      } catch {
        handleSpeechError({ error: 'audio-capture' });
      }
    }
  };

  const handleVoiceConfirm = () => {
    // Add to the in-memory local queue as a new crop entry
    const newCrop = {
      id: `#CR-V${Math.floor(Math.random() * 10000)}`,
      crop: voiceForm.crop_name || 'Voice Crop',
      quantity: voiceForm.quantity ? `${voiceForm.quantity} kg` : '500 kg',
      grade: 'A',
      suggestedPrice: voiceForm.expected_price ? `$${voiceForm.expected_price}/kg` : 'TBD',
      status: 'Pending Matchmaking',
      statusColor: 'bg-amber-500/20 text-amber-400 border-amber-500/50',
      isLoading: false
    };
    setMatchmakingQueue(prev => [newCrop, ...prev]);
    setShowVoiceModal(false);
    setVoiceTranscript('');
    setVoiceForm({ crop_name: null, quantity: null, expected_price: null });
    setActiveTab('Active Deals');
  };

  const handleFileUpload = async (file: File) => {
    if (!file) return;
    setIsUploading(true);
    const tempId = `temp-${Date.now()}`;
    setMatchmakingQueue(prev => [{
      id: tempId, crop: 'Analyzing Image...', quantity: '---',
      grade: '...', suggestedPrice: '---', status: 'OpenAI Vision Active',
      statusColor: 'bg-purple-500/20 text-purple-400 border-purple-500/50', isLoading: true
    }, ...prev]);

    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64String = reader.result as string;
        const response = await fetch(`${API_BASE_URL}/upload-crop`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageBase64: base64String })
        });
        if (response.ok) {
          const data = await response.json();
          if (data.success && data.analysis) {
            setMatchmakingQueue(prev => prev.map(item => {
              if (item.id === tempId) {
                return {
                  id: data.dbRecord?.id || `#CR-${Math.floor(Math.random() * 10000)}`,
                  crop: data.dbRecord?.crop_type || data.analysis.cropType,
                  quantity: data.dbRecord?.quantity || '500 kg',
                  grade: data.dbRecord?.grade || data.analysis.grade || 'A',
                  suggestedPrice: `$${data.dbRecord?.suggested_price || data.analysis.suggestedPrice}/kg`,
                  status: data.dbRecord?.status || 'Pending Matchmaking',
                  statusColor: 'bg-amber-500/20 text-amber-400 border-amber-500/50',
                  isLoading: false
                };
              }
              return item;
            }));
            setActiveTab('Active Deals');
          }
        } else { throw new Error("API Error"); }
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error("Upload failed", error);
      setMatchmakingQueue(prev => prev.filter(item => item.id !== tempId));
      alert("AI failed to recognize crop. Please upload a clear image.");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleMatchBuyers = async (cropId: string, cropType: string) => {
    setIsMatching(prev => ({ ...prev, [cropId]: true }));
    try {
      const response = await fetch(`${API_BASE_URL}/ai-matchmaking`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cropId, cropType })
      });
      if (response.ok) {
        const data = await response.json();
        if (data.success && data.matches) {
          setActiveMatches(prev => ({ ...prev, [cropId]: data.matches }));
          setMatchmakingQueue(prev => prev.map(item =>
            item.id === cropId ? { ...item, status: 'Matched (2 Bids)', statusColor: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50' } : item
          ));
        }
      }
    } catch (error) {
      console.error("Matchmaking failed", error);
    } finally {
      setIsMatching(prev => ({ ...prev, [cropId]: false }));
    }
  };

  const handleNegotiate = async (cropId: string, grade: string) => {
    const bid = parseFloat(bidAmounts[cropId]);
    if (isNaN(bid) || bid <= 0) return alert("Please enter a valid bid amount.");
    setIsNegotiating(prev => ({ ...prev, [cropId]: true }));
    setNegotiationResponses(prev => ({ ...prev, [cropId]: null }));
    try {
      const response = await fetch(`${API_BASE_URL}/negotiate`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ crop_id: cropId, buyer_bid: bid, crop_grade: grade })
      });
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setNegotiationResponses(prev => ({ ...prev, [cropId]: { status: data.status, message: data.ai_message, counter: data.suggested_counter_price } }));
        }
      }
    } catch (error) {
      console.error("Negotiation failed", error);
    } finally {
      setIsNegotiating(prev => ({ ...prev, [cropId]: false }));
    }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) handleFileUpload(e.dataTransfer.files[0]);
  };

  const getGradeColor = (grade: string) => {
    if (grade === 'A') return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50';
    if (grade === 'B') return 'bg-amber-500/20 text-amber-400 border-amber-500/50';
    if (grade === 'C') return 'bg-red-500/20 text-red-400 border-red-500/50';
    return 'bg-slate-500/20 text-slate-400 border-slate-500/50';
  };

  const stats = [
    { label: 'Total Crops Listed', value: '2,405 kg', icon: Leaf, color: 'text-emerald-400' },
    { label: 'AI Estimated Value', value: '$8,240.50', icon: DollarSign, color: 'text-blue-400' },
    { label: 'Active Buyers', value: '142', icon: Users, color: 'text-purple-400' },
  ];

  const renderContent = () => {
    if (activeTab === 'AI Crop Vision') {
      return (
        <div className="max-w-3xl mx-auto w-full mt-10">
          <div className="glass rounded-2xl border border-border p-8 flex flex-col">
            <div className="mb-6 text-center">
              <h3 className="text-2xl font-bold flex items-center justify-center text-primary-neon mb-2"><Sprout className="h-8 w-8 mr-3" />Advanced AI Crop Vision</h3>
              <p className="text-slate-400">Upload a photo of your harvest. Our OpenAI model will detect the crop, analyze quality, assign a grade (A/B/C), and estimate a fair market price.</p>
            </div>
            <input type="file" ref={fileInputRef} onChange={(e) => e.target.files && handleFileUpload(e.target.files[0])} className="hidden" accept="image/*" />
            <div className={`border-2 border-dashed rounded-2xl flex flex-col items-center justify-center p-16 transition-all cursor-pointer ${isDragging ? 'border-primary-neon bg-primary/5' : 'border-slate-700 hover:border-slate-500'} ${isUploading ? 'opacity-50 pointer-events-none' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }} onDragLeave={() => setIsDragging(false)} onDrop={onDrop}
              onClick={() => !isUploading && fileInputRef.current?.click()}>
              <div className="h-20 w-20 bg-slate-800 rounded-full flex items-center justify-center mb-6 shadow-lg">
                {isUploading ? <Activity className="h-10 w-10 text-primary-neon animate-spin" /> : <UploadCloud className="h-10 w-10 text-primary-neon" />}
              </div>
              <h4 className="text-xl font-medium text-center mb-2">{isUploading ? 'Analyzing with OpenAI Vision...' : 'Drag & drop high-res crop images'}</h4>
              <p className="text-sm text-slate-500 text-center mb-8">Supports JPG, PNG (Max 10MB)</p>
              <button onClick={(e) => { e.stopPropagation(); if(!isUploading) fileInputRef.current?.click(); }} disabled={isUploading}
                className="bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white px-8 py-3 rounded-xl font-bold transition-all disabled:opacity-50">
                {isUploading ? 'Processing...' : 'Browse Local Files'}
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (activeTab === 'Market Trends') {
      return (
        <div className="glass rounded-2xl border border-border p-6 mt-4">
          <div className="mb-8"><h3 className="text-2xl font-bold flex items-center"><Globe className="h-6 w-6 mr-3 text-primary-neon" />Live Market Trends (Bangladesh)</h3><p className="text-slate-400 mt-2">Clean, structured real-time market data verified by AgriAgent.</p></div>
          {isLoadingTrends ? (
            <div className="flex flex-col items-center justify-center p-16 space-y-4 text-slate-400"><Activity className="h-8 w-8 animate-spin text-primary-neon" /><span>Analyzing market data...</span></div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {marketTrends.map((trend, idx) => (
                <div key={idx} className="p-6 rounded-xl border border-border bg-slate-800/30 flex flex-col justify-between">
                  <div><h4 className="font-bold text-slate-200 text-lg mb-1">{trend.crop}</h4><p className="text-3xl font-bold text-white mb-4">{trend.price}</p></div>
                  <div className="flex items-center justify-between border-t border-border/50 pt-4">
                    <div className="flex items-center"><span className="text-sm text-slate-400 mr-2">Demand:</span><span className="text-sm font-medium text-slate-200">{trend.demand}</span></div>
                    <div className={`flex items-center px-2 py-1 rounded-lg text-sm font-bold ${trend.isUp ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                      {trend.isUp ? <ArrowUpRight className="h-4 w-4 mr-1" /> : <ArrowDownRight className="h-4 w-4 mr-1" />}{trend.trend}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (activeTab === 'Active Deals') {
      return (
        <div className="glass rounded-2xl border border-border p-6 mt-4">
          <div className="mb-6">
            <h3 className="text-2xl font-bold flex items-center mb-2"><Handshake className="h-6 w-6 mr-3 text-primary-neon" />Active Deals & Matchmaking</h3>
            <p className="text-slate-400">Match your AI-graded crops with the highest paying local buyers instantly.</p>
          </div>
          {renderMatchmakingQueue(true, true)}
        </div>
      );
    }

    // Default Dashboard
    return (
      <>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {stats.map((stat, idx) => (
            <div key={idx} className="glass p-6 rounded-2xl border border-border hover:border-slate-700 transition-all group">
              <div className="flex items-center justify-between mb-4">
                <div className={`p-3 rounded-xl bg-slate-800/50 ${stat.color} group-hover:scale-110 transition-transform`}><stat.icon className="h-6 w-6" /></div>
                <TrendingUp className="h-4 w-4 text-emerald-500/70" />
              </div>
              <p className="text-slate-400 text-sm font-medium">{stat.label}</p>
              <h3 className="text-2xl font-bold mt-1 tracking-tight">{stat.value}</h3>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
          {/* AI Market Predictor */}
          <div className="xl:col-span-1 glass rounded-2xl border border-border p-6 flex flex-col relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl group-hover:bg-primary/20 transition-all"></div>
            <div className="mb-6 relative z-10">
              <h3 className="text-lg font-bold flex items-center"><Zap className="h-5 w-5 mr-2 text-primary-neon" />AI Market Predictor</h3>
              <p className="text-sm text-slate-400 mt-1">7-Day Local Price Forecast</p>
            </div>
            {isLoadingInsight ? (
              <div className="flex-1 flex flex-col items-center justify-center space-y-3 relative z-10"><Activity className="h-6 w-6 animate-spin text-primary-neon" /><span className="text-sm text-slate-400">Analyzing local history...</span></div>
            ) : marketInsight ? (
              <div className="flex-1 flex flex-col relative z-10">
                <div className="flex items-center justify-between mb-6">
                  <div><p className="text-xs text-slate-400 font-medium uppercase tracking-wider mb-1">Target Crop</p><p className="text-xl font-bold text-slate-100">{marketInsight.crop}</p></div>
                  <div className="flex flex-col items-end">
                    {marketInsight.trend.toLowerCase() === 'up' ? <TrendingUp className="h-8 w-8 text-emerald-400 mb-1" /> : marketInsight.trend.toLowerCase() === 'down' ? <TrendingDown className="h-8 w-8 text-red-400 mb-1" /> : <Minus className="h-8 w-8 text-slate-400 mb-1" />}
                    <span className={`text-sm font-bold ${marketInsight.trend.toLowerCase() === 'up' ? 'text-emerald-400' : marketInsight.trend.toLowerCase() === 'down' ? 'text-red-400' : 'text-slate-400'}`}>{marketInsight.predicted_price_change} ({marketInsight.trend})</span>
                  </div>
                </div>
                <div className="mt-auto bg-slate-900/60 p-4 rounded-xl border border-border/50">
                  <p className="text-xs text-primary-neon font-bold uppercase tracking-wider mb-2 flex items-center"><Sprout className="h-3 w-3 mr-1" /> AI Action Advice</p>
                  <p className="text-sm text-slate-300 leading-relaxed italic">"{marketInsight.ai_advice}"</p>
                </div>
              </div>
            ) : <div className="flex-1 flex items-center justify-center relative z-10"><p className="text-sm text-slate-500">No prediction available.</p></div>}
          </div>

          {/* Matchmaking Queue Mini */}
          <div className="xl:col-span-2 glass rounded-2xl border border-border p-6 flex flex-col">
            <div className="mb-6 flex justify-between items-center">
              <div><h3 className="text-lg font-bold">Recent Uploads & Matches</h3><p className="text-sm text-slate-400">Real-time status of your listed crops.</p></div>
              <button className="text-sm text-primary-neon hover:underline" onClick={() => setActiveTab('Active Deals')}>View Deals</button>
            </div>
            {renderMatchmakingQueue(false, false)}
          </div>
        </div>
      </>
    );
  };

  const renderMatchmakingQueue = (showAll: boolean, allowMatching: boolean) => {
    const items = showAll ? matchmakingQueue : matchmakingQueue.slice(0, 4);
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-border text-slate-400 text-sm">
              <th className="pb-3 font-medium w-1/3">Crop Info</th>
              <th className="pb-3 font-medium">Quality & Price</th>
              <th className="pb-3 font-medium">Match Status</th>
              {allowMatching && <th className="pb-3 font-medium text-right">Action</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/50">
            {isLoadingCrops ? (
              <tr><td colSpan={allowMatching ? 4 : 3} className="py-8 text-center text-slate-500"><Activity className="h-5 w-5 animate-spin mx-auto mb-2" />Loading your crops...</td></tr>
            ) : items.length > 0 ? (
              items.map((item) => (
                <React.Fragment key={item.id}>
                  <tr className="group hover:bg-slate-800/30 transition-colors">
                    <td className="py-4">
                      <div className="flex items-center space-x-3">
                        <div className={`h-10 w-10 rounded-lg bg-slate-800 flex items-center justify-center border border-border ${item.isLoading ? 'animate-pulse' : ''}`}><Leaf className="h-5 w-5 text-emerald-400" /></div>
                        <div><p className="font-medium text-slate-200">{item.crop}</p><p className="text-xs text-slate-500">{item.id} • {item.quantity}</p></div>
                      </div>
                    </td>
                    <td className="py-4">
                      <div className="flex items-center space-x-3">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-bold border ${getGradeColor(item.grade)}`}><Award className="h-3 w-3 mr-1" />Grade {item.grade}</span>
                        <p className="font-bold text-white">{item.suggestedPrice}</p>
                      </div>
                    </td>
                    <td className="py-4">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${item.statusColor || 'bg-slate-500/20 text-slate-400 border-slate-500/50'}`}>
                        {item.isLoading && <Activity className="h-3 w-3 mr-1.5 animate-spin" />}{item.status}
                      </span>
                    </td>
                    {allowMatching && (
                      <td className="py-4 text-right">
                        {item.status.includes('Pending') ? (
                          <button onClick={() => handleMatchBuyers(item.id, item.crop)} disabled={isMatching[item.id] || item.isLoading}
                            className="bg-primary/10 hover:bg-primary/20 text-primary-neon border border-primary/30 px-4 py-2 rounded-lg text-xs font-bold transition-colors disabled:opacity-50 flex items-center justify-end ml-auto">
                            {isMatching[item.id] ? <Activity className="h-3 w-3 animate-spin mr-2" /> : <Search className="h-3 w-3 mr-2" />}Find Buyers
                          </button>
                        ) : (
                          <button className="text-xs text-primary-neon hover:underline font-bold"
                            onClick={() => setActiveMatches(prev => ({ ...prev, [item.id]: prev[item.id]?.length > 0 ? [] : [{ name: "Fresh Foods Co.", bidPrice: 2.60, matchScore: 98 }, { name: "Local Organic Market", bidPrice: 2.45, matchScore: 85 }] }))}>
                            {activeMatches[item.id]?.length > 0 ? "Close Deal View" : "View Negotiation"}
                          </button>
                        )}
                      </td>
                    )}
                  </tr>

                  {/* Negotiation Expandable Section */}
                  {activeMatches[item.id] && activeMatches[item.id].length > 0 && (
                    <tr>
                      <td colSpan={4} className="pb-6 pt-2">
                        <div className="bg-slate-900/50 rounded-xl p-6 border border-slate-700/50 ml-12">
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <div>
                              <h5 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Top AI Matches</h5>
                              <div className="space-y-3">
                                {activeMatches[item.id].filter(m => m.matchScore).map((match: any, mIdx: number) => (
                                  <div key={mIdx} className="flex items-center justify-between bg-slate-800/40 p-3 rounded-lg border border-border/30">
                                    <div className="flex items-center space-x-3">
                                      <div className="bg-primary/10 p-2 rounded-full"><UserCheck className="h-4 w-4 text-primary-neon" /></div>
                                      <div><p className="text-sm font-bold text-slate-200">{match.name}</p><p className="text-xs text-emerald-400">Match Score: {match.matchScore}%</p></div>
                                    </div>
                                    <p className="text-sm font-bold text-white">${match.bidPrice}/kg</p>
                                  </div>
                                ))}
                              </div>
                            </div>
                            <div className="bg-slate-800/20 border border-border/50 rounded-xl p-4 flex flex-col">
                              <h5 className="text-xs font-bold text-primary-neon uppercase tracking-wider mb-4 flex items-center"><Bot className="h-4 w-4 mr-2" /> Agentic Smart Negotiator</h5>
                              <div className="flex space-x-2 mb-4">
                                <input type="number" placeholder="Enter your bid (BDT/kg)"
                                  className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-neon text-white"
                                  value={bidAmounts[item.id] || ''} onChange={(e) => setBidAmounts(prev => ({ ...prev, [item.id]: e.target.value }))} />
                                <button onClick={() => handleNegotiate(item.id, item.grade)} disabled={isNegotiating[item.id]}
                                  className="bg-primary-neon hover:bg-emerald-400 text-slate-900 px-4 py-2 rounded-lg text-sm font-bold transition-colors disabled:opacity-50 min-w-[100px] flex items-center justify-center">
                                  {isNegotiating[item.id] ? <Activity className="h-4 w-4 animate-spin" /> : 'Submit Bid'}
                                </button>
                              </div>
                              <div className="flex-1 min-h-[100px] bg-slate-900 rounded-lg border border-slate-800 p-4 flex flex-col justify-end">
                                {isNegotiating[item.id] ? (
                                  <div className="flex items-center space-x-3 text-slate-400"><Bot className="h-5 w-5 animate-bounce text-primary/60" /><p className="text-sm italic">Agent is analyzing market conditions...</p></div>
                                ) : negotiationResponses[item.id] ? (
                                  <div className={`flex items-start space-x-3 p-3 rounded-lg ${negotiationResponses[item.id].status === 'Accepted' ? 'bg-emerald-500/10 border border-emerald-500/20' : negotiationResponses[item.id].status === 'Rejected' ? 'bg-red-500/10 border border-red-500/20' : 'bg-amber-500/10 border border-amber-500/20'}`}>
                                    <Bot className={`h-5 w-5 mt-0.5 ${negotiationResponses[item.id].status === 'Accepted' ? 'text-emerald-400' : negotiationResponses[item.id].status === 'Rejected' ? 'text-red-400' : 'text-amber-400'}`} />
                                    <div>
                                      <p className={`text-xs font-bold uppercase tracking-wider mb-1 ${negotiationResponses[item.id].status === 'Accepted' ? 'text-emerald-400' : negotiationResponses[item.id].status === 'Rejected' ? 'text-red-400' : 'text-amber-400'}`}>{negotiationResponses[item.id].status}</p>
                                      <p className="text-sm text-slate-200 leading-relaxed">"{negotiationResponses[item.id].message}"</p>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="text-center text-slate-500 flex flex-col items-center justify-center h-full"><MessageSquare className="h-6 w-6 mb-2 opacity-50" /><p className="text-xs">Agent is waiting for your offer.</p></div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))
            ) : (
              <tr><td colSpan={allowMatching ? 4 : 3} className="py-8 text-center text-slate-500 text-sm"><AlertCircle className="h-5 w-5 mx-auto mb-2 text-slate-400" />No crops found. Upload an image or use AgriVoice to get started!</td></tr>
            )}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden font-sans">
      
      {/* Sidebar */}
      <aside className="w-64 border-r border-border glass flex flex-col justify-between hidden md:flex z-20">
        <div>
          <div className="h-20 flex items-center px-8 border-b border-border/50">
            <Sprout className="h-8 w-8 text-primary-neon mr-3" />
            <h1 className="text-xl font-bold tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-primary-neon to-emerald-600">AgriAgent</h1>
          </div>
          <nav className="p-4 space-y-2 mt-4">
            <SidebarItem icon={LayoutDashboard} label="Dashboard" active={activeTab === 'Dashboard'} onClick={() => setActiveTab('Dashboard')} />
            <SidebarItem icon={Sprout} label="AI Crop Vision" active={activeTab === 'AI Crop Vision'} onClick={() => setActiveTab('AI Crop Vision')} />
            <SidebarItem icon={Handshake} label="Active Deals" active={activeTab === 'Active Deals'} onClick={() => setActiveTab('Active Deals')} />
            <SidebarItem icon={TrendingUp} label="Market Trends" active={activeTab === 'Market Trends'} onClick={() => setActiveTab('Market Trends')} />
          </nav>
        </div>
        <div className="p-4 border-t border-border/50">
          <SidebarItem icon={Settings} label="Settings" active={activeTab === 'Settings'} onClick={() => setActiveTab('Settings')} />
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-y-auto relative">
        
        {/* Header */}
        <header className="h-20 glass border-b border-border px-8 flex items-center justify-between sticky top-0 z-10">
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input type="text" placeholder="Search markets..." className="w-full bg-card border border-border rounded-full py-2 pl-10 pr-4 text-sm focus:outline-none focus:ring-1 focus:ring-primary-neon transition-all placeholder:text-slate-500" />
          </div>
          <div className="flex items-center space-x-4">
            <button className="p-2 rounded-full hover:bg-slate-800 transition-colors relative" onClick={() => alert('No new notifications')}>
              <Bell className="h-5 w-5 text-slate-300" />
              <span className="absolute top-1 right-1 h-2 w-2 bg-red-500 rounded-full"></span>
            </button>
            <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-primary to-blue-500 p-[2px] cursor-pointer" onClick={() => alert('Profile settings')}>
              <div className="h-full w-full bg-background rounded-full flex items-center justify-center"><span className="text-xs font-bold">JD</span></div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <div className="p-8 max-w-7xl mx-auto w-full space-y-8 pb-32">
          {activeTab === 'Dashboard' && (
            <div className="flex justify-between items-end mb-4">
              <div><h2 className="text-3xl font-bold mb-1">Welcome back, John! 👋</h2><p className="text-slate-400">Here's what's happening in your digital market today.</p></div>
            </div>
          )}
          {renderContent()}
        </div>

        {/* ── AgriVoice FAB ── */}
        {voiceSupported && (
          <button
            onClick={toggleListening}
            disabled={isParsing}
            className={`fixed bottom-8 right-8 z-50 h-16 w-16 rounded-full flex items-center justify-center shadow-2xl transition-all duration-300 ${
              isListening
                ? 'bg-red-500 shadow-red-500/50 scale-110 animate-pulse'
                : isParsing
                ? 'bg-slate-700 cursor-wait'
                : 'bg-gradient-to-br from-primary-neon to-emerald-600 shadow-emerald-500/40 hover:scale-110'
            }`}
            title="AgriVoice: Speak to list your crop"
          >
            {isParsing ? <Activity className="h-7 w-7 text-white animate-spin" /> : isListening ? <MicOff className="h-7 w-7 text-white" /> : <Mic className="h-7 w-7 text-white" />}
          </button>
        )}

        {/* Listening indicator */}
        {isListening && (
          <div className="fixed bottom-28 right-6 z-50 glass border border-red-500/30 bg-red-500/10 rounded-2xl px-5 py-3 flex items-center space-x-3 animate-in fade-in slide-in-from-bottom-4 duration-300">
            <span className="h-2.5 w-2.5 bg-red-500 rounded-full animate-ping"></span>
            <p className="text-sm font-medium text-red-400">Listening... Speak now</p>
          </div>
        )}

        {/* Parsing indicator */}
        {isParsing && (
          <div className="fixed bottom-28 right-6 z-50 glass border border-primary/30 bg-primary/10 rounded-2xl px-5 py-3 flex items-center space-x-3 animate-in fade-in slide-in-from-bottom-4 duration-300">
            <Activity className="h-4 w-4 text-primary-neon animate-spin" />
            <p className="text-sm font-medium text-primary-neon">AI is parsing: "{voiceTranscript}"</p>
          </div>
        )}
      </main>

      {/* ── AgriVoice Autofill Modal ── */}
      {showVoiceModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="glass border border-border rounded-2xl p-8 w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-300">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-3">
                <div className="bg-primary/10 p-2 rounded-full"><Mic className="h-5 w-5 text-primary-neon" /></div>
                <div>
                  <h3 className="text-lg font-bold">AgriVoice Auto-Fill</h3>
                  <p className="text-xs text-slate-400">AI extracted from your speech</p>
                </div>
              </div>
              <button onClick={() => setShowVoiceModal(false)} className="p-2 rounded-full hover:bg-slate-800 transition-colors"><X className="h-5 w-5 text-slate-400" /></button>
            </div>

            {/* Transcript */}
            <div className="bg-slate-900/60 border border-slate-700/50 rounded-xl p-4 mb-6 italic text-sm text-slate-300">
              <p className="text-xs text-slate-500 mb-1 not-italic font-medium">You said:</p>
              "{voiceTranscript}"
            </div>

            {/* Extracted Form */}
            <div className="space-y-4 mb-6">
              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">Crop Name</label>
                <input type="text" value={voiceForm.crop_name || ''} onChange={(e) => setVoiceForm(prev => ({ ...prev, crop_name: e.target.value }))}
                  placeholder="e.g. Tomatoes" className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary-neon text-white transition-colors" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">Quantity (kg)</label>
                  <input type="number" value={voiceForm.quantity || ''} onChange={(e) => setVoiceForm(prev => ({ ...prev, quantity: parseFloat(e.target.value) }))}
                    placeholder="e.g. 500" className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary-neon text-white transition-colors" />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">Expected Price (BDT/kg)</label>
                  <input type="number" value={voiceForm.expected_price || ''} onChange={(e) => setVoiceForm(prev => ({ ...prev, expected_price: parseFloat(e.target.value) }))}
                    placeholder="e.g. 60" className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary-neon text-white transition-colors" />
                </div>
              </div>
            </div>

            <div className="flex space-x-3">
              <button onClick={() => setShowVoiceModal(false)} className="flex-1 border border-border hover:bg-slate-800 text-slate-300 py-3 rounded-xl text-sm font-medium transition-colors">Cancel</button>
              <button onClick={handleVoiceConfirm}
                className="flex-1 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white py-3 rounded-xl text-sm font-bold transition-all shadow-lg shadow-emerald-900/20 flex items-center justify-center space-x-2">
                <CheckCircle className="h-4 w-4" /><span>Confirm & List Crop</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SidebarItem({ icon: Icon, label, active = false, onClick }: { icon: any, label: string, active?: boolean, onClick?: () => void }) {
  return (
    <div onClick={onClick} className={`flex items-center px-4 py-3 rounded-xl cursor-pointer transition-all ${active ? 'bg-primary/10 text-primary-neon font-medium border border-primary/20' : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'}`}>
      <Icon className={`h-5 w-5 mr-3 ${active ? 'text-primary-neon' : ''}`} />
      <span>{label}</span>
    </div>
  );
}