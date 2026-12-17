'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

type Goal = { id: string; title: string; target_date: string };
type Task = { id: string; date: string; title: string; done: boolean };

const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const daysLeft = (target: string) => {
  const [y, m, d] = target.split('-').map(Number);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.round((new Date(y, m - 1, d).getTime() - today) / 86400000);
};

const calcStreak = (doneDates: string[]) => {
  const set = new Set(doneDates);
  const cur = new Date();
  if (!set.has(ymd(cur))) cur.setDate(cur.getDate() - 1);
  let streak = 0;
  while (set.has(ymd(cur))) {
    streak++;
    cur.setDate(cur.getDate() - 1);
  }
  return streak;
};

export default function Home() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  if (!ready) return <main className="p-8 text-neutral-400">Yükleniyor...</main>;
  return (
    <main className="min-h-screen bg-neutral-950 text-white flex justify-center p-6">
      <div className="w-full max-w-md">{session ? <Dashboard /> : <Login />}</div>
    </main>
  );
}

function Login() {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const google = async () => {
    if (busy) return;
    setBusy(true);
    setErr('');
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    if (error) {
      setErr(error.message);
      setBusy(false);
    }
  };

  return (
    <div className="mt-24 space-y-4">
      <h1 className="text-3xl font-bold">Geri Sayım OS</h1>
      <p className="text-neutral-400">Hedefine kalan günü say, her gün 3 iş bitir.</p>
      <button
        onClick={google}
        disabled={busy}
        className="w-full rounded-lg bg-white p-3 font-semibold text-black disabled:opacity-50"
      >
        {busy ? 'Yönlendiriliyor...' : 'Google ile giriş yap'}
      </button>
      {err && <p className="text-red-400">{err}</p>}
    </div>
  );
}

type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
};

function InstallButton() {
  const [deferred, setDeferred] = useState<InstallEvent | null>(null);
  const [platform, setPlatform] = useState<'ios' | 'android' | 'other'>('other');
  const [installed, setInstalled] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    setInstalled(standalone);

    const ua = navigator.userAgent;
    if (/iphone|ipad|ipod/i.test(ua)) setPlatform('ios');
    else if (/android/i.test(ua)) setPlatform('android');

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as InstallEvent);
    };
    const onInstalled = () => setInstalled(true);

    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (installed || platform === 'other') return null;

  const onClick = async () => {
    if (deferred) {
      await deferred.prompt();
      setDeferred(null);
    } else {
      setShowHelp(!showHelp);
    }
  };

  return (
    <div className="space-y-2">
      <button
        onClick={onClick}
        className="block w-full rounded-lg bg-neutral-800 p-3 text-center font-semibold"
      >
        📲 Ana ekrana ekle
      </button>
      {showHelp && (
        <p className="text-sm text-neutral-400">
          {platform === 'ios'
            ? 'Safari’de alttaki Paylaş ikonuna dokun, sonra “Ana Ekrana Ekle”yi seç.'
            : 'Tarayıcının sağ üstteki ⋮ menüsüne dokun, sonra “Uygulamayı yükle” ya da “Ana ekrana ekle”yi seç.'}
        </p>
      )}
    </div>
  );
}

