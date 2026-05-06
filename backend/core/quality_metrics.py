import re
from typing import Dict, Any, List
from collections import Counter


class QualityMetrics:
    @staticmethod
    def analyze(text: str) -> Dict[str, Any]:
        if not text or not text.strip():
            return {"error": "empty content"}

        chars = text.replace(" ", "").replace("\n", "").replace("\t", "")
        char_count = len(chars)

        paragraphs = [p.strip() for p in text.split("\n") if p.strip()]
        paragraph_count = len(paragraphs)

        sentences = re.split(r'[。！？；\.\!\?;]', text)
        sentences = [s.strip() for s in sentences if s.strip()]
        sentence_count = max(len(sentences), 1)

        dialogues = re.findall(r'[「"](.*?)[」"]', text)
        dialogue_count = len(dialogues)
        dialogue_ratio = dialogue_count / max(sentence_count, 1)

        desc_patterns = len(re.findall(r'[着了过在向从]', text))
        description_density = desc_patterns / max(char_count, 1)

        word_freq = Counter(chars)
        unique_chars = len(word_freq)
        ttr = unique_chars / max(char_count, 1) if char_count > 0 else 0

        if sentences:
            sent_lengths = [len(s) for s in sentences]
            avg_sent_len = sum(sent_lengths) / len(sent_lengths)
            max_sent_len = max(sent_lengths)
            min_sent_len = min(sent_lengths)
        else:
            avg_sent_len = max_sent_len = min_sent_len = 0

        long_paragraphs = sum(1 for p in paragraphs if len(p) > 500)
        short_paragraphs = sum(1 for p in paragraphs if len(p) < 20)

        quality_score = 50
        if 0.3 < ttr < 0.8:
            quality_score += 15
        elif ttr >= 0.8:
            quality_score += 10
        if 15 < avg_sent_len < 40:
            quality_score += 10
        if 0.1 < dialogue_ratio < 0.5:
            quality_score += 10
        if paragraph_count > 3:
            quality_score += 5
        if long_paragraphs > 0:
            quality_score -= 5
        quality_score = max(0, min(100, quality_score))

        issues = []
        if ttr < 0.2:
            issues.append({"type": "词汇丰富度低", "severity": "warning", "suggestion": "词汇重复较多，建议丰富表达方式"})
        if avg_sent_len > 60:
            issues.append({"type": "句子过长", "severity": "warning", "suggestion": "平均句长较长，建议拆分长句"})
        if dialogue_ratio < 0.05:
            issues.append({"type": "缺少对话", "severity": "info", "suggestion": "对话比例较低，适当增加角色对话可以提升可读性"})
        if long_paragraphs > paragraph_count * 0.3:
            issues.append({"type": "段落过长", "severity": "warning", "suggestion": "部分段落过长，建议分段处理"})
        if dialogue_ratio > 0.6:
            issues.append({"type": "对话过多", "severity": "info", "suggestion": "对话比例较高，建议增加叙事描写"})

        return {
            "char_count": char_count,
            "paragraph_count": paragraph_count,
            "sentence_count": sentence_count,
            "dialogue_count": dialogue_count,
            "dialogue_ratio": round(dialogue_ratio, 3),
            "description_density": round(description_density, 3),
            "ttr": round(ttr, 4),
            "unique_chars": unique_chars,
            "avg_sentence_length": round(avg_sent_len, 1),
            "max_sentence_length": max_sent_len,
            "min_sentence_length": min_sent_len,
            "long_paragraphs": long_paragraphs,
            "short_paragraphs": short_paragraphs,
            "quality_score": quality_score,
            "issues": issues,
            "rating": "优秀" if quality_score >= 80 else "良好" if quality_score >= 60 else "一般" if quality_score >= 40 else "待改进"
        }
