import { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import {
  ArrowRight, BarChart3, Bell, BookOpenCheck, CalendarDays, Check,
  CheckSquare, ChevronDown, Clock3, Flame,
  GraduationCap, LayoutGrid, Menu, MoreHorizontal, Moon,
  NotebookPen, Play, Plus, RotateCcw, Search, Settings, SlidersHorizontal,
  ShieldCheck, Sparkles, Target, Timer, Trash2, Trophy, Users, X, type LucideIcon,
} from 'lucide-react';
import { Link, Redirect, Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { AuthProvider, useAuth } from '@/lib/auth';
import { auth } from '@/lib/firebase';
import {
  createStudyRecord,
  deleteCustomPreparationTarget,
  deleteStudyRecord,
  getCustomPreparationTarget,
  saveUserProfile,
  saveCustomPreparationTarget,
  subscribeToStudyRecords,
  type CustomPreparationTarget,
  updateStudyRecord,
} from '@/lib/study-data';
import { deleteMyAccount } from '@/lib/account-data';
import {
  getPlatformSettings,
  listUsers,
  savePlatformSettings,
  updateManagedUser,
  type AdminUser,
  type PlatformSettings,
} from '@/lib/admin-data';
import { deleteUserAccount } from '@/lib/account-data';

const queryClient = new QueryClient();

type NavItem = { label: string; path: string; icon: LucideIcon; count?: number };
const workspaceNav: NavItem[] = [
  { label: 'Today', path: '/app/today', icon: LayoutGrid },
  { label: 'Tasks', path: '/app/tasks', icon: CheckSquare, count: 3 },
  { label: 'Timetable', path: '/app/timetable', icon: Clock3 },
  { label: 'Calendar', path: '/app/calendar', icon: CalendarDays },
  { label: 'Focus room', path: '/app/focus', icon: Timer },
];
const practiceNav: NavItem[] = [
  { label: 'Progress', path: '/app/progress', icon: BarChart3 },
  { label: 'Mock tests', path: '/app/mock-tests', icon: Trophy },
  { label: 'Mistake book', path: '/app/mistakes', icon: BookOpenCheck },
  { label: 'Revision', path: '/app/revision', icon: RotateCcw },
  { label: 'Goals', path: '/app/goals', icon: Target },
  { label: 'Journal', path: '/app/journal', icon: NotebookPen },
];

function Logo({ light = false }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className="grid h-9 w-9 place-items-center rounded-xl bg-[#f6c326] text-[#1d2235] shadow-sm">
        <Sparkles size={18} strokeWidth={2.4} />
      </div>
      <div className="leading-none">
        <div className={`display text-[15px] font-bold tracking-[.13em] ${light ? 'text-[#faf8f1]' : 'text-[#1d2235]'}`}>ASPIRANTOS</div>
        <div className={`mt-1 text-[9px] tracking-[.08em] ${light ? 'text-[#b2b6c4]' : 'text-[#747582]'}`}>study OS</div>
      </div>
    </div>
  );
}

function Sidebar({ onClose }: { onClose?: () => void }) {
  const [location] = useLocation();
  const { user, profileName, isAdmin, logOut } = useAuth();
  const initials = (profileName || user?.email || 'ST')
    .split(' ')
    .map((part: string) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const link = (item: NavItem) => {
    const Icon = item.icon;
    const active = location === item.path;
    return (
      <Link key={item.path} href={item.path} onClick={onClose} data-testid={`link-nav-${item.label.toLowerCase().replaceAll(' ', '-')}`}
        className={`sidebar-link flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-[13px] font-medium ${active ? 'bg-[#f6c326] text-[#202436] shadow-[0_5px_14px_rgba(246,195,38,.16)]' : 'text-[#a4a9ba] hover:bg-[#242a40] hover:text-[#f9f7f0]'}`}>
        <Icon size={17} strokeWidth={active ? 2.2 : 1.8} />
        <span className="flex-1">{item.label}</span>
        {item.count ? <span className={`grid h-5 min-w-5 place-items-center rounded-full px-1 text-[10px] ${active ? 'bg-[#d9aa12]' : 'bg-[#30374c] text-[#bdc1ce]'}`}>{item.count}</span> : null}
      </Link>
    );
  };
  return (
    <aside className="flex h-full w-[250px] shrink-0 flex-col bg-[#1d2235] px-4 py-6 text-white">
      <div className="mb-10 px-2"><Logo light /></div>
      <div className="mb-3 px-3 font-mono text-[9px] uppercase tracking-[.24em] text-[#697084]">Workspace</div>
      <nav className="space-y-1">{workspaceNav.map(link)}</nav>
      <div className="mb-3 mt-8 px-3 font-mono text-[9px] uppercase tracking-[.24em] text-[#697084]">Your practice</div>
      <nav className="space-y-1">{practiceNav.map(link)}</nav>
      <div className="mt-auto space-y-2">
        {link({ label: 'Settings', path: '/app/settings', icon: Settings })}
        {isAdmin && link({ label: 'Admin panel', path: '/admin', icon: ShieldCheck })}
        <div className="flex items-center gap-3 rounded-2xl bg-[#272d43] p-3">
           <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#f6c326] text-sm font-bold text-[#25293a]">{initials}</div>
          <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-semibold text-[#f6f3e9]">{profileName || 'Student'}</div>
             <div className="truncate text-[10px] text-[#9298ab]">{user?.email || 'Aspirantos learner'}</div>
          </div>
           <button onClick={() => void logOut()} className="rounded-lg p-1 text-[#858b9e] hover:bg-[#363d53] hover:text-white" title="Log out" data-testid="button-logout"><MoreHorizontal size={15} /></button>
        </div>
      </div>
    </aside>
  );
}

function Topbar({ onMenu }: { onMenu: () => void }) {
  const { user, profileName } = useAuth();
  const initials = (profileName || user?.email || 'ST')
    .split(' ')
    .map((part: string) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  return (
    <header className="flex h-[72px] shrink-0 items-center justify-between border-b border-[#e8e2d7] bg-[#faf8f2] px-5 md:px-10">
      <div className="flex items-center gap-3">
        <button onClick={onMenu} className="rounded-lg p-2 text-[#616576] hover:bg-[#eee9df] md:hidden" data-testid="button-open-menu"><Menu size={20} /></button>
        <span className="font-mono text-[10px] uppercase tracking-[.16em] text-[#8a8c94]">Sunday</span>
        <span className="text-[#c7c2b9]">/</span>
        <span className="text-xs text-[#777986]">9 August 2026</span>
      </div>
      <div className="flex items-center gap-2 md:gap-5">
        <button className="rounded-xl p-2 text-[#737683] hover:bg-[#eee9df]" data-testid="button-search"><Search size={18} /></button>
        <button className="relative rounded-xl p-2 text-[#737683] hover:bg-[#eee9df]" data-testid="button-notifications"><Bell size={18} /><i className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#ef725b]" /></button>
        <button className="rounded-xl p-2 text-[#737683] hover:bg-[#eee9df]" data-testid="button-settings"><Settings size={18} /></button>
         <div className="grid h-9 w-9 place-items-center rounded-full bg-[#ef725b] text-[11px] font-bold text-white">{initials}</div>
      </div>
    </header>
  );
}

function BottomNav() {
  const [location] = useLocation();
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 flex h-[70px] items-center justify-around border-t border-[#dfd9cd] bg-[#faf8f2]/95 px-2 backdrop-blur-md md:hidden">
      {workspaceNav.slice(0, 4).map(({ label, path, icon: Icon }) => (
        <Link href={path} key={path} data-testid={`link-bottom-${label.toLowerCase()}`} className={`flex min-w-[55px] flex-col items-center gap-1 rounded-xl py-2 text-[10px] ${location === path ? 'text-[#168477]' : 'text-[#858794]'}`}>
          <Icon size={19} strokeWidth={location === path ? 2.3 : 1.8} /><span>{label}</span>
        </Link>
      ))}
      <Link href="/app/focus" data-testid="link-bottom-focus" className={`flex min-w-[55px] flex-col items-center gap-1 rounded-xl py-2 text-[10px] ${location === '/app/focus' ? 'text-[#168477]' : 'text-[#858794]'}`}><Timer size={19} /><span>Focus</span></Link>
    </nav>
  );
}

function AppShell({ children }: { children: React.ReactNode }) {
  const [menu, setMenu] = useState(false);
  const { user, loading } = useAuth();
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings | null>(null);
  useEffect(() => {
    if (!user) return;
    void getPlatformSettings().then(setPlatformSettings).catch(() => setPlatformSettings(null));
  }, [user]);
  if (loading) return <div className="grid min-h-screen place-items-center bg-[#faf8f2] text-sm text-[#737683]">Opening your study room…</div>;
  if (!user) return <Redirect to="/" />;
  return (
    <div className="noise flex min-h-[100dvh] bg-[#faf8f2]">
      <div className={`fixed inset-y-0 left-0 z-50 transition-transform duration-300 md:static md:translate-x-0 ${menu ? 'translate-x-0' : '-translate-x-full'}`}>
        <Sidebar onClose={() => setMenu(false)} />
      </div>
      {menu && <button className="fixed inset-0 z-40 bg-[#111522]/40 md:hidden" onClick={() => setMenu(false)} aria-label="Close menu" data-testid="button-close-menu-overlay" />}
      <main className="flex min-w-0 flex-1 flex-col">
        <Topbar onMenu={() => setMenu(true)} />
        <div className="mobile-scroll flex-1 overflow-auto">
          {platformSettings?.announcement && (
            <div className={`mx-auto mt-4 flex w-[calc(100%-2.5rem)] max-w-[1180px] items-center gap-3 rounded-2xl px-4 py-3 text-xs ${platformSettings.maintenanceMode ? 'bg-[#fce5df] text-[#a0483a]' : 'bg-[#fff3c9] text-[#705900]'}`} role="status">
              <span className={`h-2 w-2 shrink-0 rounded-full ${platformSettings.maintenanceMode ? 'bg-[#ef725b]' : 'bg-[#f6c326]'}`} />
              <span>{platformSettings.announcement}</span>
            </div>
          )}
          {children}
        </div>
      </main>
      <BottomNav />
    </div>
  );
}

function PageIntro({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-end">
      <div>
        <div className="mb-2 font-mono text-[10px] uppercase tracking-[.2em] text-[#378f83]">{eyebrow}</div>
        <h1 className="display text-4xl font-bold text-[#202436] md:text-[42px]">{title}</h1>
        <p className="mt-2 text-sm text-[#797b87]">{description}</p>
      </div>
      {action}
    </div>
  );
}

function Button({ children, tone = 'teal', onClick, testId }: { children: React.ReactNode; tone?: 'teal' | 'yellow' | 'outline' | 'coral'; onClick?: () => void; testId: string }) {
  const styles = { teal: 'bg-[#218b7d] text-white hover:bg-[#16786d]', yellow: 'bg-[#f6c326] text-[#202436] hover:bg-[#e9b718]', outline: 'border border-[#353849] text-[#353849] hover:bg-[#f0ebe2]', coral: 'bg-[#ef725b] text-white hover:bg-[#df604b]' };
  return <button onClick={onClick} data-testid={testId} className={`inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 ${styles[tone]}`}>{children}</button>;
}

function MetricCard({ label, value, detail, icon: Icon, tint = 'teal' }: { label: string; value: string; detail: string; icon: LucideIcon; tint?: 'teal' | 'yellow' | 'coral' }) {
  const colors = { teal: 'bg-[#e1f0ed] text-[#218b7d]', yellow: 'bg-[#fff3c9] text-[#bc9000]', coral: 'bg-[#fce5df] text-[#ef725b]' };
  return <div className="soft-card rounded-2xl border border-[#e6e1d7] bg-[#fffdfa] p-5">
    <div className="flex items-start justify-between"><span className="text-xs text-[#777984]">{label}</span><span className={`grid h-8 w-8 place-items-center rounded-xl ${colors[tint]}`}><Icon size={16} /></span></div>
    <div className="display mt-4 text-[27px] font-bold text-[#202436]" data-testid={`metric-${label.toLowerCase().replaceAll(' ', '-')}`}>{value}</div>
    <div className="mt-1 text-[11px] text-[#8c8d95]">{detail}</div>
  </div>;
}

function Today() {
  const [, setLocation] = useLocation();
  const { user, profileName } = useAuth();
  const [reflection, setReflection] = useState('');
  const [saved, setSaved] = useState(false);
  const [customTarget, setCustomTarget] = useState<CustomPreparationTarget | null>(null);
  useEffect(() => {
    if (!user) return;
    void getCustomPreparationTarget(user.uid).then(setCustomTarget).catch(() => setCustomTarget(null));
    const unsubscribe = subscribeToStudyRecords(user.uid, 'journals', (records) => {
      const today = records.find((record) => record.date === '2026-08-09');
      if (today?.body) setReflection(String(today.body));
    }, () => undefined);
    return unsubscribe;
  }, [user]);
  async function saveReflection() {
    if (!user || !reflection.trim()) return;
    await createStudyRecord(user.uid, 'journals', { date: '2026-08-09', body: reflection.trim(), kind: 'daily' });
    setSaved(true);
  }
  const daysUntilTarget = customTarget?.examDate
    ? Math.max(0, Math.ceil((new Date(`${customTarget.examDate}T23:59:59`).getTime() - Date.now()) / 86400000))
    : null;
  const targetDateLabel = customTarget?.examDate
    ? new Date(`${customTarget.examDate}T12:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
    : 'No exam date set';
  return <div className="page-enter mx-auto w-full max-w-[1180px] p-5 md:p-10">
    <PageIntro eyebrow="Daily practice" title={`Good morning, ${profileName || 'Student'}.`} description="Make the next hour count. The rest can follow." action={<Button tone="teal" onClick={() => setLocation('/app/tasks')} testId="button-plan-day"><Plus size={16} /> Plan your day</Button>} />
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <MetricCard label="Study time" value="3h 40m" detail="from saved focus sessions" icon={Timer} />
      <MetricCard label="Tasks done" value="1 / 4" detail="one small win already" icon={CheckSquare} tint="yellow" />
      <MetricCard label="Current streak" value="0 days" detail="keep the thread alive" icon={Flame} tint="coral" />
      <MetricCard label={customTarget ? `${customTarget.examName} countdown` : 'Exam countdown'} value={daysUntilTarget === null ? '—' : `${daysUntilTarget} days`} detail={customTarget ? 'to your target date' : 'Add a target in Settings'} icon={Target} tint="teal" />
    </div>
    <div className="mt-5 grid gap-5 lg:grid-cols-[1.35fr_.85fr]">
      <section className="soft-card rounded-2xl border border-[#e6e1d7] bg-[#fffdfa] p-6 md:p-7">
        <div className="flex items-center justify-between"><div><div className="font-mono text-[10px] uppercase tracking-[.17em] text-[#378f83]">Your plan</div><h2 className="display mt-1 text-2xl font-bold">The day, in focus</h2></div><Link href="/app/tasks" className="text-xs font-semibold text-[#218b7d]" data-testid="link-view-plan">View all <ArrowRight size={14} className="ml-1 inline" /></Link></div>
        <div className="mt-7 rounded-2xl bg-[#f2f5ed] p-7 text-center"><span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#dfeee8] text-[#218b7d]"><CheckSquare size={21} /></span><h3 className="display mt-4 text-xl font-semibold">One step at a time.</h3><p className="mx-auto mt-2 max-w-xs text-xs leading-5 text-[#85868c]">Add a task and turn intention into a visible next step.</p><Link href="/app/tasks" className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-[#218b7d]" data-testid="link-open-tasks">Open your tasks <ArrowRight size={14} /></Link></div>
        <Link href="/app/tasks" className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#dcd5c8] py-3 text-xs text-[#777984] hover:border-[#218b7d] hover:text-[#218b7d]" data-testid="link-add-task"><Plus size={15} /> Add a task</Link>
      </section>
      <div className="space-y-5">
        <section className="relative overflow-hidden rounded-2xl bg-[#20263b] p-6 text-[#fbf8ef]">
          <div className="absolute -right-8 -top-10 h-36 w-36 rounded-full border-[12px] border-[#f6c326]/30" /><div className="relative"><div className="font-mono text-[10px] uppercase tracking-[.18em] text-[#f6c326]">North star</div><h2 className="display mt-8 text-2xl font-bold">{customTarget?.examName || 'Your next chapter'}</h2><p className="mt-2 text-xs text-[#b3b7c2]">{customTarget?.goal || 'Set a preparation target to give every study block a clear direction.'}</p><div className="mt-8 h-1.5 overflow-hidden rounded-full bg-[#454a5b]"><div className="h-full w-[18%] rounded-full bg-[#f6c326]" /></div><div className="mt-2 flex justify-between gap-3 font-mono text-[9px] text-[#9ca1ae]"><span>{customTarget?.targetScore ? `Target: ${customTarget.targetScore}` : 'Your progress starts here'}</span><span>{targetDateLabel}</span></div></div>
        </section>
        {customTarget && <section className="soft-card rounded-2xl border border-[#e6e1d7] bg-[#fffdfa] p-5" data-testid="card-active-target"><div className="flex items-center justify-between"><div><div className="font-mono text-[10px] uppercase tracking-[.17em] text-[#378f83]">Active preparation target</div><h2 className="display mt-1 text-xl font-bold">{customTarget.examName}</h2></div><Target size={18} className="text-[#218b7d]" /></div><p className="mt-3 text-sm text-[#5f616c]">{customTarget.goal}</p>{customTarget.details && <p className="mt-2 text-xs leading-5 text-[#8a8b91]">{customTarget.details}</p>}<Link href="/app/settings" className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#218b7d]" data-testid="link-edit-active-target">Edit target <ArrowRight size={14} /></Link></section>}
         <section className="soft-card rounded-2xl border border-[#e6e1d7] bg-[#fffdfa] p-6"><div className="flex items-center justify-between"><h2 className="display text-lg font-bold">What I did today</h2><NotebookPen size={16} className="text-[#218b7d]" /></div><textarea value={reflection} onChange={(e) => { setReflection(e.target.value); setSaved(false); }} placeholder="Capture what actually happened..." className="mt-4 h-20 w-full resize-none bg-transparent text-sm outline-none placeholder:text-[#aaa9ab]" data-testid="input-daily-reflection" /><Button tone="yellow" onClick={() => void saveReflection()} testId="button-save-reflection">Save today’s reflection</Button>{saved && <div className="mt-3 text-xs text-[#218b7d]">Saved to your study journal.</div>}</section>
      </div>
    </div>
  </div>;
}

function Tasks() {
  const { user } = useAuth();
  type Task = { id: string; title: string; subject: string; time: string; done: boolean };
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false); const [draft, setDraft] = useState('');
  useEffect(() => {
    if (!user) return;
    setLoading(true);
    return subscribeToStudyRecords(user.uid, 'tasks', (records) => {
      setTasks(records.map((record) => ({
        id: record.id,
        title: String(record.title || 'Untitled task'),
        subject: String(record.subject || 'General'),
        time: String(record.time || '30 min'),
        done: Boolean(record.done),
      })));
      setLoading(false);
    }, () => setLoading(false));
  }, [user]);
  const toggle = async (id: string) => {
    const current = tasks.find((task) => task.id === id);
    if (!current || !user) return;
    setTasks(tasks.map((task) => task.id === id ? { ...task, done: !task.done } : task));
    await updateStudyRecord(user.uid, 'tasks', id, { done: !current.done });
  };
  const add = async () => {
    if (draft.trim() && user) {
      await createStudyRecord(user.uid, 'tasks', { date: '2026-08-09', title: draft.trim(), subject: 'General', time: '30 min', done: false });
    }
    setDraft(''); setOpen(false);
  };
  return <div className="page-enter mx-auto w-full max-w-[1000px] p-5 md:p-10">
    <PageIntro eyebrow="Daily practice" title="Tasks" description="The work in front of you, made visible." action={<Button tone="teal" onClick={() => setOpen(true)} testId="button-new-task"><Plus size={16} /> New task</Button>} />
    <div className="mb-5 flex items-center justify-between rounded-2xl border border-[#e6e1d7] bg-[#fffdfa] px-5 py-4"><div className="flex items-center gap-3 text-sm font-medium"><CalendarDays size={17} className="text-[#218b7d]" /> 09 / 08 / 2026 <ChevronDown size={15} className="text-[#898b92]" /></div><span className="text-xs text-[#888a91]">{tasks.filter(t => t.done).length}/{tasks.length} complete</span></div>
     <section className="soft-card rounded-2xl border border-[#e6e1d7] bg-[#fffdfa] p-3 md:p-5">{loading ? <div className="p-8 text-center text-sm text-[#858690]">Loading your tasks…</div> : tasks.length ? tasks.map((task) => <div key={task.id} className={`group flex items-center gap-4 rounded-xl px-3 py-4 transition-colors hover:bg-[#f4f1e9] ${task.done ? 'opacity-55' : ''}`}><button onClick={() => void toggle(task.id)} className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 transition-all ${task.done ? 'border-[#218b7d] bg-[#218b7d] text-white check-pop' : 'border-[#c8c6be] hover:border-[#218b7d]'}`} data-testid={`button-toggle-task-${task.id}`}>{task.done && <Check size={14} />}</button><div className="min-w-0 flex-1"><div className={`text-sm font-semibold text-[#303244] ${task.done ? 'line-through' : ''}`} data-testid={`text-task-${task.id}`}>{task.title}</div><div className="mt-1 text-[11px] text-[#898a92]">{task.subject} · {task.time}</div></div><button onClick={() => user && void deleteStudyRecord(user.uid, 'tasks', task.id)} className="rounded-lg p-2 text-[#a3a1a0] opacity-0 transition-opacity hover:bg-[#e9e4d9] group-hover:opacity-100" data-testid={`button-task-menu-${task.id}`}><MoreHorizontal size={17} /></button></div>) : <EmptyState icon={CheckSquare} title="A clean page" text="Plan your next study block for this date." action={<Button tone="outline" onClick={() => setOpen(true)} testId="button-create-empty-task"><Plus size={15} /> Create first task</Button>} />}</section>
    <div className="mt-5 rounded-2xl bg-[#ef725b] p-6 text-white"><Sparkles size={18} /><h2 className="display mt-8 text-2xl font-bold">Make it easy to start.</h2><p className="mt-2 max-w-md text-sm leading-6 text-[#ffe5dc]">The first five minutes are the hardest. Pick one task and begin there.</p></div>
    {open && <Modal title="Add a task" onClose={() => setOpen(false)}><input autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} placeholder="What needs your attention?" className="w-full rounded-xl border border-[#ddd7ca] bg-[#faf8f2] px-4 py-3 text-sm outline-none focus:border-[#218b7d]" data-testid="input-new-task" /><div className="mt-5 flex justify-end gap-2"><Button tone="outline" onClick={() => setOpen(false)} testId="button-cancel-task">Cancel</Button><Button onClick={add} testId="button-add-task">Add task <ArrowRight size={14} /></Button></div></Modal>}
  </div>;
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return <div className="fixed inset-0 z-[60] grid place-items-center bg-[#1d2235]/35 p-5 backdrop-blur-sm"><div className="w-full max-w-md rounded-3xl border border-[#e4ded3] bg-[#fffdfa] p-6 shadow-2xl rise"><div className="mb-6 flex items-center justify-between"><h2 className="display text-2xl font-bold">{title}</h2><button onClick={onClose} className="rounded-xl p-2 text-[#858690] hover:bg-[#f0ece5]" data-testid="button-close-modal"><X size={18} /></button></div>{children}</div></div>;
}

function Timetable() {
  const { user } = useAuth();
  type Slot = { id: string; time: string; title: string; subject: string; color: 'yellow' | 'teal' | 'coral' };
  const [slots, setSlots] = useState<Slot[]>([]);
  useEffect(() => {
    if (!user) return;
    return subscribeToStudyRecords(user.uid, 'timetable', (records) => {
      setSlots(records.map((record, index) => ({
        id: record.id,
        time: String(record.time || '20:00'),
        title: String(record.title || 'Study block'),
        subject: String(record.subject || 'General'),
        color: record.color === 'teal' || record.color === 'coral' ? record.color : index % 3 === 2 ? 'coral' : index % 3 === 1 ? 'teal' : 'yellow',
      })));
    }, () => undefined);
  }, [user]);
  const add = async () => {
    if (user) await createStudyRecord(user.uid, 'timetable', { date: '2026-08-09', time: '20:00', title: 'Evening review', subject: 'General', color: 'yellow' });
  };
  const clearDay = async () => {
    if (user) await Promise.all(slots.map((slot) => deleteStudyRecord(user.uid, 'timetable', slot.id)));
  };
  return <div className="page-enter mx-auto w-full max-w-[1000px] p-5 md:p-10"><PageIntro eyebrow="Structure your day" title="Timetable" description="A rhythm for the hours you have." action={<div className="flex gap-2"><Button tone="outline" onClick={() => void clearDay()} testId="button-copy-today">Clear day</Button><Button tone="teal" onClick={() => void add()} testId="button-add-slot"><Plus size={16} /> Add slot</Button></div>} /><div className="mb-5 flex items-center justify-between rounded-2xl border border-[#e6e1d7] bg-[#fffdfa] px-5 py-4 text-sm"><span>09 / 08 / 2026</span><ChevronDown size={16} className="text-[#898b92]" /></div><section className="soft-card rounded-2xl border border-[#e6e1d7] bg-[#fffdfa] p-5 md:p-7">{slots.length ? slots.map((slot) => <div key={slot.id} className="flex gap-4 border-b border-[#eee9df] py-5 last:border-0"><div className="w-14 pt-1 font-mono text-[11px] text-[#858690]">{slot.time}</div><div className={`flex-1 rounded-xl border-l-4 p-4 ${slot.color === 'teal' ? 'border-[#218b7d] bg-[#e6f1ee]' : slot.color === 'coral' ? 'border-[#ef725b] bg-[#fce9e3]' : 'border-[#f6c326] bg-[#fff7d9]'}`}><div className="text-sm font-semibold text-[#2f3242]">{slot.title}</div><div className="mt-1 text-[11px] text-[#7d7f89]">{slot.subject} · planned study block</div></div></div>) : <EmptyState icon={Clock3} title="Shape the day" text="Create a few time slots and make room for the work." action={<Button tone="teal" onClick={() => void add()} testId="button-create-first-slot"><Plus size={15} /> Create first slot</Button>} />}</section></div>;
}

function EmptyState({ icon: Icon, title, text, action }: { icon: LucideIcon; title: string; text: string; action?: React.ReactNode }) {
  return <div className="flex min-h-[280px] flex-col items-center justify-center text-center"><span className="grid h-14 w-14 place-items-center rounded-2xl bg-[#e5f1ed] text-[#218b7d]"><Icon size={23} /></span><h3 className="display mt-5 text-xl font-bold">{title}</h3><p className="mt-2 max-w-sm text-sm text-[#858690]">{text}</p>{action && <div className="mt-5">{action}</div>}</div>;
}

function CalendarPage() {
  const [selected, setSelected] = useState(9);
  return <div className="page-enter mx-auto w-full max-w-[1100px] p-5 md:p-10"><PageIntro eyebrow="See the whole rhythm" title="Calendar" description="A spacious view of what is coming next." action={<Button tone="teal" onClick={() => setSelected(9)} testId="button-calendar-today">Today</Button>} /><section className="soft-card overflow-hidden rounded-2xl border border-[#e6e1d7] bg-[#fffdfa]"><div className="flex items-center justify-between border-b border-[#eee9df] p-5"><div className="display text-lg font-bold">August 2026</div><div className="flex gap-2"><button className="rounded-lg border border-[#e1dcd2] px-3 py-1 text-xs" data-testid="button-calendar-prev">←</button><button className="rounded-lg border border-[#e1dcd2] px-3 py-1 text-xs" data-testid="button-calendar-next">→</button></div></div><div className="grid grid-cols-7 border-b border-[#eee9df]">{['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(day => <div key={day} className="p-3 text-center font-mono text-[9px] uppercase tracking-wider text-[#96969a]">{day}</div>)}</div><div className="grid grid-cols-7">{Array.from({ length: 35 }, (_, i) => { const day = i - 5; return <button key={i} onClick={() => day > 0 && setSelected(day)} className={`min-h-[80px] border-b border-r border-[#eee9df] p-2 text-left text-xs transition-colors hover:bg-[#f4f1e9] ${day === selected ? 'bg-[#fff5cc]' : ''}`} data-testid={`button-calendar-day-${i}`}>{day > 0 && day < 32 ? <><span className={`grid h-6 w-6 place-items-center rounded-full ${day === selected ? 'bg-[#f6c326] font-bold' : ''}`}>{day}</span>{[9,12,17,24].includes(day) && <span className="mt-3 block truncate rounded bg-[#dff0eb] px-1.5 py-1 text-[9px] text-[#218b7d]">Study plan</span>}</> : null}</button> })}</div></section></div>;
}

function Focus() {
  const { user } = useAuth();
  const [running, setRunning] = useState(false);
  const [minutes, setMinutes] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [savedMinutes, setSavedMinutes] = useState(0);
  useEffect(() => {
    if (!user) return;
    return subscribeToStudyRecords(user.uid, 'studySessions', (records) => {
      setSavedMinutes(records.filter((record) => record.date === '2026-08-09').reduce((sum, record) => sum + Number(record.minutes || 0), 0));
    }, () => undefined);
  }, [user]);
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((current) => {
        if (current <= 1) {
          window.clearInterval(timer);
          setRunning(false);
          if (user) void createStudyRecord(user.uid, 'studySessions', { date: '2026-08-09', minutes, completed: true, subject: 'General' });
          return 0;
        }
        return current - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [minutes, running, user]);
  const chooseMinutes = (value: number) => { setMinutes(value); setSecondsLeft(value * 60); setRunning(false); };
  const reset = () => { setRunning(false); setSecondsLeft(minutes * 60); };
  const minuteDisplay = Math.floor(secondsLeft / 60);
  const secondDisplay = secondsLeft % 60;
  return <div className="page-enter mx-auto w-full max-w-[980px] p-5 md:p-10"><PageIntro eyebrow="Deep work" title="Focus room" description="One clear block. No need to think about the next one yet." /><div className="grid gap-5 lg:grid-cols-[1.15fr_.85fr]"><section className="rounded-3xl bg-[#20263b] p-8 text-center text-[#fbf8ef] md:p-12"><div className="font-mono text-[10px] uppercase tracking-[.2em] text-[#f6c326]">{running ? 'In session' : secondsLeft === 0 ? 'Session saved' : 'Ready when you are'}</div><div className="display my-10 text-7xl font-bold tracking-[-.08em] md:text-8xl">{String(minuteDisplay).padStart(2, '0')}:{String(secondDisplay).padStart(2, '0')}</div><div className="mx-auto mb-9 h-1.5 max-w-xs overflow-hidden rounded-full bg-[#464c5d]"><div className="h-full rounded-full bg-[#f6c326] transition-all duration-500" style={{ width: `${((minutes * 60 - secondsLeft) / (minutes * 60)) * 100}%` }} /></div><div className="flex justify-center gap-3"><Button tone={running ? 'coral' : 'yellow'} onClick={() => setRunning(!running)} testId="button-toggle-focus">{running ? 'Pause session' : <><Play size={15} fill="currentColor" /> Start focus</>}</Button><button onClick={reset} className="rounded-full border border-[#596075] px-4 py-2 text-xs text-[#c7cad2] hover:bg-[#30364b]" data-testid="button-reset-focus">Reset</button></div></section><section className="soft-card rounded-3xl border border-[#e6e1d7] bg-[#fffdfa] p-7"><div className="flex items-center justify-between"><h2 className="display text-xl font-bold">Choose your block</h2><SlidersHorizontal size={17} className="text-[#888a93]" /></div><div className="mt-6 grid grid-cols-3 gap-2">{[25,45,60].map((value) => <button key={value} onClick={() => chooseMinutes(value)} className={`rounded-xl border py-3 text-xs font-semibold ${minutes === value ? 'border-[#218b7d] bg-[#e3f0ec] text-[#218b7d]' : 'border-[#e5dfd4] text-[#71737d] hover:bg-[#f4f0e8]'}`} data-testid={`button-focus-${value}`}>{value} min</button>)}</div><div className="mt-8 border-t border-[#eee9df] pt-6"><div className="font-mono text-[10px] uppercase tracking-[.17em] text-[#8a8b91]">Today's focus</div><div className="mt-4 flex items-center justify-between"><span className="text-sm">Saved sessions</span><span className="display text-2xl font-bold">{Math.floor(savedMinutes / 60)}h {savedMinutes % 60}m</span></div><div className="mt-4 h-2 rounded-full bg-[#e5eee9]"><div className="h-full rounded-full bg-[#218b7d]" style={{ width: `${Math.min(100, (savedMinutes / 240) * 100)}%` }} /></div><p className="mt-3 text-xs text-[#8a8b91]">{Math.max(0, 240 - savedMinutes)}m until your daily goal</p></div></section></div></div>;
}

function Progress() {
  const bars = [0, 0, 0, 0, 0, 4, 0];
  return <div className="page-enter mx-auto w-full max-w-[1100px] p-5 md:p-10"><PageIntro eyebrow="The long view" title="Progress" description="Evidence of the work you have already done." /><div className="grid gap-4 sm:grid-cols-3"><MetricCard label="Total study time" value="3h 40m" detail="all saved sessions" icon={Timer} /><MetricCard label="Tasks completed" value="25%" detail="1 completed" icon={CheckSquare} tint="yellow" /><MetricCard label="Consistency" value="0 days" detail="current streak" icon={Flame} tint="coral" /></div><section className="soft-card mt-5 rounded-2xl border border-[#e6e1d7] bg-[#fffdfa] p-6 md:p-7"><div className="flex justify-between"><div><h2 className="display text-xl font-bold">Study hours</h2><p className="mt-1 text-xs text-[#858690]">Last 7 days</p></div><span className="mono text-xs text-[#378f83]">4h total</span></div><div className="mt-10 flex h-44 items-end justify-around gap-3 border-b border-[#e1ddd4] px-2">{bars.map((bar, i) => <div key={i} className="flex h-full flex-1 flex-col justify-end gap-2"><div className={`rounded-t-xl ${bar ? 'bg-[#4da092]' : 'h-1 bg-[#4da092]'}`} style={{ height: bar ? `${bar * 35}px` : '4px' }} /><span className="text-center font-mono text-[9px] text-[#8d8e94]">{['Mo','Tu','We','Th','Fr','Sa','Su'][i]}</span></div>)}</div></section><section className="mt-5 rounded-2xl bg-[#168477] p-6 text-white md:p-7"><div className="font-mono text-[10px] uppercase tracking-[.18em] text-[#b4e4d9]">Subject balance</div>{[['Physics','1h 40m','52%'],['Chemistry','2h 0m','62%'],['Biology','0h 0m','4%'],['Maths','0h 0m','8%']].map(([name,time,width], i) => <div key={name} className="mt-5"><div className="flex justify-between text-xs"><span>{name}</span><span className="mono text-[10px]">{time}</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-[#09665f]"><div className={`h-full rounded-full ${i === 1 ? 'bg-[#ef725b]' : i === 2 ? 'bg-[#f6c326]' : 'bg-[#c7d9ff]'}`} style={{ width }} /></div></div>)}</section></div>;
}

const simpleContent: Record<string, { eyebrow: string; title: string; desc: string; icon: LucideIcon }> = {
  '/app/mock-tests': { eyebrow: 'Measure honestly', title: 'Mock tests', desc: 'Turn timed practice into a calmer exam day.', icon: Trophy },
  '/app/mistakes': { eyebrow: 'Learn twice', title: 'Mistake book', desc: 'The questions you missed are a map, not a verdict.', icon: BookOpenCheck },
  '/app/revision': { eyebrow: 'Return with purpose', title: 'Revision', desc: 'Keep important ideas close with a gentle review rhythm.', icon: RotateCcw },
  '/app/goals': { eyebrow: 'Keep the north star', title: 'Goals', desc: 'A clear target makes ordinary sessions feel meaningful.', icon: Target },
};
function SimplePractice({ type }: { type: string }) {
  const content = simpleContent[type]; const [added, setAdded] = useState(false);
  return <div className="page-enter mx-auto w-full max-w-[1000px] p-5 md:p-10"><PageIntro eyebrow={content.eyebrow} title={content.title} description={content.desc} action={<Button tone="teal" onClick={() => setAdded(true)} testId={`button-add-${content.title.toLowerCase().replaceAll(' ', '-')}`}><Plus size={16} /> {content.title === 'Goals' ? 'New goal' : 'Add entry'}</Button>} /><section className="soft-card rounded-2xl border border-[#e6e1d7] bg-[#fffdfa] p-3 md:p-6">{added ? <div className="rounded-xl bg-[#e8f2ee] p-5 text-sm text-[#218b7d]" data-testid="status-added-entry">A new space is ready. Start with one honest note.</div> : <EmptyState icon={content.icon} title={content.title === 'Goals' ? 'Name what matters next' : `Your ${content.title.toLowerCase()} starts here`} text={content.title === 'Mistake book' ? 'Capture a wrong answer while the why is still fresh.' : 'Add your first entry and give this practice a place to grow.'} action={<Button tone="outline" onClick={() => setAdded(true)} testId="button-create-empty-entry"><Plus size={15} /> Create first entry</Button>} />}</section></div>;
}

function Journal() {
  const { user } = useAuth();
  const [entry, setEntry] = useState(''); const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (!user) return;
    return subscribeToStudyRecords(user.uid, 'journals', (records) => {
      const latest = records.find((record) => record.date === '2026-08-09');
      if (latest?.body) setEntry(String(latest.body));
    }, () => undefined);
  }, [user]);
  const saveEntry = async () => {
    if (!user || !entry.trim()) return;
    await createStudyRecord(user.uid, 'journals', { date: '2026-08-09', body: entry.trim(), kind: 'journal' });
    setSaved(true);
  };
  return <div className="page-enter mx-auto w-full max-w-[900px] p-5 md:p-10"><PageIntro eyebrow="Notice the day" title="Journal" description="A quiet place to record the person behind the preparation." action={<Button tone="yellow" onClick={() => void saveEntry()} testId="button-save-journal">Save entry</Button>} /><section className="soft-card rounded-2xl border border-[#e6e1d7] bg-[#fffdfa] p-6 md:p-8"><div className="flex items-center justify-between border-b border-[#eee9df] pb-5"><div><div className="font-mono text-[10px] uppercase tracking-[.17em] text-[#378f83]">Sunday · 9 August</div><h2 className="display mt-2 text-2xl font-bold">What is on your mind?</h2></div><NotebookPen className="text-[#ef725b]" /></div><textarea value={entry} onChange={(e) => { setEntry(e.target.value); setSaved(false); }} placeholder="A small win, a hard hour, a question to carry forward..." className="min-h-[280px] w-full resize-none bg-transparent py-6 text-base leading-8 outline-none placeholder:text-[#b1ada6]" data-testid="input-journal-entry" />{saved && <div className="rounded-xl bg-[#e5f1ed] px-4 py-3 text-xs text-[#218b7d]" data-testid="status-journal-saved">Saved to your study journal.</div>}</section></div>;
}

type CustomTargetSettingsProps = {
  target: CustomPreparationTarget | null;
  targetDraft: CustomPreparationTarget;
  targetOpen: boolean;
  targetSaving: boolean;
  targetMessage: string;
  targetError: string;
  onOpen: () => void;
  onClose: () => void;
  onSave: () => void;
  onDelete: () => void;
  onChange: (draft: CustomPreparationTarget) => void;
};

function CustomTargetSettings({
  target,
  targetDraft,
  targetOpen,
  targetSaving,
  targetMessage,
  targetError,
  onOpen,
  onClose,
  onSave,
  onDelete,
  onChange,
}: CustomTargetSettingsProps) {
  return (
    <>
      <section className="soft-card rounded-2xl border border-[#e6e1d7] bg-[#fffdfa] p-6" data-testid="section-custom-target">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <div className="flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#e5f1ed] text-[#218b7d]"><Target size={17} /></span>
              <h2 className="display text-lg font-bold">Custom preparation target</h2>
            </div>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[#777984]">Give your dashboard a destination that is personal to you. Add an exam, certification, entrance test, or any preparation goal.</p>
          </div>
          <Button tone="teal" onClick={onOpen} testId="button-create-custom-target"><Plus size={15} /> {target ? 'Edit target' : 'Create target'}</Button>
        </div>
        {target ? (
          <div className="mt-5 rounded-2xl border border-[#dcebe5] bg-[#f3f8f4] p-5" data-testid="card-settings-target">
            <div className="flex items-start justify-between gap-3">
              <div><div className="font-mono text-[10px] uppercase tracking-[.17em] text-[#378f83]">Current target</div><h3 className="display mt-2 text-2xl font-bold text-[#202436]">{target.examName}</h3></div>
              <button onClick={onDelete} disabled={targetSaving} className="rounded-xl p-2 text-[#b5503f] hover:bg-[#fce5df] disabled:opacity-50" aria-label="Delete custom target" data-testid="button-delete-custom-target"><Trash2 size={17} /></button>
            </div>
            <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
              <div><div className="text-[10px] font-semibold uppercase tracking-wider text-[#8a8b91]">Preparation goal</div><p className="mt-1 text-[#4d4e58]">{target.goal}</p></div>
              <div><div className="text-[10px] font-semibold uppercase tracking-wider text-[#8a8b91]">Target date</div><p className="mt-1 text-[#4d4e58]">{target.examDate ? new Date(`${target.examDate}T12:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : 'No date set'}</p></div>
            </div>
            {target.targetScore && <p className="mt-4 text-xs text-[#70727d]"><span className="font-semibold text-[#4d4e58]">Benchmark:</span> {target.targetScore}</p>}
            {target.details && <p className="mt-2 text-xs leading-5 text-[#70727d]">{target.details}</p>}
          </div>
        ) : (
          <div className="mt-5 rounded-2xl border border-dashed border-[#d8d2c6] bg-[#faf8f2] px-5 py-6 text-center text-sm text-[#858690]">No custom target yet. Create one to replace the default exam language across your study dashboard.</div>
        )}
        {targetMessage && <div className="mt-4 rounded-xl bg-[#e5f1ed] px-4 py-3 text-xs text-[#218b7d]" role="status">{targetMessage}</div>}
        {targetError && !targetOpen && <div className="mt-4 rounded-xl bg-[#fce5df] px-4 py-3 text-xs text-[#b5503f]" role="alert">{targetError}</div>}
      </section>
      {targetOpen && <Modal title={target ? 'Edit preparation target' : 'Create a preparation target'} onClose={onClose}>
        <p className="mb-5 text-sm leading-6 text-[#777984]">This target will appear on your dashboard and shape the countdown you see each day.</p>
        <div className="space-y-4">
          <label className="block text-xs font-semibold text-[#4d4e58]">Exam or target name
            <input autoFocus value={targetDraft.examName} onChange={(event) => onChange({ ...targetDraft, examName: event.target.value })} placeholder="e.g. NEET 2027, UPSC Prelims, AWS Certification" className="mt-2 w-full rounded-xl border border-[#ddd7ca] bg-[#faf8f2] px-4 py-3 text-sm outline-none focus:border-[#218b7d]" data-testid="input-custom-target-name" />
          </label>
          <label className="block text-xs font-semibold text-[#4d4e58]">Target / exam date <span className="font-normal text-[#99969a]">(optional)</span>
            <input type="date" value={targetDraft.examDate || ''} onChange={(event) => onChange({ ...targetDraft, examDate: event.target.value })} className="mt-2 w-full rounded-xl border border-[#ddd7ca] bg-[#faf8f2] px-4 py-3 text-sm outline-none focus:border-[#218b7d]" data-testid="input-custom-target-date" />
          </label>
          <label className="block text-xs font-semibold text-[#4d4e58]">Preparation goal
            <textarea value={targetDraft.goal} onChange={(event) => onChange({ ...targetDraft, goal: event.target.value })} placeholder="e.g. Score 650+ and finish the full syllabus with weekly mocks" className="mt-2 min-h-[82px] w-full resize-y rounded-xl border border-[#ddd7ca] bg-[#faf8f2] px-4 py-3 text-sm outline-none focus:border-[#218b7d]" data-testid="input-custom-target-goal" />
          </label>
          <label className="block text-xs font-semibold text-[#4d4e58]">Score, rank, or benchmark <span className="font-normal text-[#99969a]">(optional)</span>
            <input value={targetDraft.targetScore || ''} onChange={(event) => onChange({ ...targetDraft, targetScore: event.target.value })} placeholder="e.g. 650+, Rank under 500, Pass on first attempt" className="mt-2 w-full rounded-xl border border-[#ddd7ca] bg-[#faf8f2] px-4 py-3 text-sm outline-none focus:border-[#218b7d]" data-testid="input-custom-target-benchmark" />
          </label>
          <label className="block text-xs font-semibold text-[#4d4e58]">Additional details <span className="font-normal text-[#99969a]">(optional)</span>
            <textarea value={targetDraft.details || ''} onChange={(event) => onChange({ ...targetDraft, details: event.target.value })} placeholder="Subjects, milestones, or context you want to keep close" className="mt-2 min-h-[72px] w-full resize-y rounded-xl border border-[#ddd7ca] bg-[#faf8f2] px-4 py-3 text-sm outline-none focus:border-[#218b7d]" data-testid="input-custom-target-details" />
          </label>
        </div>
        {targetError && <div className="mt-4 rounded-xl bg-[#fce5df] px-3 py-2 text-xs text-[#b5503f]" role="alert">{targetError}</div>}
        <div className="mt-6 flex justify-end gap-2"><Button tone="outline" onClick={onClose} testId="button-cancel-custom-target">Cancel</Button><Button tone="teal" onClick={onSave} testId="button-save-custom-target">{targetSaving ? 'Saving…' : 'Save target'}</Button></div>
      </Modal>}
    </>
  );
}

function LegacySettingsPage() {
  const { user, profileName, logOut } = useAuth();
  const [target, setTarget] = useState('NEET');
  const [customTarget, setCustomTarget] = useState<CustomPreparationTarget | null>(null);
  const [targetDraft, setTargetDraft] = useState<CustomPreparationTarget>({ examName: '', examDate: '', goal: '', targetScore: '', details: '' });
  const [targetOpen, setTargetOpen] = useState(false);
  const [targetSaving, setTargetSaving] = useState(false);
  const [targetMessage, setTargetMessage] = useState('');
  const [targetError, setTargetError] = useState('');
  const [daylight, setDaylight] = useState(true);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState('');
  const [deleteState, setDeleteState] = useState<'idle' | 'deleting' | 'error'>('idle');
  const [deleteError, setDeleteError] = useState('');
  useEffect(() => {
    if (!user) return;
    void getCustomPreparationTarget(user.uid).then((savedTarget) => {
      setCustomTarget(savedTarget);
      if (savedTarget) setTargetDraft(savedTarget);
    }).catch(() => setTargetError('We could not load your preparation target.'));
  }, [user]);
  const updatePreference = (data: { examTarget?: string; daylight?: boolean }) => {
    if (user) void saveUserProfile(user.uid, data);
  };
  const openTargetEditor = () => {
    setTargetDraft(customTarget || { examName: '', examDate: '', goal: '', targetScore: '', details: '' });
    setTargetMessage('');
    setTargetError('');
    setTargetOpen(true);
  };
  async function saveTarget() {
    if (!user) return;
    const examName = targetDraft.examName.trim();
    const goal = targetDraft.goal.trim();
    if (!examName || !goal) {
      setTargetError('Add an exam name and preparation goal before saving.');
      return;
    }
    setTargetSaving(true);
    setTargetError('');
    setTargetMessage('');
    const cleanedTarget: CustomPreparationTarget = {
      examName,
      goal,
      ...(targetDraft.examDate ? { examDate: targetDraft.examDate } : {}),
      ...(targetDraft.targetScore?.trim() ? { targetScore: targetDraft.targetScore.trim() } : {}),
      ...(targetDraft.details?.trim() ? { details: targetDraft.details.trim() } : {}),
    };
    try {
      await saveCustomPreparationTarget(user.uid, cleanedTarget);
      setCustomTarget(cleanedTarget);
      setTargetDraft(cleanedTarget);
      setTargetOpen(false);
      setTargetMessage('Your preparation target is saved and now guides your dashboard.');
    } catch {
      setTargetError('We could not save your target. Please try again.');
    } finally {
      setTargetSaving(false);
    }
  }
  async function removeTarget() {
    if (!user) return;
    setTargetSaving(true);
    setTargetError('');
    try {
      await deleteCustomPreparationTarget(user.uid);
      setCustomTarget(null);
      setTargetDraft({ examName: '', examDate: '', goal: '', targetScore: '', details: '' });
      setTargetMessage('Custom target removed. You can create a new one whenever you are ready.');
    } catch {
      setTargetError('We could not remove your target. Please try again.');
    } finally {
      setTargetSaving(false);
    }
  }
  async function confirmDeleteAccount() {
    if (deleteConfirmation !== 'DELETE') return;
    setDeleteState('deleting');
    setDeleteError('');
    try {
      await deleteMyAccount();
      await logOut();
      window.location.assign('/');
    } catch (error) {
      setDeleteState('error');
      setDeleteError(error instanceof Error ? error.message : 'We could not delete your account. Please try again.');
    }
  }
  return <div className="page-enter mx-auto w-full max-w-[900px] p-5 md:p-10"><PageIntro eyebrow="Make it yours" title="Settings" description="A few quiet controls for your study environment." /><div className="space-y-4"><section className="soft-card rounded-2xl border border-[#e6e1d7] bg-[#fffdfa] p-6"><h2 className="display text-lg font-bold">Account</h2><div className="mt-5 flex items-center gap-4"><div className="grid h-12 w-12 place-items-center rounded-full bg-[#ef725b] font-semibold text-white">{(profileName || user?.email || 'ST').slice(0, 2).toUpperCase()}</div><div><div className="text-sm font-semibold">{profileName || 'Student'}</div><div className="mt-1 text-xs text-[#858690]">{user?.email}</div></div></div></section><section className="soft-card rounded-2xl border border-[#e6e1d7] bg-[#fffdfa] p-6"><h2 className="display text-lg font-bold">Appearance</h2><div className="mt-5 flex items-center justify-between rounded-xl bg-[#f4f1e9] p-4"><div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-xl bg-[#fff7d9] text-[#c09500]"><Moon size={17} /></div><div><div className="text-sm font-medium">Daylight desk</div><div className="text-[11px] text-[#858690]">Keep the atmosphere gentle</div></div></div><button onClick={() => { setDaylight(!daylight); updatePreference({ daylight: !daylight }); }} className={`h-7 w-12 rounded-full p-1 transition-colors ${daylight ? 'bg-[#218b7d]' : 'bg-[#b8b5ad]'}`} data-testid="button-toggle-daylight"><span className={`block h-5 w-5 rounded-full bg-white transition-transform ${daylight ? 'translate-x-5' : ''}`} /></button></div></section><section className="soft-card rounded-2xl border border-[#e6e1d7] bg-[#fffdfa] p-6"><h2 className="display text-lg font-bold">Exam target</h2><div className="mt-5 grid gap-3 sm:grid-cols-2">{['NEET','JEE Advanced'].map((name) => <button key={name} onClick={() => { setTarget(name); updatePreference({ examTarget: name }); }} className={`rounded-xl border p-4 text-left transition-colors ${target === name ? 'border-[#218b7d] bg-[#e7f2ee]' : 'border-[#e5dfd4] hover:bg-[#f4f1e9]'}`} data-testid={`button-target-${name.toLowerCase().replace(' ','-')}`}><div className="text-sm font-semibold">{name}</div><div className="mt-1 text-[11px] text-[#858690]">{name === 'NEET' ? 'Medical entrance' : 'Engineering entrance'}</div></button>)}</div></section><section className="rounded-2xl border border-[#f1cfc6] bg-[#fff9f7] p-6"><div className="flex items-start gap-4"><div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#fce5df] text-[#ef725b]"><Trash2 size={18} /></div><div className="min-w-0 flex-1"><h2 className="display text-lg font-bold text-[#8e4034]">Delete my account</h2><p className="mt-2 max-w-xl text-sm leading-6 text-[#8d716c]">Permanently remove your account, profile, and all study records. This cannot be undone.</p><button onClick={() => { setDeleteOpen(true); setDeleteConfirmation(''); setDeleteState('idle'); setDeleteError(''); }} className="mt-5 rounded-full border border-[#e7a99d] px-4 py-2.5 text-xs font-semibold text-[#b5503f] transition-colors hover:bg-[#fce5df]" data-testid="button-delete-account">Delete My Account</button></div></div></section></div>{deleteOpen && <Modal title="Delete your account?" onClose={() => deleteState !== 'deleting' && setDeleteOpen(false)}><p className="text-sm leading-6 text-[#777984]">This permanently deletes your profile and every study record. You will be logged out afterwards.</p><label className="mt-5 block text-xs font-semibold text-[#4d4e58]">Type DELETE to confirm</label><input autoFocus value={deleteConfirmation} onChange={(event) => setDeleteConfirmation(event.target.value)} className="mt-2 w-full rounded-xl border border-[#ddd7ca] bg-[#faf8f2] px-4 py-3 text-sm uppercase outline-none focus:border-[#ef725b]" data-testid="input-delete-account-confirmation" />{deleteError && <div className="mt-3 rounded-xl bg-[#fce5df] px-3 py-2 text-xs text-[#b5503f]" role="alert">{deleteError}</div>}<div className="mt-5 flex justify-end gap-2"><Button tone="outline" onClick={() => setDeleteOpen(false)} testId="button-cancel-delete-account">Keep my account</Button><Button tone="coral" onClick={() => void confirmDeleteAccount()} testId="button-confirm-delete-account">{deleteState === 'deleting' ? 'Deleting…' : 'Permanently delete'}</Button></div></Modal>}</div>;
}

function SettingsPage() {
  const { user, profileName, logOut } = useAuth();
  const [customTarget, setCustomTarget] = useState<CustomPreparationTarget | null>(null);
  const [targetDraft, setTargetDraft] = useState<CustomPreparationTarget>({ examName: '', examDate: '', goal: '', targetScore: '', details: '' });
  const [targetOpen, setTargetOpen] = useState(false);
  const [targetSaving, setTargetSaving] = useState(false);
  const [targetMessage, setTargetMessage] = useState('');
  const [targetError, setTargetError] = useState('');
  const [daylight, setDaylight] = useState(true);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState('');
  const [deleteState, setDeleteState] = useState<'idle' | 'deleting' | 'error'>('idle');
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    if (!user) return;
    void getCustomPreparationTarget(user.uid).then((savedTarget) => {
      setCustomTarget(savedTarget);
      if (savedTarget) setTargetDraft(savedTarget);
    }).catch(() => setTargetError('We could not load your preparation target.'));
  }, [user]);

  const openTargetEditor = () => {
    setTargetDraft(customTarget || { examName: '', examDate: '', goal: '', targetScore: '', details: '' });
    setTargetMessage('');
    setTargetError('');
    setTargetOpen(true);
  };

  async function saveTarget() {
    if (!user) return;
    const examName = targetDraft.examName.trim();
    const goal = targetDraft.goal.trim();
    if (!examName || !goal) {
      setTargetError('Add an exam name and preparation goal before saving.');
      return;
    }
    setTargetSaving(true);
    setTargetError('');
    const cleanedTarget: CustomPreparationTarget = {
      examName,
      goal,
      ...(targetDraft.examDate ? { examDate: targetDraft.examDate } : {}),
      ...(targetDraft.targetScore?.trim() ? { targetScore: targetDraft.targetScore.trim() } : {}),
      ...(targetDraft.details?.trim() ? { details: targetDraft.details.trim() } : {}),
    };
    try {
      await saveCustomPreparationTarget(user.uid, cleanedTarget);
      setCustomTarget(cleanedTarget);
      setTargetDraft(cleanedTarget);
      setTargetOpen(false);
      setTargetMessage('Your preparation target is saved and now guides your dashboard.');
    } catch {
      setTargetError('We could not save your target. Please try again.');
    } finally {
      setTargetSaving(false);
    }
  }

  async function removeTarget() {
    if (!user) return;
    setTargetSaving(true);
    setTargetError('');
    try {
      await deleteCustomPreparationTarget(user.uid);
      setCustomTarget(null);
      setTargetDraft({ examName: '', examDate: '', goal: '', targetScore: '', details: '' });
      setTargetMessage('Custom target removed. You can create a new one whenever you are ready.');
    } catch {
      setTargetError('We could not remove your target. Please try again.');
    } finally {
      setTargetSaving(false);
    }
  }

  async function confirmDeleteAccount() {
    if (deleteConfirmation !== 'DELETE') return;
    setDeleteState('deleting');
    setDeleteError('');
    try {
      await deleteMyAccount();
      await logOut();
      window.location.assign('/');
    } catch (error) {
      setDeleteState('error');
      setDeleteError(error instanceof Error ? error.message : 'We could not delete your account. Please try again.');
    }
  }

  const updatePreference = (data: { daylight?: boolean }) => {
    if (user) void saveUserProfile(user.uid, data);
  };

  return (
    <div className="page-enter mx-auto w-full max-w-[900px] p-5 md:p-10">
      <PageIntro eyebrow="Make it yours" title="Settings" description="A few quiet controls for your study environment." />
      <div className="space-y-4">
        <section className="soft-card rounded-2xl border border-[#e6e1d7] bg-[#fffdfa] p-6">
          <h2 className="display text-lg font-bold">Account</h2>
          <div className="mt-5 flex items-center gap-4">
            <div className="grid h-12 w-12 place-items-center rounded-full bg-[#ef725b] font-semibold text-white">{(profileName || user?.email || 'ST').slice(0, 2).toUpperCase()}</div>
            <div><div className="text-sm font-semibold">{profileName || 'Student'}</div><div className="mt-1 text-xs text-[#858690]">{user?.email}</div></div>
          </div>
        </section>
        <CustomTargetSettings
          target={customTarget}
          targetDraft={targetDraft}
          targetOpen={targetOpen}
          targetSaving={targetSaving}
          targetMessage={targetMessage}
          targetError={targetError}
          onOpen={openTargetEditor}
          onClose={() => !targetSaving && setTargetOpen(false)}
          onSave={() => void saveTarget()}
          onDelete={() => void removeTarget()}
          onChange={setTargetDraft}
        />
        <section className="soft-card rounded-2xl border border-[#e6e1d7] bg-[#fffdfa] p-6">
          <h2 className="display text-lg font-bold">Appearance</h2>
          <div className="mt-5 flex items-center justify-between rounded-xl bg-[#f4f1e9] p-4">
            <div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-xl bg-[#fff7d9] text-[#c09500]"><Moon size={17} /></div><div><div className="text-sm font-medium">Daylight desk</div><div className="text-[11px] text-[#858690]">Keep the atmosphere gentle</div></div></div>
            <button onClick={() => { setDaylight(!daylight); updatePreference({ daylight: !daylight }); }} className={`h-7 w-12 rounded-full p-1 transition-colors ${daylight ? 'bg-[#218b7d]' : 'bg-[#b8b5ad]'}`} data-testid="button-toggle-daylight"><span className={`block h-5 w-5 rounded-full bg-white transition-transform ${daylight ? 'translate-x-5' : ''}`} /></button>
          </div>
        </section>
        <section className="rounded-2xl border border-[#f1cfc6] bg-[#fff9f7] p-6">
          <div className="flex items-start gap-4">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#fce5df] text-[#ef725b]"><Trash2 size={18} /></div>
            <div className="min-w-0 flex-1">
              <h2 className="display text-lg font-bold text-[#8e4034]">Delete my account</h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-[#8d716c]">Permanently remove your account, profile, and all study records. This cannot be undone.</p>
              <button onClick={() => { setDeleteOpen(true); setDeleteConfirmation(''); setDeleteState('idle'); setDeleteError(''); }} className="mt-5 rounded-full border border-[#e7a99d] px-4 py-2.5 text-xs font-semibold text-[#b5503f] transition-colors hover:bg-[#fce5df]" data-testid="button-delete-account">Delete My Account</button>
            </div>
          </div>
        </section>
      </div>
      {deleteOpen && <Modal title="Delete your account?" onClose={() => deleteState !== 'deleting' && setDeleteOpen(false)}>
        <p className="text-sm leading-6 text-[#777984]">This permanently deletes your profile and every study record. You will be logged out afterwards.</p>
        <label className="mt-5 block text-xs font-semibold text-[#4d4e58]">Type DELETE to confirm</label>
        <input autoFocus value={deleteConfirmation} onChange={(event) => setDeleteConfirmation(event.target.value)} className="mt-2 w-full rounded-xl border border-[#ddd7ca] bg-[#faf8f2] px-4 py-3 text-sm uppercase outline-none focus:border-[#ef725b]" data-testid="input-delete-account-confirmation" />
        {deleteError && <div className="mt-3 rounded-xl bg-[#fce5df] px-3 py-2 text-xs text-[#b5503f]" role="alert">{deleteError}</div>}
        <div className="mt-5 flex justify-end gap-2"><Button tone="outline" onClick={() => setDeleteOpen(false)} testId="button-cancel-delete-account">Keep my account</Button><Button tone="coral" onClick={() => void confirmDeleteAccount()} testId="button-confirm-delete-account">{deleteState === 'deleting' ? 'Deleting…' : 'Permanently delete'}</Button></div>
      </Modal>}
    </div>
  );
}

function Admin() {
  const [, setLocation] = useLocation();
  const { user, isAdmin } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [settings, setSettings] = useState<PlatformSettings>({ siteName: '', announcement: '', supportEmail: '', maintenanceMode: false });
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [userDraft, setUserDraft] = useState({ displayName: '', examTarget: 'NEET', dailyGoalMinutes: 240 });
  const [userToDelete, setUserToDelete] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    if (!user || !isAdmin) return;
    setLoading(true);
    void Promise.all([listUsers(), getPlatformSettings()]).then(([nextUsers, nextSettings]) => {
      setUsers(nextUsers);
      setSettings(nextSettings);
      setError('');
    }).catch(() => setError('We could not load the admin workspace. Check your Firebase rules and try again.')).finally(() => setLoading(false));
  }, [isAdmin, user]);
  useEffect(() => {
    const selected = users.find((item) => item.uid === selectedUid);
    if (selected) setUserDraft({ displayName: selected.displayName, examTarget: selected.examTarget, dailyGoalMinutes: selected.dailyGoalMinutes });
  }, [selectedUid, users]);
  useEffect(() => {
    if (!isAdmin) setLocation('/app/today');
  }, [isAdmin, setLocation]);
  if (!isAdmin) return null;
  async function saveUser() {
    if (!selectedUid) return;
    setSaving(true); setMessage(''); setError('');
    try {
      await updateManagedUser(selectedUid, { displayName: userDraft.displayName.trim() || 'Student', examTarget: userDraft.examTarget, dailyGoalMinutes: Math.max(1, Number(userDraft.dailyGoalMinutes) || 240) });
      setUsers(await listUsers());
      setMessage('User profile updated.');
    } catch {
      setError('That profile could not be updated.');
    } finally { setSaving(false); }
  }
  async function removeUser() {
    if (!userToDelete) return;
    setSaving(true); setMessage(''); setError('');
    try {
      await deleteUserAccount(userToDelete.uid);
      setUsers((current) => current.filter((item) => item.uid !== userToDelete.uid));
      if (selectedUid === userToDelete.uid) setSelectedUid(null);
      setUserToDelete(null);
      setMessage('User account and study data deleted.');
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'That account could not be deleted.');
    } finally { setSaving(false); }
  }
  async function saveSettings() {
    setSaving(true); setMessage(''); setError('');
    try {
      await savePlatformSettings(settings);
      setMessage('Site settings saved.');
    } catch {
      setError('Site settings could not be saved.');
    } finally { setSaving(false); }
  }
  if (loading) return <div className="page-enter mx-auto w-full max-w-[900px] p-5 md:p-10"><EmptyState icon={ShieldCheck} title="Checking permissions" text="Verifying the protected workspace." /></div>;
  const selectedUser = users.find((item) => item.uid === selectedUid);
  return <div className="page-enter mx-auto w-full max-w-[1180px] p-5 md:p-10"><PageIntro eyebrow="Protected surface" title="Admin panel" description="Manage the people and content behind Aspirantos." action={<div className="flex items-center gap-2 rounded-full bg-[#e8f2ee] px-4 py-2 font-mono text-[10px] uppercase tracking-wider text-[#218b7d]"><ShieldCheck size={13} /> Verified admin</div>} />{message && <div className="mb-5 rounded-xl bg-[#e5f1ed] px-4 py-3 text-xs text-[#218b7d]" role="status">{message}</div>}{error && <div className="mb-5 rounded-xl bg-[#fce5df] px-4 py-3 text-xs text-[#b5503f]" role="alert">{error}</div>}<div className="grid gap-4 sm:grid-cols-3"><MetricCard label="Registered users" value={String(users.length)} detail="Firestore-backed accounts" icon={Users} /><MetricCard label="Admin access" value="Protected" detail="Claims or admins collection" icon={ShieldCheck} tint="yellow" /><MetricCard label="Site content" value="Ready" detail="Platform settings available" icon={Settings} tint="coral" /></div><div className="mt-5 grid gap-5 xl:grid-cols-[1.2fr_.8fr]"><section className="soft-card overflow-hidden rounded-2xl border border-[#e6e1d7] bg-[#fffdfa]"><div className="flex items-center justify-between border-b border-[#eee9df] p-6"><div><h2 className="display text-xl font-bold">Registered users</h2><p className="mt-1 text-xs text-[#858690]">Edit study preferences or permanently remove an account.</p></div><Users size={19} className="text-[#218b7d]" /></div><div className="divide-y divide-[#eee9df]">{users.length ? users.map((managedUser) => <div key={managedUser.uid} className={`flex flex-wrap items-center gap-3 p-4 transition-colors ${selectedUid === managedUser.uid ? 'bg-[#f3f7f1]' : 'hover:bg-[#faf8f2]'}`}><div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#ef725b] text-xs font-bold text-white">{managedUser.displayName.slice(0, 2).toUpperCase()}</div><div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold text-[#303244]">{managedUser.displayName}</div><div className="truncate text-[11px] text-[#858690]">{managedUser.email} · {managedUser.examTarget}</div></div>{managedUser.uid === user?.uid ? <span className="rounded-full bg-[#fff3c9] px-2.5 py-1 text-[10px] font-semibold text-[#9a7600]">You</span> : <button onClick={() => setUserToDelete(managedUser)} className="rounded-lg p-2 text-[#b5503f] hover:bg-[#fce5df]" title="Delete account" data-testid={`button-admin-delete-${managedUser.uid}`}><Trash2 size={16} /></button>}<button onClick={() => setSelectedUid(managedUser.uid)} className="rounded-full border border-[#d9d2c7] px-3 py-2 text-[11px] font-semibold text-[#4f5360] hover:bg-[#f1eee6]" data-testid={`button-admin-edit-${managedUser.uid}`}>Edit</button></div>) : <EmptyState icon={Users} title="No users yet" text="Registered accounts will appear here." />}</div></section><div className="space-y-5"><section className="soft-card rounded-2xl border border-[#e6e1d7] bg-[#fffdfa] p-6"><div className="flex items-center justify-between"><div><h2 className="display text-xl font-bold">Site settings</h2><p className="mt-1 text-xs text-[#858690]">Control the site-wide message and support details.</p></div><Settings size={18} className="text-[#ef725b]" /></div><label className="mt-5 block text-xs font-semibold">Site name<input value={settings.siteName} onChange={(event) => setSettings({ ...settings, siteName: event.target.value })} className="mt-2 w-full rounded-xl border border-[#ddd7ca] bg-[#faf8f2] px-3 py-2.5 text-sm outline-none focus:border-[#218b7d]" data-testid="input-admin-site-name" /></label><label className="mt-4 block text-xs font-semibold">Announcement<textarea value={settings.announcement} onChange={(event) => setSettings({ ...settings, announcement: event.target.value })} className="mt-2 min-h-24 w-full resize-y rounded-xl border border-[#ddd7ca] bg-[#faf8f2] px-3 py-2.5 text-sm outline-none focus:border-[#218b7d]" placeholder="Optional message for learners" data-testid="input-admin-announcement" /></label><label className="mt-4 block text-xs font-semibold">Support email<input type="email" value={settings.supportEmail} onChange={(event) => setSettings({ ...settings, supportEmail: event.target.value })} className="mt-2 w-full rounded-xl border border-[#ddd7ca] bg-[#faf8f2] px-3 py-2.5 text-sm outline-none focus:border-[#218b7d]" data-testid="input-admin-support-email" /></label><label className="mt-4 flex items-center justify-between rounded-xl bg-[#f4f1e9] p-3 text-xs font-semibold">Maintenance mode<button type="button" onClick={() => setSettings({ ...settings, maintenanceMode: !settings.maintenanceMode })} className={`h-7 w-12 rounded-full p-1 transition-colors ${settings.maintenanceMode ? 'bg-[#ef725b]' : 'bg-[#b8b5ad]'}`} data-testid="button-admin-maintenance"><span className={`block h-5 w-5 rounded-full bg-white transition-transform ${settings.maintenanceMode ? 'translate-x-5' : ''}`} /></button></label><div className="mt-5 flex justify-end"><Button onClick={() => void saveSettings()} testId="button-save-admin-settings">{saving ? 'Saving…' : 'Save site settings'}</Button></div></section>{selectedUser && <section className="soft-card rounded-2xl border border-[#e6e1d7] bg-[#fffdfa] p-6"><div className="flex items-center justify-between"><div><h2 className="display text-xl font-bold">Edit user</h2><p className="mt-1 truncate text-xs text-[#858690]">{selectedUser.email}</p></div><button onClick={() => setSelectedUid(null)} className="rounded-lg p-2 text-[#858690] hover:bg-[#f0ece5]" aria-label="Close edit user"><X size={17} /></button></div><label className="mt-5 block text-xs font-semibold">Display name<input value={userDraft.displayName} onChange={(event) => setUserDraft({ ...userDraft, displayName: event.target.value })} className="mt-2 w-full rounded-xl border border-[#ddd7ca] bg-[#faf8f2] px-3 py-2.5 text-sm outline-none focus:border-[#218b7d]" /></label><label className="mt-4 block text-xs font-semibold">Exam target<select value={userDraft.examTarget} onChange={(event) => setUserDraft({ ...userDraft, examTarget: event.target.value })} className="mt-2 w-full rounded-xl border border-[#ddd7ca] bg-[#faf8f2] px-3 py-2.5 text-sm outline-none focus:border-[#218b7d]"><option>NEET</option><option>JEE Advanced</option></select></label><label className="mt-4 block text-xs font-semibold">Daily goal (minutes)<input type="number" min="1" value={userDraft.dailyGoalMinutes} onChange={(event) => setUserDraft({ ...userDraft, dailyGoalMinutes: Number(event.target.value) })} className="mt-2 w-full rounded-xl border border-[#ddd7ca] bg-[#faf8f2] px-3 py-2.5 text-sm outline-none focus:border-[#218b7d]" /></label><div className="mt-5 flex justify-end"><Button onClick={() => void saveUser()} testId="button-save-admin-user">{saving ? 'Saving…' : 'Save user'}</Button></div></section>}</div></div>{userToDelete && <Modal title="Delete this user?" onClose={() => !saving && setUserToDelete(null)}><p className="text-sm leading-6 text-[#777984]">This permanently removes <strong>{userToDelete.email}</strong>, their profile, and all study records. This cannot be undone.</p><div className="mt-5 flex justify-end gap-2"><Button tone="outline" onClick={() => setUserToDelete(null)} testId="button-cancel-admin-delete">Cancel</Button><Button tone="coral" onClick={() => void removeUser()} testId="button-confirm-admin-delete">{saving ? 'Deleting…' : 'Delete user'}</Button></div></Modal>}</div>;
}

function Landing() {
  const [, setLocation] = useLocation();
  const { user, profileName, signIn, signUp } = useAuth();
  const [mode, setMode] = useState<'login' | 'signup' | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) setLocation('/app/today');
  }, [setLocation, user]);

  async function submitAuth() {
    setError('');
    const normalizedEmail = email.trim();
    if (!normalizedEmail) {
      setError('Enter your email address.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError('Enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Enter your password.');
      return;
    }
    if (mode === 'signup' && password.length < 6) {
      setError('Use a password with at least six characters.');
      return;
    }
    if (mode === 'signup' && !name.trim()) {
      setError('Enter your name.');
      return;
    }
    setSubmitting(true);
    try {
      if (mode === 'signup') await signUp(name, normalizedEmail, password);
      else await signIn(normalizedEmail, password);
      setLocation('/app/today');
    } catch (authError) {
      const errorValue = authError as { code?: string; message?: string } | null;
      const code = errorValue?.code || errorValue?.message || '';
      const alreadyExists = code.includes('auth/email-already-in-use');
      if (alreadyExists) setMode('login');
      setError(
        code.includes('auth/invalid-credential') ||
        code.includes('auth/user-not-found') ||
        code.includes('auth/wrong-password')
          ? 'That email or password did not match.'
          : alreadyExists
            ? 'This email already has an account. The form switched to Log in.'
            : code.includes('auth/invalid-email')
              ? 'Enter a valid email address.'
              : code.includes('auth/missing-password')
                ? 'Enter your password.'
                : code.includes('auth/weak-password')
                  ? 'Use a password with at least six characters.'
                  : code.includes('auth/operation-not-allowed')
                    ? 'Email/password accounts are not enabled for this Firebase project yet.'
                    : code.includes('auth/network-request-failed')
                      ? 'Check your internet connection and try again.'
                      : code.includes('auth/too-many-requests')
                        ? 'Too many attempts. Wait a moment and try again.'
                        : code.includes('auth/unauthorized-domain')
                          ? 'This preview domain is not authorized in Firebase yet.'
                          : 'We could not open your study room. Check your details and try again.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return <div className="noise min-h-[100dvh] overflow-hidden bg-[#faf8f2] text-[#202436]"><header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6 md:px-10"><Logo /><div className="flex items-center gap-3"><button onClick={() => { setMode('login'); setError(''); }} className="hidden text-xs font-semibold text-[#696b77] sm:block" data-testid="button-show-login">Log in</button><Button tone="teal" onClick={() => { setMode('signup'); setError(''); }} testId="button-show-signup">Start free <ArrowRight size={14} /></Button></div></header><main className="mx-auto max-w-7xl px-6 pb-20 pt-12 md:px-10 md:pt-20"><div className="grid items-center gap-14 lg:grid-cols-[1.05fr_.95fr]"><div className="rise"><div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#ddd7ca] bg-[#fffdfa] px-3 py-2 font-mono text-[10px] uppercase tracking-[.14em] text-[#378f83]"><span className="h-1.5 w-1.5 rounded-full bg-[#ef725b]" /> Your study, made visible</div><h1 className="display max-w-2xl text-[52px] font-bold leading-[.96] md:text-[78px]">Make room for the work that <span className="text-[#218b7d]">changes everything.</span></h1><p className="mt-7 max-w-lg text-base leading-7 text-[#747681]">A personal study operating system for the hours between intention and your dream college. Plan less. Return often. See yourself getting there.</p><div className="mt-8 flex flex-wrap gap-3"><Button tone="teal" onClick={() => setMode('signup')} testId="button-landing-enter">Enter your study OS <ArrowRight size={16} /></Button><button onClick={() => setMode('signup')} className="rounded-full border border-[#d9d2c7] px-5 py-3 text-xs font-semibold hover:bg-white" data-testid="button-landing-demo">See how it feels</button></div><div className="mt-10 flex items-center gap-3 text-xs text-[#858690]"><div className="flex -space-x-2"><span className="grid h-7 w-7 place-items-center rounded-full border-2 border-[#faf8f2] bg-[#ef725b] text-[9px] font-bold text-white">RK</span><span className="grid h-7 w-7 place-items-center rounded-full border-2 border-[#faf8f2] bg-[#f6c326] text-[9px] font-bold">AM</span><span className="grid h-7 w-7 place-items-center rounded-full border-2 border-[#faf8f2] bg-[#218b7d] text-[9px] font-bold text-white">VS</span></div><span>Built for the long game.</span></div></div><div className="relative rise [animation-delay:.1s]"><div className="absolute -inset-10 rounded-full bg-[#f6c326]/15 blur-3xl" /><div className="relative rounded-[2rem] border border-[#e2dbcf] bg-[#fffdfa] p-4 shadow-[0_25px_80px_rgba(32,36,54,.12)] md:p-6"><div className="flex items-center justify-between border-b border-[#eee9df] pb-4"><Logo /><div className="grid h-8 w-8 place-items-center rounded-full bg-[#ef725b] text-[10px] font-bold text-white">AK</div></div><div className="mt-6 font-mono text-[9px] uppercase tracking-[.16em] text-[#378f83]">Sunday · today</div><h2 className="display mt-2 text-3xl font-bold">Good morning, {profileName || 'Student'}.</h2><div className="mt-5 grid grid-cols-2 gap-3">{[['3h 40m','Study time'],['1 / 4','Tasks done'],['0 days','Streak'],['266 days','NEET countdown']].map(([value,label]) => <div key={label} className="rounded-xl border border-[#ece6db] bg-[#fcfaf5] p-3"><div className="display text-xl font-bold">{value}</div><div className="mt-1 text-[10px] text-[#898b94]">{label}</div></div>)}</div><div className="mt-4 rounded-xl bg-[#20263b] p-5 text-white"><div className="font-mono text-[9px] uppercase tracking-[.16em] text-[#f6c326]">North star</div><div className="display mt-5 text-xl font-bold">AIIMS New Delhi</div><div className="mt-4 h-1.5 rounded-full bg-[#454a5b]"><div className="h-full w-[18%] rounded-full bg-[#f6c326]" /></div></div></div></div></div><div className="mt-24 grid gap-5 border-t border-[#e3ddd1] pt-8 md:grid-cols-3"><div><div className="font-mono text-[10px] text-[#ef725b]">01 / Intention</div><h3 className="display mt-3 text-2xl font-bold">Start with today.</h3><p className="mt-2 text-sm leading-6 text-[#80818a]">Turn a big exam into one honest, doable plan.</p></div><div><div className="font-mono text-[10px] text-[#218b7d]">02 / Rhythm</div><h3 className="display mt-3 text-2xl font-bold">Return to the room.</h3><p className="mt-2 text-sm leading-6 text-[#80818a]">Focus blocks and gentle structure make starting easier.</p></div><div><div className="font-mono text-[10px] text-[#b48a00]">03 / Evidence</div><h3 className="display mt-3 text-2xl font-bold">Watch it add up.</h3><p className="mt-2 text-sm leading-6 text-[#80818a]">Progress is less a feeling when you can see the work.</p></div></div></main>{mode && <Modal title={mode === 'signup' ? 'Begin your study OS' : 'Welcome back'} onClose={() => { setMode(null); setError(''); }}><p className="text-sm leading-6 text-[#777984]">{mode === 'signup' ? 'Create a calm place for your preparation. Your plans will follow you across devices.' : 'Pick up where you left off.'}</p>{mode === 'signup' && <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" className="mt-5 w-full rounded-xl border border-[#ddd7ca] bg-[#faf8f2] px-4 py-3 text-sm outline-none focus:border-[#218b7d]" data-testid="input-signup-name" />}<input value={email} onChange={(event) => setEmail(event.target.value)} type="email" placeholder="Email address" className="mt-3 w-full rounded-xl border border-[#ddd7ca] bg-[#faf8f2] px-4 py-3 text-sm outline-none focus:border-[#218b7d]" data-testid="input-auth-email" /><input value={password} onChange={(event) => setPassword(event.target.value)} type="password" placeholder="Password" className="mt-3 w-full rounded-xl border border-[#ddd7ca] bg-[#faf8f2] px-4 py-3 text-sm outline-none focus:border-[#218b7d]" data-testid="input-auth-password" />{error && <div className="mt-3 rounded-xl bg-[#fce5df] px-3 py-2 text-xs text-[#b5503f]" role="alert">{error}</div>}<div className="mt-5 flex items-center justify-between gap-3"><button onClick={() => { setMode(mode === 'signup' ? 'login' : 'signup'); setError(''); }} className="text-xs font-semibold text-[#218b7d]">{mode === 'signup' ? 'Already have an account?' : 'Create an account'}</button><Button tone="teal" onClick={() => void submitAuth()} testId="button-complete-auth">{submitting ? 'Opening…' : mode === 'signup' ? 'Create my workspace' : 'Log in'} <ArrowRight size={14} /></Button></div></Modal>}</div>;
}

function Router() {
  return <Switch><Route path="/" component={Landing} /><Route path="/app/today"><AppShell><Today /></AppShell></Route><Route path="/app/tasks"><AppShell><Tasks /></AppShell></Route><Route path="/app/timetable"><AppShell><Timetable /></AppShell></Route><Route path="/app/calendar"><AppShell><CalendarPage /></AppShell></Route><Route path="/app/focus"><AppShell><Focus /></AppShell></Route><Route path="/app/progress"><AppShell><Progress /></AppShell></Route><Route path="/app/mock-tests"><AppShell><SimplePractice type="/app/mock-tests" /></AppShell></Route><Route path="/app/mistakes"><AppShell><SimplePractice type="/app/mistakes" /></AppShell></Route><Route path="/app/revision"><AppShell><SimplePractice type="/app/revision" /></AppShell></Route><Route path="/app/goals"><AppShell><SimplePractice type="/app/goals" /></AppShell></Route><Route path="/app/journal"><AppShell><Journal /></AppShell></Route><Route path="/app/settings"><AppShell><SettingsPage /></AppShell></Route><Route path="/admin"><AppShell><Admin /></AppShell></Route><Route><Landing /></Route></Switch>;
}

function App() {
  return <QueryClientProvider client={queryClient}><TooltipProvider><AuthProvider><WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}><ErrorBoundary resetKey={location.pathname}><Router /></ErrorBoundary></WouterRouter></AuthProvider><Toaster /></TooltipProvider></QueryClientProvider>;
}

export default App;