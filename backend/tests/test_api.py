"""API 端点集成测试"""
import pytest


class TestHealthEndpoint:
    """健康检查端点测试"""

    def test_health(self, client):
        response = client.get("/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"

    def test_root(self, client):
        response = client.get("/")
        assert response.status_code == 200
        data = response.json()
        assert "version" in data
        assert data["version"] == "0.2.0"
        # root 端点不再暴露 docs/auth_enabled 等敏感信息
        assert "auth_enabled" not in data
        assert "docs" not in data


class TestProjectAPI:
    """项目 API 端点测试"""

    def test_create_project(self, client):
        response = client.post("/api/v1/projects", json={
            "name": "API测试项目",
            "genre": "fantasy",
            "description": "通过API创建"
        })
        assert response.status_code == 201
        data = response.json()
        assert data["name"] == "API测试项目"
        assert data["genre"] == "fantasy"

    def test_create_project_empty_name(self, client):
        response = client.post("/api/v1/projects", json={
            "name": "   ",
            "genre": "fantasy"
        })
        assert response.status_code == 422

    def test_list_projects(self, client, sample_project):
        response = client.get("/api/v1/projects")
        assert response.status_code == 200
        data = response.json()
        assert "items" in data
        assert "total" in data
        assert data["total"] >= 1

    def test_get_project(self, client, sample_project):
        response = client.get(f"/api/v1/projects/{sample_project.id}")
        assert response.status_code == 200
        assert response.json()["name"] == "测试小说"

    def test_get_project_not_found(self, client):
        response = client.get("/api/v1/projects/999")
        assert response.status_code == 404

    def test_update_project(self, client, sample_project):
        response = client.put(f"/api/v1/projects/{sample_project.id}", json={
            "name": "更新后的项目"
        })
        assert response.status_code == 200
        assert response.json()["name"] == "更新后的项目"

    def test_delete_project(self, client, sample_project):
        response = client.delete(f"/api/v1/projects/{sample_project.id}")
        assert response.status_code == 204


class TestCharacterAPI:
    """角色 API 端点测试"""

    def test_create_character(self, client, sample_project):
        response = client.post(
            f"/api/v1/projects/{sample_project.id}/characters",
            json={
                "name": "李四",
                "role": "antagonist",
                "background": "神秘的黑暗法师"
            }
        )
        assert response.status_code == 201
        assert response.json()["name"] == "李四"

    def test_list_characters(self, client, sample_character):
        response = client.get(
            f"/api/v1/projects/{sample_character.project_id}/characters"
        )
        assert response.status_code == 200
        assert len(response.json()) >= 1

    def test_get_character(self, client, sample_character):
        response = client.get(
            f"/api/v1/projects/{sample_character.project_id}/characters/{sample_character.id}"
        )
        assert response.status_code == 200
        assert response.json()["name"] == "张三"

    def test_delete_character(self, client, sample_character):
        response = client.delete(
            f"/api/v1/projects/{sample_character.project_id}/characters/{sample_character.id}"
        )
        assert response.status_code == 204


class TestChapterAPI:
    """章节 API 端点测试"""

    def test_create_chapter(self, client, sample_project):
        response = client.post("/api/v1/chapters", json={
            "project_id": sample_project.id,
            "title": "新章节",
            "summary": "章节摘要"
        })
        assert response.status_code == 201
        assert response.json()["title"] == "新章节"

    def test_list_chapters(self, client, sample_chapter):
        response = client.get(f"/api/v1/projects/{sample_chapter.project_id}/chapters")
        assert response.status_code == 200
        assert len(response.json()) >= 1

    def test_update_chapter_with_version(self, client, sample_chapter, db):
        response = client.put(f"/api/v1/chapters/{sample_chapter.id}", json={
            "content": "新的章节内容，用于测试版本控制功能。"
        })
        assert response.status_code == 200

    def test_quality_analysis(self, client):
        response = client.post("/api/v1/content/quality", json={
            "content": "这是一段测试文本。张三站在村口，望着远方的山脉。"
        })
        assert response.status_code == 200
        data = response.json()
        assert "metrics" in data
        assert "quality_score" in data["metrics"]


class TestExportAPI:
    """导出 API 端点测试"""

    def test_export_txt(self, client, sample_project, sample_chapter):
        response = client.get(f"/api/v1/export/project/{sample_project.id}/txt")
        assert response.status_code == 200
        assert "text/plain" in response.headers.get("content-type", "")

    def test_export_markdown(self, client, sample_project, sample_chapter):
        response = client.get(f"/api/v1/export/project/{sample_project.id}/markdown")
        assert response.status_code == 200
        assert "markdown" in response.headers.get("content-type", "")

    def test_export_nonexistent_project(self, client):
        response = client.get("/api/v1/export/project/999/txt")
        assert response.status_code == 404