function Dashboard() {
  const today = ymd(new Date());
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [goal, setGoal] = useState<Goal | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [doneDates, setDoneDates] = useState<string[]>([]);
  const [newTask, setNewTask] = useState('');
  const [gTitle, setGTitle] = useState('');
  const [gDate, setGDate] = useState('');

  const load = useCallback(async () => {
    const { data: g } = await supabase.from('goals').select('*').limit(1).maybeSingle();
    setGoal(g);
    const { data: t } = await supabase
      .from('daily_tasks')
      .select('*')
      .eq('date', today)
      .order('created_at');
    setTasks(t ?? []);
    const since = ymd(new Date(Date.now() - 90 * 86400000));
    const { data: d } = await supabase
      .from('daily_tasks')
      .select('date')
      .eq('done', true)
      .gte('date', since);
    setDoneDates(Array.from(new Set((d ?? []).map((x) => x.date as string))));
    setLoading(false);
  }, [today]);

  useEffect(() => {
    load();
  }, [load]);

    const createGoal = async () => {
    setErr('');
    const { error } = await supabase.from('goals').insert({ title: gTitle, target_date: gDate });
    if (error) {
      setErr(error.message);
      return;
    }
    load();
  };

  const addTask = async () => {
    if (!newTask.trim() || tasks.length >= 3) return;
    await supabase.from('daily_tasks').insert({ date: today, title: newTask.trim() });
    setNewTask('');
    load();
  };

  const toggle = async (t: Task) => {
    await supabase.from('daily_tasks').update({ done: !t.done }).eq('id', t.id);
    load();
  };

  const remove = async (t: Task) => {
    await supabase.from('daily_tasks').delete().eq('id', t.id);
    load();
  };

  if (loading) return <p className="mt-24 text-neutral-400">Yükleniyor...</p>;

  if (!goal)
    return (
      <div className="mt-24 space-y-4">
        <h2 className="text-2xl font-bold">Hedefini belirle</h2>
        <input
          className="w-full rounded-lg bg-neutral-900 p-3 outline-none"
          placeholder="Hedefin (örn. 25 yaşıma geri sayım)"
          value={gTitle}
          onChange={(e) => setGTitle(e.target.value)}
        />
        <input
          type="date"
          className="w-full rounded-lg bg-neutral-900 p-3 outline-none"
          value={gDate}
          onChange={(e) => setGDate(e.target.value)}
        />
        <button onClick={createGoal} disabled={!gTitle || !gDate} className="w-full rounded-lg bg-white p-3 font-semibold text-black disabled:opacity-50">
          Başlat
        </button>
                {err && <p className="text-red-400">{err}</p>}
      </div>
    );
    
      const doneCount = tasks.filter((t) => t.done).length;
  const streak = calcStreak(doneDates);
  const cardUrl = `/api/card?days=${daysLeft(goal.target_date)}&streak=${streak}&done=${doneCount}&title=${encodeURIComponent(goal.title)}`;
  const allDone = tasks.length === 3 && doneCount === 3;

  const shareCard = async () => {
    try {
      const res = await fetch(cardUrl);
            if (!res.ok) {
        alert('Kart oluşturulamadı, biraz sonra tekrar dene.');
        return;
      }
      const file = new File([await res.blob()], 'gun-karti.png', { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
      } else {
        window.open(cardUrl, '_blank');
      }
    } catch {
      // kullanıcı paylaşımı iptal etti
    }
  };

  return (
    <div className="mt-12 space-y-8">
      <div className="text-center">
        <p className="text-neutral-400">{goal.title}</p>
        <p className="text-7xl font-black">{daysLeft(goal.target_date)}</p>
        <p className="text-neutral-400">gün kaldı</p>
        <p className="mt-2 text-orange-400">🔥 {calcStreak(doneDates)} günlük seri</p>
      </div>

      <div className="space-y-2">
        <h2 className="font-semibold">Bugünün 3 işi</h2>
        {tasks.map((t) => (
          <div key={t.id} className="flex items-center gap-3 rounded-lg bg-neutral-900 p-3">
            <input type="checkbox" checked={t.done} onChange={() => toggle(t)} className="h-5 w-5" />
            <span className={`flex-1 ${t.done ? 'text-neutral-500 line-through' : ''}`}>{t.title}</span>
            <button onClick={() => remove(t)} className="text-neutral-500">✕</button>
          </div>
        ))}
        {tasks.length < 3 && (
          <div className="flex gap-2">
            <input
              className="flex-1 rounded-lg bg-neutral-900 p-3 outline-none"
              placeholder="Yeni görev"
              value={newTask}
              onChange={(e) => setNewTask(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addTask()}
            />
            <button onClick={addTask} className="rounded-lg bg-white px-4 font-semibold text-black">
              Ekle
            </button>
          </div>
        )}
      </div>
                    {allDone && (
        <div className="space-y-2 rounded-lg border border-orange-500 bg-orange-500/10 p-4 text-center">
          <p className="font-semibold">🔥 Bugün 3/3 tamam! {streak} günlük seri.</p>
          <p className="text-sm text-neutral-400">Kartını paylaş, seriyi herkes görsün.</p>
        </div>
      )}
      <button
        onClick={shareCard}
        className="block w-full rounded-lg bg-orange-500 p-3 text-center font-semibold text-black"
      >
        Kartı paylaş
      </button>
            <InstallButton />
      <button onClick={() => supabase.auth.signOut()} className="text-sm text-neutral-500">
        Çıkış yap
      </button>
    </div>
  );
}