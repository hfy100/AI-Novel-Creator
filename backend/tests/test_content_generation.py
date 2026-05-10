"""content_generation 模块单元测试

测试 content_generation.py 中的辅助函数。
"""
import pytest
from unittest.mock import MagicMock
import sys
import os

# 添加 backend 目录到 path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from api.content_generation import (
    build_characters_data,
    build_world_setting,
    parse_outline_result,
    fill_outline_padding,
)


class TestBuildCharactersData:
    """测试 build_characters_data 函数"""

    def test_build_characters_data_normal(self):
        """正常场景：转换角色列表"""
        mock_char1 = MagicMock()
        mock_char1.name = "张三"
        mock_char1.role = "主角"
        mock_char1.personality = {"性格": "内向"}
        mock_char1.background = "某大学学生"
        mock_char1.speech_style = "文雅"

        mock_char2 = MagicMock()
        mock_char2.name = "李四"
        mock_char2.role = "配角"
        mock_char2.personality = {}
        mock_char2.background = ""
        mock_char2.speech_style = ""

        characters = [mock_char1, mock_char2]
        result = build_characters_data(characters)

        assert len(result) == 2
        assert result[0]["name"] == "张三"
        assert result[0]["role"] == "主角"
        assert result[0]["personality"] == {"性格": "内向"}
        assert result[0]["background"] == "某大学学生"
        assert result[0]["speech_style"] == "文雅"

        assert result[1]["name"] == "李四"
        assert result[1]["personality"] == {}
        assert result[1]["background"] == ""
        assert result[1]["speech_style"] == ""

    def test_build_characters_data_empty(self):
        """边界场景：空列表"""
        result = build_characters_data([])
        assert result == []

    def test_build_characters_data_none_personality(self):
        """边界场景：personality 为 None"""
        mock_char = MagicMock()
        mock_char.name = "王五"
        mock_char.role = "反派"
        mock_char.personality = None
        mock_char.background = None
        mock_char.speech_style = None

        result = build_characters_data([mock_char])

        assert result[0]["personality"] == {}
        assert result[0]["background"] == ""
        assert result[0]["speech_style"] == ""


class TestBuildWorldSetting:
    """测试 build_world_setting 函数"""

    def test_build_world_setting_with_dict(self):
        """正常场景：world_setting 是 dict"""
        mock_project = MagicMock()
        mock_project.world_setting = {"时代": "唐朝", "地点": "长安"}

        result = build_world_setting(mock_project)

        assert result == {"时代": "唐朝", "地点": "长安"}

    def test_build_world_setting_with_none(self):
        """边界场景：world_setting 为 None"""
        mock_project = MagicMock()
        mock_project.world_setting = None

        result = build_world_setting(mock_project)

        assert result == {}

    def test_build_world_setting_with_non_dict(self):
        """边界场景：world_setting 不是 dict"""
        mock_project = MagicMock()
        mock_project.world_setting = "这是一段字符串"

        result = build_world_setting(mock_project)

        assert result == {}


class TestParseOutlineResult:
    """测试 parse_outline_result 函数"""

    def test_parse_outline_result_valid_json(self):
        """正常场景：有效的 JSON 格式"""
        outline_result = {
            "outline": '{"chapters": [{"title": "第一章"}, {"title": "第二章"}]}'
        }
        result = parse_outline_result(outline_result, default_count=3)

        assert len(result) == 2
        assert result[0]["title"] == "第一章"
        assert result[1]["title"] == "第二章"

    def test_parse_outline_result_dict_format(self):
        """正常场景：已经是 dict 格式"""
        outline_result = {
            "outline": {"chapters": [{"title": "第一章"}, {"title": "第二章"}, {"title": "第三章"}]}
        }
        result = parse_outline_result(outline_result, default_count=5)

        assert len(result) == 3
        assert result[0]["title"] == "第一章"

    def test_parse_outline_result_empty_chapters(self):
        """边界场景：章节列表为空，返回默认大纲"""
        outline_result = {"outline": '{"chapters": []}'}
        result = parse_outline_result(outline_result, default_count=3)

        assert len(result) == 3
        assert result[0]["title"] == "第1章"
        assert result[1]["title"] == "第2章"
        assert result[2]["title"] == "第3章"

    def test_parse_outline_result_invalid_json(self):
        """边界场景：无效的 JSON，使用默认大纲"""
        outline_result = {"outline": "这不是有效的 JSON"}
        result = parse_outline_result(outline_result, default_count=2)

        assert len(result) == 2

    def test_parse_outline_result_no_outline_key(self):
        """边界场景：没有 outline 键"""
        outline_result = {}
        result = parse_outline_result(outline_result, default_count=4)

        assert len(result) == 4

    def test_parse_outline_result_non_dict_outline(self):
        """边界场景：outline 是列表而非字典"""
        outline_result = {"outline": ["章节1", "章节2"]}
        result = parse_outline_result(outline_result, default_count=3)

        # 非字典格式会返回默认大纲
        assert len(result) == 3


class TestFillOutlinePadding:
    """测试 fill_outline_padding 函数"""

    def test_fill_outline_padding_sufficient(self):
        """正常场景：已有足够章节"""
        outlines = [
            {"chapter_number": 1, "title": "第一章"},
            {"chapter_number": 2, "title": "第二章"},
            {"chapter_number": 3, "title": "第三章"},
        ]
        result = fill_outline_padding(outlines, need_count=3)

        assert len(result) == 3
        assert outlines is result  # 应该返回原列表

    def test_fill_outline_padding_need_more(self):
        """正常场景：需要补充章节"""
        outlines = [
            {"chapter_number": 1, "title": "第一章"},
        ]
        result = fill_outline_padding(outlines, need_count=3)

        assert len(result) == 3
        assert result[0]["title"] == "第一章"
        assert result[1]["title"] == "第2章"
        assert result[2]["title"] == "第3章"

    def test_fill_outline_padding_empty(self):
        """边界场景：从空列表开始"""
        outlines = []
        result = fill_outline_padding(outlines, need_count=2)

        assert len(result) == 2
        assert result[0]["title"] == "第1章"
        assert result[1]["title"] == "第2章"


if __name__ == "__main__":
    pytest.main([__file__, "-v"])