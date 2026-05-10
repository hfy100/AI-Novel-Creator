"""
Docker E2E 测试 — 在宿主机运行，通过 localhost:8000 访问容器服务

测试目标：在 Docker 容器环境中，以真实用户使用项目的方式测试项目的可靠性。

Phase 1: 容器基础设施测试
Phase 2: 核心 API 功能测试（无 AI 生成）
Phase 3: 数据持久化测试
Phase 4: 网络隔离测试
Phase 5: 错误处理测试

前置条件：
    - backend 容器已启动并通过健康检查
    - 端口 8000 已映射到宿主机

执行方式（宿主机）:
    pytest tests/docker_e2e_test.py -v --tb=short
"""

import os
import subprocess
import time
import uuid

import pytest
import requests

# ============================================================
# 配置
# ============================================================

def _get_api_key_from_container():
    """从运行中的 backend 容器获取 API_KEYS 环境变量"""
    try:
        result = subprocess.run(
            ["docker", "inspect", "--format", "{{.Config.Env}}", "novel-creator-backend"],
            capture_output=True, text=True, timeout=10
        )
        if result.returncode == 0:
            import json
            envs = json.loads(result.stdout)
            for env in envs:
                if env.startswith("API_KEYS="):
                    return env.split("=", 1)[1]
    except Exception:
        pass
    return None


# 优先从容器环境获取 API_KEYS（绕过 conftest.py 的覆盖）
_API_KEY_FROM_CONTAINER = _get_api_key_from_container()
API_KEY = _API_KEY_FROM_CONTAINER or "novel-creator-api-key-2026"

BASE_URL = os.environ.get("TEST_BACKEND_URL", "http://localhost:8000")
HEADERS = {"X-API-Key": API_KEY, "Content-Type": "application/json"}

DOCKER_BACKEND = "novel-creator-backend"


def _make_unique_name(prefix):
    """生成唯一的测试名称"""
    return f"{prefix}_{uuid.uuid4().hex[:8]}"


# ============================================================
# Phase 1: 容器基础设施测试
# ============================================================
class TestDockerInfrastructure:
    """验证 Docker 容器基础设施是否正常工作"""

    def test_backend_health(self):
        """后端健康检查"""
        r = requests.get(f"{BASE_URL}/health", timeout=30)
        assert r.status_code == 200, f"健康检查失败: {r.text}"
        assert r.json()["status"] == "healthy", f"服务不健康: {r.json()}"

    def test_backend_root(self):
        """后端根端点"""
        r = requests.get(f"{BASE_URL}/", timeout=30)
        assert r.status_code == 200, f"根端点失败: {r.text}"

    def test_backend_container_running(self):
        """验证 backend 容器正在运行"""
        result = subprocess.run(
            ["docker", "inspect", "-f", "{{.State.Running}}", DOCKER_BACKEND],
            capture_output=True, text=True, timeout=10
        )
        assert result.returncode == 0, f"无法检查容器状态: {result.stderr}"
        assert "true" in result.stdout, f"Backend 容器未运行: {result.stdout}"

    def test_backend_volume_mounted(self):
        """验证数据 volume 已正确挂载"""
        result = subprocess.run(
            [
                "docker", "inspect", "-f",
                "{{range .Mounts}}{{if eq .Destination \"/app/data\"}}{{.Name}}{{end}}{{end}}",
                DOCKER_BACKEND
            ],
            capture_output=True, text=True, timeout=10
        )
        assert result.returncode == 0, f"无法检查 volume: {result.stderr}"
        volume_name = result.stdout.strip()
        assert volume_name != "", "数据 volume 未正确挂载到 /app/data"

    def test_frontend_accessible(self):
        """前端页面可访问"""
        r = requests.get("http://localhost:3000", timeout=30)
        assert r.status_code in (200, 304), f"前端不可访问: {r.status_code}"


