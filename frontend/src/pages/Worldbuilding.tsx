import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import {
  Globe,
  Save,
  Sparkles,
  ChevronDown,
  ChevronRight,
  Loader2,
  MapPin,
  Crown,
  Wand2,
  Clock,
  Mountain,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PageContainer } from '@/components/layout/PageContainer';
import { BackButton } from '@/components/shared/BackButton';
import { AiGeneratingIndicator } from '@/components/shared/AiGeneratingIndicator';
import { useProject } from '@/hooks/useProject';
import { projectAPI } from '@/api/projects';
import { worldbuildingAPI } from '@/api/worldbuilding';
import type { WorldbuildingGenerateRequest } from '@/types';

interface WorldSection {
  key: string;
  label: string;
  icon: React.ReactNode;
  placeholder: string;
}

const SECTIONS: WorldSection[] = [
  { key: 'basic_info', label: '基本信息', icon: <Globe className="h-4 w-4" />, placeholder: '世界名称、时代背景、整体氛围...' },
  { key: 'geography', label: '地理环境', icon: <Mountain className="h-4 w-4" />, placeholder: '主要地理特征、气候、重要地标...' },
  { key: 'social_system', label: '社会制度', icon: <Crown className="h-4 w-4" />, placeholder: '政治体制、社会阶层、经济体系...' },
  { key: 'magic_tech', label: '魔法/科技体系', icon: <Wand2 className="h-4 w-4" />, placeholder: '魔法或科技规则、限制、重要体系...' },
  { key: 'important_places', label: '重要地点', icon: <MapPin className="h-4 w-4" />, placeholder: '关键城市、建筑、区域描述...' },
  { key: 'history', label: '历史事件', icon: <Clock className="h-4 w-4" />, placeholder: '重大历史事件、传说、战争...' },
];

function getSectionValue(worldSetting: Record<string, unknown>, key: string): string {
  const val = worldSetting[key];
  if (typeof val === 'string') return val;
  if (val && typeof val === 'object') return JSON.stringify(val, null, 2);
  return '';
}

export default function Worldbuilding() {
  const { id } = useParams<{ id: string }>();
  const projectId = Number(id);
  const { fetchProject, currentProject } = useProject();

  const [worldSetting, setWorldSetting] = useState<Record<string, unknown>>({});
  const [collapsedSections, setCollapsedSections] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (projectId) {
      fetchProject(projectId);
    }
  }, [projectId, fetchProject]);

  useEffect(() => {
    if (currentProject?.world_setting) {
      setWorldSetting(currentProject.world_setting as Record<string, unknown>);
    }
  }, [currentProject]);

  const toggleSection = (key: string) => {
    setCollapsedSections((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const updateSection = (key: string, value: string) => {
    setWorldSetting((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  };

  const handleSave = useCallback(async () => {
    setSaving(true);
    try {
      await projectAPI.update(projectId, { world_setting: worldSetting });
      setSaved(true);
      fetchProject(projectId);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      console.error('保存世界观失败:', err);
    } finally {
      setSaving(false);
    }
  }, [projectId, worldSetting, fetchProject]);

  const handleGenerate = useCallback(async () => {
    setGenerating(true);
    try {
      const req: WorldbuildingGenerateRequest = {
        project_id: projectId,
        concept: currentProject?.initial_concept || currentProject?.description || '默认世界概念',
        genre: currentProject?.genre || 'fantasy',
      };
      const result = await worldbuildingAPI.generate(req);
      const worldSettingStr = result.world_setting as string | undefined;
      if (result && worldSettingStr) {
        try {
          const parsed = JSON.parse(worldSettingStr);
          setWorldSetting((prev) => ({ ...prev, ...parsed }));
        } catch {
          // If not JSON, store as basic_info
          setWorldSetting((prev) => ({
            ...prev,
            basic_info: worldSettingStr,
          }));
        }
        setSaved(false);
      }
    } catch (err) {
      console.error('生成世界观失败:', err);
    } finally {
      setGenerating(false);
    }
  }, [projectId, currentProject]);

  const filledSections = SECTIONS.filter(
    (s) => getSectionValue(worldSetting, s.key).trim().length > 0,
  ).length;

  return (
    <PageContainer>
      <div className="mb-6">
        <BackButton to={`/project/${projectId}`} />
        <div className="mt-2 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">世界观设定</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {currentProject?.name || '项目'} 的世界观与背景设定
              <Badge variant="secondary" className="ml-2">
                {filledSections}/{SECTIONS.length} 已填写
              </Badge>
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleGenerate} disabled={generating}>
              {generating ? (
                <Loader2 className="mr-1 h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="mr-1 h-4 w-4" />
              )}
              AI 生成
            </Button>
            <Button onClick={handleSave} disabled={saving || saved}>
              {saving ? (
                <Loader2 className="mr-1 h-4 w-4 animate-spin" />
              ) : saved ? (
                <span className="mr-1">已保存</span>
              ) : (
                <Save className="mr-1 h-4 w-4" />
              )}
              {saved ? '已保存' : '保存'}
            </Button>
          </div>
        </div>
      </div>

      <AiGeneratingIndicator visible={generating} message="AI 正在生成世界观设定..." />

      <div className="space-y-4">
        {SECTIONS.map((section) => {
          const isCollapsed = collapsedSections.has(section.key);
          const value = getSectionValue(worldSetting, section.key);

          return (
            <Card key={section.key}>
              <CardHeader
                className="cursor-pointer select-none py-3"
                onClick={() => toggleSection(section.key)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {section.icon}
                    <CardTitle className="text-base">{section.label}</CardTitle>
                    {value.trim() && (
                      <Badge variant="outline" className="text-xs">
                        已填写
                      </Badge>
                    )}
                  </div>
                  {isCollapsed ? (
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  )}
                </div>
              </CardHeader>
              {!isCollapsed && (
                <CardContent className="pt-0">
                  <Textarea
                    value={value}
                    onChange={(e) => updateSection(section.key, e.target.value)}
                    placeholder={section.placeholder}
                    rows={6}
                    className="resize-y"
                  />
                </CardContent>
              )}
            </Card>
          );
        })}
      </div>
    </PageContainer>
  );
}
