"""AI生成API端点测试（Mock MinimaxClient）"""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pytest
from unittest.mock import patch, AsyncMock, MagicMock


class TestGenerateWorldbuilding:
    """世界观生成测试"""

    def test_generate_worldbuilding_success(self, client, sample_project):
        """正常生成世界观"""
        with patch("api.ai_generation.minimax_client") as mock_client:
            mock_client.generate_with_retry = AsyncMock(return_value={
                "content": '{"name":"奇幻大陆","rules":"魔法体系"}',
                "status": "success"
            })
            resp = client.post(
                "/api/v1/worldbuilding/generate",
                json={
                    "project_id": sample_project.id,
                    "concept": "魔法世界",
                    "genre": "fantasy",
                    "themes": ["魔法"]
                }
            )
            assert resp.status_code == 200
            data = resp.json()
            assert data["status"] == "success"

    def test_generate_worldbuilding_project_not_found(self, client):
        """项目不存在时返回404"""
        resp = client.post(
            "/api/v1/worldbuilding/generate",
            json={
                "project_id": 99999,
                "concept": "test",
                "genre": "fantasy"
            }
        )
        assert resp.status_code == 404


class TestGenerateCharacter:
    """角色生成测试"""

    def test_generate_character_success(self, client, sample_project):
        """正常生成角色"""
        with patch("api.ai_generation.minimax_client") as mock_client:
            mock_client.generate_with_retry = AsyncMock(return_value={
                "content": '{"name":"李四","age":30,"personality":"沉稳"}',
                "status": "success"
            })
            resp = client.post(
                "/api/v1/characters/generate",
                json={
                    "project_id": sample_project.id,
                    "role": "主角",
                    "story_context": "测试故事",
                    "genre": "fantasy"
                }
            )
            assert resp.status_code == 200

    def test_generate_character_project_not_found(self, client):
        """项目不存在"""
        resp = client.post(
            "/api/v1/characters/generate",
            json={
                "project_id": 99999,
                "role": "主角"
            }
        )
        assert resp.status_code == 404


class TestGenerateCharacterDialogue:
    """角色对话生成测试"""

    def test_generate_dialogue_missing_character(self, client, sample_project):
        """角色不存在"""
        resp = client.post(
            "/api/v1/interact/character-dialogue",
            json={
                "project_id": sample_project.id,
                "character_id": 99999,
                "situation": "初次相遇"
            }
        )
        assert resp.status_code in (404, 500)


class TestCheckMinimaxHealth:
    """Minimax健康检查测试"""

    def test_health_check(self, client):
        """健康检查端点"""
        with patch("api.ai_generation.minimax_client") as mock_client:
            mock_client.generate = AsyncMock(return_value={"content": "OK"})
            resp = client.get("/api/v1/health/minimax")
            assert resp.status_code == 200