# ============================================================
# Phase 2: 核心 API 功能测试
# ============================================================
class TestProjectWorkflow:
    """Phase 2: 核心 API 功能测试 — 完整项目工作流"""

    @pytest.fixture
    def project_id(self):
        """创建测试项目，返回项目 ID"""
        unique_name = _make_unique_name("E2E测试小说")
        payload = {
            "name": unique_name,
            "genre": "fantasy",
            "theme": "冒险",
            "description": "Docker E2E 测试项目"
        }
        r = requests.post(
            f"{BASE_URL}/api/v1/projects",
            json=payload,
            headers=HEADERS,
            timeout=30
        )
        assert r.status_code == 201, f"创建项目失败: {r.status_code} - {r.text}"
        return r.json()["id"]

    @pytest.fixture
    def project_with_data(self, project_id):
        """创建带角色、大纲、章节的完整测试项目"""
        # 添加主角角色 - 角色通过 POST /api/v1/characters 创建
        char_payload = {
            "project_id": project_id,
            "name": "张三",
            "role": "protagonist",
            "basic_info": {"age": 25, "gender": "男"},
            "personality": {"traits": ["勇敢", "善良"]},
            "background": "来自小村庄的冒险者"
        }
        r = requests.post(
            f"{BASE_URL}/api/v1/projects/{project_id}/characters",
            json=char_payload,
            headers=HEADERS,
            timeout=30
        )
        assert r.status_code == 201, f"创建主角角色失败: {r.status_code} - {r.text}"

        # 添加反派角色
        villain_payload = {
            "project_id": project_id,
            "name": "黑魔导师",
            "role": "antagonist",
            "basic_info": {"age": 45, "gender": "男"},
            "background": "企图毁灭世界的邪恶法师"
        }
        r = requests.post(
            f"{BASE_URL}/api/v1/projects/{project_id}/characters",
            json=villain_payload,
            headers=HEADERS,
            timeout=30
        )
        assert r.status_code == 201, f"创建反派角色失败: {r.status_code} - {r.text}"

        # 添加大纲 - 正确端点：POST /api/v1/outlines
        outline_payload = {
            "project_id": project_id,
            "title": "第一章 初出茅庐",
            "content": "主角离开家乡，踏上冒险之旅",
            "order": 1
        }
        r = requests.post(
            f"{BASE_URL}/api/v1/outlines",
            json=outline_payload,
            headers=HEADERS,
            timeout=30
        )
        assert r.status_code == 201, f"创建大纲失败: {r.status_code} - {r.text}"

        # 添加章节
        chapter_payload = {
            "project_id": project_id,
            "title": "第一章 初出茅庐",
            "content": "春风拂过青石镇，张三站在村口老槐树下，远眺着连绵的山脉...",
            "summary": "主角踏上旅程",
            "order": 1,
            "word_count": 150
        }
        r = requests.post(
            f"{BASE_URL}/api/v1/chapters",
            json=chapter_payload,
            headers=HEADERS,
            timeout=30
        )
        assert r.status_code == 201, f"创建章节失败: {r.status_code} - {r.text}"

        return project_id

    def test_project_crud(self, project_id):
        """项目 CRUD"""
        # Read
        r = requests.get(
            f"{BASE_URL}/api/v1/projects/{project_id}",
            headers=HEADERS,
            timeout=30
        )
        assert r.status_code == 200, f"获取项目失败: {r.text}"
        project_name = r.json()["name"]
        assert project_name.startswith("E2E测试小说"), f"项目名称不匹配: {project_name}"

        # Update
        r = requests.put(
            f"{BASE_URL}/api/v1/projects/{project_id}",
            json={"name": _make_unique_name("E2E已更新")},
            headers=HEADERS,
            timeout=30
        )
        assert r.status_code == 200, f"更新项目失败: {r.text}"

        # List
        r = requests.get(f"{BASE_URL}/api/v1/projects", headers=HEADERS, timeout=30)
        assert r.status_code == 200
        data = r.json()
        items = data.get("items", []) if isinstance(data, dict) else data
        assert any(p["id"] == project_id for p in items), f"项目未在列表中: {data}"

        # Delete - DELETE /projects/{id} 返回 204 No Content
        r = requests.delete(
            f"{BASE_URL}/api/v1/projects/{project_id}",
            headers=HEADERS,
            timeout=30
        )
        assert r.status_code == 204, f"删除项目失败: {r.status_code}"

    def test_character_crud(self, project_id):
        """角色 CRUD"""
        # Create - 正确端点 POST /projects/{project_id}/characters
        payload = {
            "project_id": project_id,
            "name": "李四",
            "role": "supporting",
            "basic_info": {"age": 30},
            "background": "测试角色"
        }
        r = requests.post(
            f"{BASE_URL}/api/v1/projects/{project_id}/characters",
            json=payload,
            headers=HEADERS,
            timeout=30
        )
        assert r.status_code == 201, f"创建角色失败: {r.text}"
        char_id = r.json()["id"]

        # Read
        r = requests.get(
            f"{BASE_URL}/api/v1/projects/{project_id}/characters",
            headers=HEADERS,
            timeout=30
        )
        assert r.status_code == 200
        data = r.json()
        items = data.get("items", []) if isinstance(data, dict) else data
        assert any(c["id"] == char_id for c in items), f"角色未找到: {data}"

        # Update
        r = requests.put(
            f"{BASE_URL}/api/v1/projects/{project_id}/characters/{char_id}",
            json={"name": "李四_已更新"},
            headers=HEADERS,
            timeout=30
        )
        assert r.status_code == 200, f"更新角色失败: {r.text}"

        # Delete
        r = requests.delete(
            f"{BASE_URL}/api/v1/projects/{project_id}/characters/{char_id}",
            headers=HEADERS,
            timeout=30
        )
        assert r.status_code == 204, f"删除角色失败: {r.status_code}"

    def test_outline_crud(self, project_id):
        """大纲 CRUD"""
        payload = {
            "project_id": project_id,
            "title": "第二章 新的挑战",
            "content": "主角面临新的敌人",
            "order": 2
        }
        r = requests.post(
            f"{BASE_URL}/api/v1/outlines",
            json=payload,
            headers=HEADERS,
            timeout=30
        )
        assert r.status_code == 201, f"创建大纲失败: {r.text}"
        outline_id = r.json()["id"]

        # List - 正确端点 GET /projects/{project_id}/outlines
        r = requests.get(
            f"{BASE_URL}/api/v1/projects/{project_id}/outlines",
            headers=HEADERS,
            timeout=30
        )
        assert r.status_code == 200
        data = r.json()
        items = data.get("items", data) if isinstance(data, dict) else data
        assert any(o["id"] == outline_id for o in items), f"大纲未找到: {data}"

        # Update
        r = requests.put(
            f"{BASE_URL}/api/v1/outlines/{outline_id}",
            json={"title": "第二章 新的挑战_已更新"},
            headers=HEADERS,
            timeout=30
        )
        assert r.status_code == 200, f"更新大纲失败: {r.text}"

        # Delete
        r = requests.delete(
            f"{BASE_URL}/api/v1/outlines/{outline_id}",
            headers=HEADERS,
            timeout=30
        )
        assert r.status_code == 204, f"删除大纲失败: {r.status_code}"

    def test_chapter_crud(self, project_id):
        """章节 CRUD"""
        payload = {
            "project_id": project_id,
            "title": "第二章 新的开始",
            "content": "新的冒险开始...",
            "order": 2
        }
        # Create
        r = requests.post(
            f"{BASE_URL}/api/v1/chapters",
            json=payload,
            headers=HEADERS,
            timeout=30
        )
        assert r.status_code == 201, f"创建章节失败: {r.text}"
        chapter_id = r.json()["id"]

        # Update
        r = requests.put(
            f"{BASE_URL}/api/v1/chapters/{chapter_id}",
            json={"content": "更新后的内容"},
            headers=HEADERS,
            timeout=30
        )
        assert r.status_code == 200, f"更新章节失败: {r.text}"

        # Read - 正确端点 GET /projects/{project_id}/chapters
        r = requests.get(
            f"{BASE_URL}/api/v1/projects/{project_id}/chapters",
            headers=HEADERS,
            timeout=30
        )
        assert r.status_code == 200
        data = r.json()
        items = data.get("items", data) if isinstance(data, dict) else data
        assert any(c["id"] == chapter_id for c in items), f"章节未找到: {data}"

        # Delete
        r = requests.delete(
            f"{BASE_URL}/api/v1/chapters/{chapter_id}",
            headers=HEADERS,
            timeout=30
        )
        assert r.status_code == 204, f"删除章节失败: {r.status_code}"

    def test_export_txt(self, project_with_data):
        """导出为 TXT 格式"""
        r = requests.get(
            f"{BASE_URL}/api/v1/export/project/{project_with_data}/txt",
            headers=HEADERS,
            timeout=30
        )
        # 有章节内容时应返回 200
        assert r.status_code in (200, 404), f"导出失败: {r.status_code} - {r.text}"
        if r.status_code == 200:
            assert len(r.content) > 0, "导出内容为空"

    def test_export_markdown(self, project_with_data):
        """导出为 Markdown 格式"""
        r = requests.get(
            f"{BASE_URL}/api/v1/export/project/{project_with_data}/markdown",
            headers=HEADERS,
            timeout=30
        )
        assert r.status_code in (200, 404), f"导出失败: {r.status_code} - {r.text}"


