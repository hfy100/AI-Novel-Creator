"""章节版本控制测试"""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pytest


class TestChapterVersions:
    """章节版本快照与回滚测试"""

    def test_get_versions_empty(self, client, sample_chapter):
        """新章节无版本历史"""
        resp = client.get(f"/api/v1/chapters/{sample_chapter.id}/versions")
        assert resp.status_code == 200
        data = resp.json()
        assert data["total_versions"] == 0

    def test_update_creates_version(self, client, sample_chapter):
        """更新章节内容时自动创建版本快照"""
        # 第一次更新
        resp = client.put(
            f"/api/v1/chapters/{sample_chapter.id}",
            json={"content": "第一版内容"}
        )
        assert resp.status_code == 200

        # 验证版本创建
        resp = client.get(f"/api/v1/chapters/{sample_chapter.id}/versions")
        data = resp.json()
        assert data["total_versions"] >= 1

    def test_multiple_updates_create_multiple_versions(self, client, sample_chapter):
        """多次更新创建多个版本"""
        for i in range(3):
            client.put(
                f"/api/v1/chapters/{sample_chapter.id}",
                json={"content": f"第{i+1}版内容"}
            )

        resp = client.get(f"/api/v1/chapters/{sample_chapter.id}/versions")
        data = resp.json()
        assert data["total_versions"] >= 3

    def test_get_version_detail(self, client, sample_chapter):
        """获取版本详情"""
        client.put(
            f"/api/v1/chapters/{sample_chapter.id}",
            json={"content": "带详情的版本"}
        )
        resp = client.get(f"/api/v1/chapters/{sample_chapter.id}/versions")
        versions = resp.json().get("versions", [])
        if versions:
            version_id = versions[0]["id"]
            resp = client.get(f"/api/v1/chapters/{sample_chapter.id}/versions/{version_id}")
            assert resp.status_code == 200

    def test_restore_version(self, client, sample_chapter):
        """回滚到历史版本"""
        # 创建多个版本
        client.put(f"/api/v1/chapters/{sample_chapter.id}", json={"content": "版本1"})
        client.put(f"/api/v1/chapters/{sample_chapter.id}", json={"content": "版本2"})

        resp = client.get(f"/api/v1/chapters/{sample_chapter.id}/versions")
        versions = resp.json().get("versions", [])
        if versions:
            version_id = versions[-1]["id"]  # 回滚到最早版本
            resp = client.post(
                f"/api/v1/chapters/{sample_chapter.id}/restore/{version_id}"
            )
            assert resp.status_code == 200
