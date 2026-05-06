import React, { Suspense, Component, useState, useEffect, useCallback } from 'react';
import { BrowserRouter, Routes, Route, useNavigate, Link } from 'react-router-dom';
import { Layout, Typography, Button, Result, Breadcrumb, Skeleton, Tooltip, Badge } from 'antd';
import { BookOutlined, PlusOutlined, HomeOutlined } from '@ant-design/icons';
import { healthAPI } from './api/health';

const Home = React.lazy(() => import('./pages/Home'));
const Project = React.lazy(() => import('./pages/Project'));
const Collect = React.lazy(() => import('./pages/Collect'));
const Interact = React.lazy(() => import('./pages/Interact'));
const Edit = React.lazy(() => import('./pages/Edit/index'));
const Characters = React.lazy(() => import('./pages/Characters'));
const Outline = React.lazy(() => import('./pages/Outline'));
const Settings = React.lazy(() => import('./pages/Settings'));

const { Header, Content, Footer } = Layout;
const { Title } = Typography;

const PageSkeleton = () => (
  <div style={{ padding: '20px 0' }}>
    <Skeleton active paragraph={{ rows: 3 }} />
    <Skeleton active paragraph={{ rows: 6 }} style={{ marginTop: 24 }} />
  </div>
);

class ErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean; error: Error | null }
> {
  state = { hasError: false, error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <Result
          status="error"
          title="页面出错了"
          subTitle={this.state.error?.message || '发生了未知错误'}
          extra={[
            <Button key="reload" type="primary" onClick={this.handleReload}>
              刷新页面
            </Button>,
            <Button key="home" onClick={() => (window.location.href = '/')}>
              返回首页
            </Button>,
          ]}
        />
      );
    }
    return this.props.children;
  }
}

const breadcrumbNameMap: Record<string, string> = {
  '': '首页',
  collect: '需求收集',
  characters: '角色管理',
  interact: '角色交互',
  edit: '内容编辑',
  outline: '大纲管理',
};

const AppBreadcrumb: React.FC = () => {
  const { pathname } = window.location;

  const pathSnippets = pathname.split('/').filter((i) => i);
  const breadcrumbItems = [
    { title: <Link to="/"><HomeOutlined /> 首页</Link> },
  ];

  if (pathSnippets.length >= 2 && pathSnippets[0] === 'project') {
    breadcrumbItems.push({
      title: <Link to={`/project/${pathSnippets[1]}`}>项目</Link>,
    });
  }

  if (pathSnippets.length >= 3) {
    const subPage = pathSnippets[2];
    breadcrumbItems.push({
      title: <span>{breadcrumbNameMap[subPage] || subPage}</span>,
    });
  }

  return <Breadcrumb items={breadcrumbItems} style={{ marginBottom: 16 }} />;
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

  return (
    <Header style={{ display: 'flex', alignItems: 'center' }}>
      <div
        style={{ display: 'flex', alignItems: 'center', flex: 1, cursor: 'pointer' }}
        onClick={() => navigate('/')}
      >
        <BookOutlined style={{ fontSize: '24px', color: 'white', marginRight: '8px' }} />
        <Title level={3} style={{ color: 'white', margin: 0 }}>
          多Agent小说创作平台
        </Title>
        <Tooltip
          title={aiHealthy === null ? '检测中...' : aiHealthy ? 'AI 服务正常' : 'AI 服务异常'}
        >
          <Badge
            status={aiHealthy === null ? 'default' : aiHealthy ? 'success' : 'error'}
            text="AI"
            style={{ marginLeft: 12 }}
          />
        </Tooltip>
      </div>
      <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/')}>
        新建项目
      </Button>
    </Header>
  );
};

const NotFound: React.FC = () => (
  <Result
    status="404"
    title="404"
    subTitle="页面不存在"
    extra={<Button type="primary" href="/">返回首页</Button>}
  />
);

const App: React.FC = () => {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <Layout className="layout">
          <AppHeader />
          <Content style={{ padding: '20px 50px', minHeight: 'calc(100vh - 134px)' }}>
            <AppBreadcrumb />
            <Suspense fallback={<PageSkeleton />}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/project/:id" element={<Project />} />
                <Route path="/project/:id/collect" element={<Collect />} />
                <Route path="/project/:id/characters" element={<Characters />} />
                <Route path="/project/:id/interact" element={<Interact />} />
                <Route path="/project/:id/edit" element={<Edit />} />
                <Route path="/project/:id/outline" element={<Outline />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </Content>
          <Footer style={{ textAlign: 'center' }}>
            多Agent协作小说创作平台 ©2026 - Powered by Minimax API
          </Footer>
        </Layout>
      </ErrorBoundary>
    </BrowserRouter>
  );
};

export default App;