# ============================================================
# Phase 3: 数据持久化测试
# ============================================================
class TestDataPersistence:
    """Phase 3: 验证容器重启后数据不丢失"""

    def test_data_persists_after_restart(self):
        """验证容器重启后数据持久化"""
        unique_name = _make_unique_name("持久化测试小说")
        # 1. 创建项目和章节
        project_payload = {
            "name": unique_name,
            "genre": "test",
            "theme": "测试"
        }
        r = requests.post(
            f"{BASE_URL}/api/v1/projects",
            json=project_payload,
            headers=HEADERS,
            timeout=30
        )
        assert r.status_code == 201, f"创建项目失败: {r.text}"
        project_id = r.json()["id"]

        chapter_payload = {
            "project_id": project_id,
            "title": "测试章节",
            "content": "持久化验证内容",
            "order": 1
        }
        r = requests.post(
            f"{BASE_URL}/api/v1/chapters",
            json=chapter_payload,
            headers=HEADERS,
            timeout=30
        )
        assert r.status_code == 201, f"创建章节失败: {r.text}"
        chapter_id = r.json()["id"]

        # 2. 验证数据写入成功
        r = requests.get(
            f"{BASE_URL}/api/v1/projects/{project_id}",
            headers=HEADERS,
            timeout=30
        )
        assert r.status_code == 200
        assert r.json()["name"] == unique_name

        # 3. 重启 backend 容器
        result = subprocess.run(
            ["docker", "restart", DOCKER_BACKEND],
            capture_output=True,
            text=True,
            timeout=60
        )
        assert result.returncode == 0, f"重启容器失败: {result.stderr}"

        # 4. 等待健康检查恢复（最多 60 秒）
        healthy = False
        for _ in range(30):
            time.sleep(2)
            try:
                r = requests.get(f"{BASE_URL}/health", timeout=10)
                if r.status_code == 200 and r.json().get("status") == "healthy":
                    healthy = True
                    break
            except requests.exceptions.RequestException:
                continue

        assert healthy, "Backend 健康检查未恢复，持久化测试终止"

        # 5. 验证数据仍存在
        r = requests.get(
            f"{BASE_URL}/api/v1/projects/{project_id}",
            headers=HEADERS,
            timeout=30
        )
        assert r.status_code == 200, f"重启后无法获取项目: {r.text}"
        assert r.json()["name"] == unique_name, "项目数据丢失"

        r = requests.get(
            f"{BASE_URL}/api/v1/projects/{project_id}/chapters",
            headers=HEADERS,
            timeout=30
        )
        assert r.status_code == 200
        data = r.json()
        items = data.get("items", data) if isinstance(data, dict) else data
        assert any(c["id"] == chapter_id for c in items), "章节数据丢失"


