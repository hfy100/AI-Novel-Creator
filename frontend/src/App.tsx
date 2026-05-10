import React, { Suspense, useState, useEffect, useCallback } from 'react';
import { BrowserRouter, Routes, Route, useNavigate, Link, useLocation } from 'react-router-dom';
import { BookOpen, Plus, Home } from 'lucide-react';
import { healthAPI } from './api/health';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorBoundary } from '@/components/shared/ErrorBoundary';

const HomePage = React.lazy(() => import('./pages/Home'));
const Project = React.lazy(() => import('./pages/Project'));
const Collect = React.lazy(() => import('./pages/Collect'));
const Interact = React.lazy(() => import('./pages/Interact'));
const Edit = React.lazy(() => import('./pages/Edit/index'));
const Characters = React.lazy(() => import('./pages/Characters'));
const Outline = React.lazy(() => import('./pages/Outline'));
const Worldbuilding = React.lazy(() => import('./pages/Worldbuilding'));
const Timeline = React.lazy(() => import('./pages/Timeline'));
const Settings = React.lazy(() => import('./pages/Settings'));

// ---- Loading skeleton ----
const PageSkeleton = () => (
  <div className="space-y-6 py-5">
    <Skeleton className="h-6 w-48" />
    <Skeleton className="h-4 w-full" />
    <Skeleton className="h-4 w-3/4" />
    <div className="mt-6 space-y-4">
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-24 w-full" />
    </div>
  </div>
);

// ---- Breadcrumb ----
const breadcrumbNameMap: Record<string, string> = {
  '': '首页',
  collect: '需求收集',
  characters: '角色管理',
  interact: '角色交互',
  edit: '内容编辑',
  outline: '大纲管理',
  worldbuilding: '世界观设定',
  timeline: '故事时间线',
};

const AppBreadcrumb: React.FC = () => {
  const location = useLocation();

  const pathSnippets = location.pathname.split('/').filter((i) => i);
  const items: { label: React.ReactNode; isLast: boolean }[] = [];

  items.push({ label: <Link to="/" className="flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors"><Home className="h-3.5 w-3.5" /> 首页</Link>, isLast: false });

  if (pathSnippets.length >= 2 && pathSnippets[0] === 'project') {
    items.push({
      label: <Link to={`/project/${pathSnippets[1]}`} className="text-muted-foreground hover:text-foreground transition-colors">项目</Link>,
      isLast: pathSnippets.length === 2,
    });
  }

  if (pathSnippets.length >= 3) {
    const subPage = pathSnippets[2];
    items.push({
      label: <span className="text-foreground">{breadcrumbNameMap[subPage] || subPage}</span>,
      isLast: true,
    });
  }

  return (
    <nav className="flex items-center gap-1.5 text-sm mb-4" aria-label="breadcrumb">
      {items.map((item, idx) => (
        <React.Fragment key={idx}>
          {idx > 0 && <span className="text-muted-foreground/50">/</span>}
          {item.label}
        </React.Fragment>
      ))}
    </nav>
  );
};

// ---- Header ----
const aiStatusConfig = {
  null: { variant: 'outline' as const, label: '检测中...', dotClass: 'bg-muted-foreground' },
  false: { variant: 'destructive' as const, label: 'AI 服务异常', dotClass: 'bg-destructive' },
  true: { variant: 'outline' as const, label: 'AI 服务正常', dotClass: 'bg-success' },
};

const AppHeader: React.FC = () => {
  const navigate = useNavigate();
  const [aiHealthy, setAiHealthy] = useState<boolean | null>(null);

  const checkHealth = useCallback(async () => {
    try {
      const data = await healthAPI.minimax();
      setAiHealthy(data.status === 'healthy');
    } catch {
      setAiHealthy(false);
    }
  }, []);

  useEffect(() => {
    checkHealth();
    const interval = setInterval(checkHealth, 60000);
    return () => clearInterval(interval);
  }, [checkHealth]);

  const statusKey = aiHealthy === null ? 'null' : aiHealthy ? 'true' : 'false';
  const status = aiStatusConfig[statusKey];

  return (
    <header className="flex items-center h-14 px-6 bg-primary text-primary-foreground border-b border-border/10 shrink-0">
      <div
        className="flex items-center gap-2 flex-1 cursor-pointer select-none"
        onClick={() => navigate('/')}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && navigate('/')}
      >
        <BookOpen className="h-5 w-5" />
        <h3 className="text-lg font-semibold tracking-tight m-0">
          多Agent小说创作平台
        </h3>

        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="inline-flex items-center gap-1 ml-3">
                <span className={`inline-block h-2 w-2 rounded-full ${status.dotClass}`} />
                <Badge variant={status.variant} className="text-[10px] px-1.5 py-0 h-4 leading-none">
                  AI
                </Badge>
              </span>
            </TooltipTrigger>
            <TooltipContent side="bottom">
              <p>{status.label}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      <Button
        variant="secondary"
        size="sm"
        onClick={() => navigate('/')}
        className="gap-1"
      >
        <Plus className="h-4 w-4" />
        新建项目
      </Button>
    </header>
  );
};

// ---- 404 ----
const NotFound: React.FC = () => (
  <div className="flex flex-col items-center justify-center gap-4 py-20">
    <div className="text-8xl font-bold text-muted-foreground/30 select-none">404</div>
    <h2 className="text-xl font-semibold">页面不存在</h2>
    <p className="text-sm text-muted-foreground">您访问的页面可能已被移除或地址有误</p>
    <Button asChild className="mt-2">
      <Link to="/">返回首页</Link>
    </Button>
  </div>
);

// ---- App ----
const App: React.FC = () => {
  return (
    <BrowserRouter>
      <TooltipProvider>
        <ErrorBoundary>
          <div className="flex flex-col min-h-screen bg-background text-foreground">
            <AppHeader />

            <main className="flex-1 px-6 md:px-12 py-5 min-h-[calc(100vh-134px)]">
              <AppBreadcrumb />
              <Suspense fallback={<PageSkeleton />}>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/project/:id" element={<Project />} />
                  <Route path="/project/:id/collect" element={<Collect />} />
                  <Route path="/project/:id/characters" element={<Characters />} />
                  <Route path="/project/:id/interact" element={<Interact />} />
                  <Route path="/project/:id/edit" element={<Edit />} />
                  <Route path="/project/:id/outline" element={<Outline />} />
                  <Route path="/project/:id/worldbuilding" element={<Worldbuilding />} />
                  <Route path="/project/:id/timeline" element={<Timeline />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </main>

            <footer className="text-center text-xs text-muted-foreground py-4 border-t border-border">
              多Agent协作小说创作平台 ©2026 - Powered by Minimax API
            </footer>
          </div>
        </ErrorBoundary>
      </TooltipProvider>
    </BrowserRouter>
  );
};

export default App;
