"""Project CRUD 单元测试"""
import pytest
from models.project import Project
from database import crud


class TestCRUDProject:
    """项目 CRUD 操作测试"""

    def test_create_project(self, db):
        project = crud.project_crud.create(db, Project, {
            "name": "新建项目",
            "genre": "scifi",
            "status": "draft"
        })
        assert project.id is not None
        assert project.name == "新建项目"
        assert project.genre == "scifi"
        assert project.status == "draft"

    def test_get_project(self, db, sample_project):
        result = crud.project_crud.get(db, Project, sample_project.id)
        assert result is not None
        assert result.name == "测试小说"

    def test_get_project_not_found(self, db):
        result = crud.project_crud.get(db, Project, 999)
        assert result is None

    def test_list_projects(self, db, sample_project):
        results = crud.project_crud.get_all(db, Project)
        assert len(results) >= 1
        assert any(p.name == "测试小说" for p in results)

    def test_update_project(self, db, sample_project):
        updated = crud.project_crud.update(db, Project, sample_project.id, {
            "name": "更新后的名称",
            "status": "active"
        })
        assert updated.name == "更新后的名称"
        assert updated.status == "active"

    def test_delete_project(self, db, sample_project):
        success = crud.project_crud.delete(db, Project, sample_project.id)
        assert success is True
        assert crud.project_crud.get(db, Project, sample_project.id) is None

    def test_delete_nonexistent_project(self, db):
        success = crud.project_crud.delete(db, Project, 999)
        assert success is False

    def test_get_by_name(self, db, sample_project):
        result = crud.project_crud.get_by_name(db, "测试小说")
        assert result is not None
        assert result.id == sample_project.id

    def test_get_by_name_not_found(self, db):
        result = crud.project_crud.get_by_name(db, "不存在的项目")
        assert result is None

    def test_get_by_status(self, db, sample_project):
        results = crud.project_crud.get_multi_by_status(db, "draft")
        assert len(results) >= 1

    def test_project_repr(self, sample_project):
        assert "测试小说" in repr(sample_project)