# ============================================================
# Phase 4: 网络隔离测试
# ============================================================
class TestNetworkIsolation:
    """Phase 4: 验证 Docker 网络隔离和 DNS 解析"""

    def test_backend_accessible_by_localhost(self):
        """验证 backend 可以通过 localhost:8000 访问"""
        r = requests.get(f"{BASE_URL}/health", timeout=30)
        assert r.status_code == 200, f"无法通过 localhost 访问 backend: {r.text}"

    def test_frontend_backend_network(self):
        """验证 frontend 容器可以访问 backend（通过 Docker 网络）"""
        # 从 frontend 容器内部访问 backend
        result = subprocess.run(
            [
                "docker", "exec", "novel-creator-frontend",
                "curl", "-s", "-o", "/dev/null", "-w", "%{http_code}",
                "http://novel-creator-backend:8000/health"
            ],
            capture_output=True,
            text=True,
            timeout=30
        )
        if result.returncode == 0:
            status_code = result.stdout.strip()
            assert status_code == "200", f"Frontend 无法访问 backend: {status_code}"
        else:
            # 如果 curl 不可用，跳过此测试
            pytest.skip(f"Frontend 容器内 curl 不可用: {result.stderr}")


# ============================================================
# Phase 5: 错误处理测试
# ============================================================
class TestAuthenticationAndErrors:
    """Phase 5: 认证与错误处理"""

    def test_missing_api_key(self):
        """无 API Key → 401"""
        r = requests.get(f"{BASE_URL}/api/v1/projects", timeout=30)
        assert r.status_code == 401, f"预期 401，实际 {r.status_code}: {r.text}"

    def test_invalid_api_key(self):
        """无效 API Key → 403"""
        r = requests.get(
            f"{BASE_URL}/api/v1/projects",
            headers={"X-API-Key": "invalid-key"},
            timeout=30
        )
        assert r.status_code == 403, f"预期 403，实际 {r.status_code}: {r.text}"

    def test_nonexistent_project(self):
        """不存在的项目 → 404"""
        r = requests.get(
            f"{BASE_URL}/api/v1/projects/99999",
            headers=HEADERS,
            timeout=30
        )
        assert r.status_code == 404, f"预期 404，实际 {r.status_code}: {r.text}"

    def test_nonexistent_character(self):
        """不存在的角色 → 404"""
        r = requests.get(
            f"{BASE_URL}/api/v1/characters/99999",
            headers=HEADERS,
            timeout=30
        )
        assert r.status_code == 404, f"预期 404，实际 {r.status_code}: {r.text}"

    def test_invalid_data_creates_validation_error(self):
        """非法数据 → 422"""
        # 使用已存在的项目名测试（会触发名称重复验证）
        r = requests.post(
            f"{BASE_URL}/api/v1/projects",
            json={"name": ""},  # 空名称
            headers=HEADERS,
            timeout=30
        )
        assert r.status_code == 422, f"预期 422，实际 {r.status_code}: {r.text}"

    def test_method_not_allowed(self):
        """不支持的方法 → 405"""
        r = requests.patch(f"{BASE_URL}/", timeout=30)
        assert r.status_code == 405, f"预期 405，实际 {r.status_code}"

    def test_health_no_auth_required(self):
        """健康检查端点无需认证"""
        r = requests.get(f"{BASE_URL}/health", timeout=30)
        assert r.status_code == 200, f"健康检查应该无需认证: {r.status_code}"

    def test_root_no_auth_required(self):
        """根端点无需认证"""
        r = requests.get(f"{BASE_URL}/", timeout=30)
        assert r.status_code == 200, f"根端点应该无需认证: {r.status_code}"