import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Recycle, 
  Calendar, 
  Settings as SettingsIcon, 
  Home, 
  Bell, 
  Menu, 
  ChevronRight, 
  CheckCircle2, 
  Clock, 
  Camera, 
  Upload,
  AlertCircle,
  Loader2,
  X
} from 'lucide-react';
import { cn, isCollectionDay, ScheduleItem } from './lib/utils';
import { analyzeGarbageSchedule } from './services/aiService';

type Tab = 'home' | 'schedule' | 'scan' | 'settings';

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('home');
  const [schedule, setSchedule] = useState<ScheduleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [scanResult, setScanResult] = useState<ScheduleItem[] | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  useEffect(() => {
    fetchSchedule();
  }, []);

  const fetchSchedule = async () => {
    try {
      const res = await fetch('/api/schedule');
      const data = await res.json();
      setSchedule(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsAnalyzing(true);
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64 = reader.result as string;
      try {
        const result = await analyzeGarbageSchedule(base64);
        setScanResult(result);
      } catch (err) {
        console.error(err);
        alert("解析に失敗しました。");
      } finally {
        setIsAnalyzing(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const saveScanResult = async () => {
    if (!scanResult) return;
    try {
      await fetch('/api/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: scanResult }),
      });
      setSchedule(scanResult);
      setScanResult(null);
      setActiveTab('home');
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f6f8f6] flex items-center justify-center">
        <Loader2 className="animate-spin text-emerald-500" size={32} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f8f6] text-slate-900 font-sans max-w-md mx-auto relative flex flex-col shadow-2xl overflow-hidden">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-emerald-100 p-4 flex items-center justify-between">
        <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
          <Menu size={20} />
        </div>
        <h1 className="text-lg font-bold tracking-tight">ゴミ出しナビ</h1>
        <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
          <Bell size={20} />
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto pb-24">
        <AnimatePresence mode="wait">
          {activeTab === 'home' && (
            <motion.div
              key="home"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="p-4 space-y-6"
            >
              <NextCollection schedule={schedule} />
              <WeeklyOverview schedule={schedule} />
              <NotificationStatus />
            </motion.div>
          )}

          {activeTab === 'schedule' && (
            <motion.div
              key="schedule"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="p-4 space-y-4"
            >
              <h2 className="text-xl font-bold">収集スケジュール</h2>
              {schedule.length === 0 ? (
                <div className="bg-white rounded-2xl p-8 text-center border border-slate-100">
                  <AlertCircle className="mx-auto text-slate-300 mb-2" size={48} />
                  <p className="text-slate-500">スケジュールが登録されていません</p>
                  <button 
                    onClick={() => setActiveTab('scan')}
                    className="mt-4 text-emerald-600 font-bold text-sm"
                  >
                    スキャンして登録する
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {schedule.map((item, i) => (
                    <div key={i} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                        <Recycle size={24} />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-bold">{item.category}</h3>
                        <p className="text-xs text-slate-500">{item.rule}</p>
                      </div>
                      <ChevronRight size={16} className="text-slate-300" />
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'scan' && (
            <motion.div
              key="scan"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="p-4 space-y-6"
            >
              {!scanResult ? (
                <div className="space-y-6 text-center">
                  <div className="space-y-2">
                    <h2 className="text-2xl font-bold">スケジュールをスキャン</h2>
                    <p className="text-slate-500 text-sm">写真を撮るかアップロードして、収集カレンダーを自動的に取り込みます。</p>
                  </div>
                  
                  <div className="aspect-[3/4] rounded-3xl border-2 border-dashed border-emerald-200 bg-emerald-50/30 flex flex-col items-center justify-center relative overflow-hidden group">
                    {isAnalyzing ? (
                      <div className="flex flex-col items-center gap-4">
                        <Loader2 className="animate-spin text-emerald-500" size={48} />
                        <p className="font-bold text-emerald-700">AIが解析中...</p>
                      </div>
                    ) : (
                      <>
                        <div className="w-16 h-16 rounded-full bg-emerald-500 flex items-center justify-center text-white shadow-lg shadow-emerald-200 mb-4">
                          <Camera size={32} />
                        </div>
                        <p className="font-bold">枠内にカレンダーを合わせてください</p>
                        <input 
                          type="file" 
                          accept="image/*" 
                          className="absolute inset-0 opacity-0 cursor-pointer" 
                          onChange={handleFileUpload}
                        />
                      </>
                    )}
                  </div>

                  <div className="space-y-3">
                    <label className="flex w-full items-center justify-center gap-3 bg-emerald-500 text-white font-bold py-4 rounded-2xl shadow-md cursor-pointer">
                      <Camera size={20} />
                      今すぐスキャン
                      <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFileUpload} />
                    </label>
                    <label className="flex w-full items-center justify-center gap-3 bg-emerald-100 text-emerald-800 font-bold py-4 rounded-2xl border border-emerald-200 cursor-pointer">
                      <Upload size={20} />
                      ギャラリーからアップロード
                      <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
                    </label>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold">解析結果</h2>
                    <button onClick={() => setScanResult(null)} className="text-slate-400">
                      <X size={24} />
                    </button>
                  </div>
                  <div className="space-y-3">
                    {scanResult.map((item, i) => (
                      <div key={i} className="bg-white p-4 rounded-2xl border border-emerald-100 shadow-sm flex items-center justify-between">
                        <div>
                          <p className="font-bold">{item.category}</p>
                          <p className="text-xs text-slate-500">{item.description}</p>
                        </div>
                        <p className="text-emerald-600 font-bold text-sm">{item.rule}</p>
                      </div>
                    ))}
                  </div>
                  <button 
                    onClick={saveScanResult}
                    className="w-full bg-emerald-500 text-white font-bold py-4 rounded-2xl shadow-lg flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 size={20} />
                    確認して保存
                  </button>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'settings' && (
            <motion.div
              key="settings"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="p-4 space-y-6"
            >
              <h2 className="text-xl font-bold">設定</h2>
              <div className="space-y-3">
                <div className="bg-white p-4 rounded-2xl border border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Bell className="text-slate-400" size={20} />
                    <div>
                      <p className="font-bold text-sm">プッシュ通知</p>
                      <p className="text-xs text-slate-500">全ての収集タイプで有効</p>
                    </div>
                  </div>
                  <div className="w-12 h-6 bg-emerald-500 rounded-full relative">
                    <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full shadow-sm" />
                  </div>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Clock className="text-slate-400" size={20} />
                    <div>
                      <p className="font-bold text-sm">通知時間</p>
                      <p className="text-xs text-slate-500">前日の午後 8:00</p>
                    </div>
                  </div>
                  <ChevronRight size={16} className="text-slate-300" />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white/90 backdrop-blur-lg border-t border-slate-100 flex justify-around py-3 px-2 z-40">
        <NavButton active={activeTab === 'home'} icon={<Home size={22} />} label="ホーム" onClick={() => setActiveTab('home')} />
        <NavButton active={activeTab === 'schedule'} icon={<Calendar size={22} />} label="スケジュール" onClick={() => setActiveTab('schedule')} />
        <NavButton active={activeTab === 'scan'} icon={<Camera size={22} />} label="スキャン" onClick={() => setActiveTab('scan')} />
        <NavButton active={activeTab === 'settings'} icon={<SettingsIcon size={22} />} label="設定" onClick={() => setActiveTab('settings')} />
      </nav>
    </div>
  );
}

function NavButton({ active, icon, label, onClick }: { active: boolean, icon: React.ReactNode, label: string, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex flex-col items-center gap-1 flex-1 transition-colors",
        active ? "text-emerald-600" : "text-slate-400"
      )}
    >
      <div className={cn(
        "p-1 rounded-xl transition-all",
        active ? "bg-emerald-50" : "bg-transparent"
      )}>
        {icon}
      </div>
      <span className="text-[10px] font-bold">{label}</span>
    </button>
  );
}

function NextCollection({ schedule }: { schedule: ScheduleItem[] }) {
  const [next, setNext] = useState<{ item: ScheduleItem, date: Date } | null>(null);

  useEffect(() => {
    if (schedule.length === 0) return;
    
    // Find next collection day starting from today
    const today = new Date();
    for (let i = 0; i < 14; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      const found = schedule.find(item => isCollectionDay(item, d));
      if (found) {
        setNext({ item: found, date: d });
        break;
      }
    }
  }, [schedule]);

  if (!next) return null;

  const isTomorrow = next.date.getDate() === new Date().getDate() + 1;
  const isToday = next.date.getDate() === new Date().getDate();

  return (
    <section>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-xl font-bold tracking-tight">次回のゴミ出し</h2>
        <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full uppercase tracking-wider">ライブ</span>
      </div>
      <div className="bg-white rounded-3xl p-5 shadow-sm border border-emerald-50 flex gap-4">
        <div className="flex-1">
          <p className="text-emerald-600 text-[10px] font-bold uppercase tracking-widest mb-1">収集予定</p>
          <h3 className="text-lg font-bold leading-tight mb-1">
            {isToday ? '今日' : isTomorrow ? '明日' : `${next.date.getMonth() + 1}/${next.date.getDate()}`}：{next.item.category}
          </h3>
          <p className="text-slate-500 text-sm mb-4">
            {next.date.toLocaleDateString('ja-JP', { month: 'long', day: 'numeric', weekday: 'short' })} • 午前8:00まで
          </p>
          <button className="bg-emerald-500 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-md shadow-emerald-100">
            リマインダーを設定
          </button>
        </div>
        <div className="w-24 h-24 rounded-2xl bg-emerald-50 flex items-center justify-center border border-emerald-100">
          <Recycle className="text-emerald-500" size={48} />
        </div>
      </div>
    </section>
  );
}

function WeeklyOverview({ schedule }: { schedule: ScheduleItem[] }) {
  const days = [];
  const today = new Date();
  
  for (let i = 0; i < 7; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const items = schedule.filter(item => isCollectionDay(item, d));
    days.push({ date: d, items });
  }

  return (
    <section>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold tracking-tight">週間スケジュール</h2>
        <button className="text-emerald-600 text-sm font-bold">カレンダー</button>
      </div>
      <div className="space-y-3">
        {days.map((day, i) => (
          <div key={i} className={cn(
            "flex items-center gap-4 p-3 rounded-2xl border transition-all",
            day.items.length > 0 ? "bg-white border-emerald-100 shadow-sm" : "bg-slate-50/50 border-transparent opacity-60"
          )}>
            <div className={cn(
              "flex flex-col items-center justify-center w-12 h-12 rounded-xl",
              i === 0 ? "bg-emerald-500 text-white" : "bg-slate-100 text-slate-500"
            )}>
              <span className="text-[10px] font-bold uppercase">{['日', '月', '火', '水', '木', '金', '土'][day.date.getDay()]}</span>
              <span className="text-lg font-bold leading-none">{day.date.getDate()}</span>
            </div>
            <div className="flex-1">
              <p className="font-bold text-sm">
                {day.items.length > 0 ? day.items.map(it => it.category).join('・') : '収集なし'}
              </p>
              <p className="text-[10px] text-slate-400">
                {i === 0 ? '今日' : i === 1 ? '明日' : `${i}日後`}
              </p>
            </div>
            {day.items.length > 0 && (
              <CheckCircle2 className="text-emerald-500" size={20} />
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

function NotificationStatus() {
  return (
    <section className="bg-slate-900 rounded-3xl p-5 text-white flex items-center justify-between">
      <div className="flex items-center gap-4">
        <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
          <Bell size={20} className="text-emerald-400" />
        </div>
        <div>
          <p className="font-bold text-sm">通知はオンです</p>
          <p className="text-[10px] text-slate-400">前日の20:00にリマインド</p>
        </div>
      </div>
      <button className="text-[10px] font-bold bg-white/10 px-3 py-1.5 rounded-lg">変更</button>
    </section>
  );
}
