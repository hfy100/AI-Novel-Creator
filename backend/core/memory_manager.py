from typing import Any, Dict, List, Optional
import json
import asyncio
from datetime import datetime, timedelta
import logging

logger = logging.getLogger("memory_manager")

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import numpy as np


class MemoryManager:
    MAX_MEMORIES_PER_PROJECT = 500
    MAX_TFIDF_CACHE_SIZE = 50

    def __init__(self, max_memory_age_days: int = 30):
        self.max_memory_age_days = max_memory_age_days
        self.memories: Dict[str, List[Dict[str, Any]]] = {}
        self.character_memories: Dict[str, List[Dict[str, Any]]] = {}
        self._tfidf_cache: Dict[str, Any] = {}
        self._db_session = None

    def _enforce_memory_limits(self, project_id: str) -> None:
        if project_id in self.memories and len(self.memories[project_id]) > self.MAX_MEMORIES_PER_PROJECT:
            self.memories[project_id] = self.memories[project_id][-self.MAX_MEMORIES_PER_PROJECT:]
        if len(self._tfidf_cache) > self.MAX_TFIDF_CACHE_SIZE:
            oldest_keys = list(self._tfidf_cache.keys())[:len(self._tfidf_cache) - self.MAX_TFIDF_CACHE_SIZE]
            for k in oldest_keys:
                del self._tfidf_cache[k]

    def set_db_session(self, session):
        """保留向后兼容，但不再推荐使用长期 session"""
        self._db_session = session

    def add_memory(
        self,
        project_id: str,
        content: str,
        memory_type: str = "general",
        metadata: Optional[Dict[str, Any]] = None
    ) -> None:
        if project_id not in self.memories:
            self.memories[project_id] = []

        memory = {
            "content": content,
            "type": memory_type,
            "metadata": metadata or {},
            "created_at": datetime.now().isoformat()
        }
        self.memories[project_id].append(memory)
        self._enforce_memory_limits(project_id)
        self._invalidate_tfidf_cache(project_id)
        # 异步持久化：尝试在事件循环中调度，若不在异步上下文则同步执行
        self._persist_memory_with_fresh_session(project_id, memory, character_name=None)

    def get_memories(
        self,
        project_id: str,
        memory_type: Optional[str] = None,
        limit: int = 10
    ) -> List[Dict[str, Any]]:
        memories = self.memories.get(project_id, [])
        if memory_type:
            memories = [m for m in memories if m.get("type") == memory_type]
        return memories[-limit:]

    def search_memories(
        self,
        project_id: str,
        query: str,
        limit: int = 5
    ) -> List[Dict[str, Any]]:
        memories = self.memories.get(project_id, [])
        if not memories:
            return []
        if not query.strip():
            return memories[-limit:]

        if len(memories) > 3:
            return self._semantic_search(project_id, query, limit)
        else:
            return self._keyword_search(project_id, query, limit)

    def _semantic_search(self, project_id: str, query: str, limit: int) -> List[Dict[str, Any]]:
        memories = self.memories.get(project_id, [])
        try:
            vectorizer = self._get_or_create_tfidf(project_id, memories)
            if vectorizer is None:
                return self._keyword_search(project_id, query, limit)

            query_vec = vectorizer.transform([query])
            corpus_vec = vectorizer.transform([m["content"] for m in memories])
            scores = cosine_similarity(query_vec, corpus_vec).flatten()

            ranked = sorted(zip(memories, scores), key=lambda x: x[1], reverse=True)
            return [m for m, s in ranked[:limit] if s > 0.01]
        except Exception as e:
            logger.warning(f"Semantic search failed, falling back to keyword: {e}")
            return self._keyword_search(project_id, query, limit)

    def _keyword_search(self, project_id: str, query: str, limit: int) -> List[Dict[str, Any]]:
        memories = self.memories.get(project_id, [])
        query_lower = query.lower()
        query_chars = set(query_lower)
        scored = []
        for m in memories:
            content_lower = m["content"].lower()
            score = 0
            for word in query_lower.split():
                if word in content_lower:
                    score += 2
            for char in query_chars:
                if char in content_lower:
                    score += 0.1
            scored.append((m, score))
        scored.sort(key=lambda x: x[1], reverse=True)
        return [m for m, s in scored[:limit] if s > 0]

    def _get_or_create_tfidf(self, project_id: str, memories: List[Dict]):
        cache_key = f"{project_id}_{len(memories)}"
        if cache_key in self._tfidf_cache:
            return self._tfidf_cache[cache_key]

        try:
            texts = [m["content"] for m in memories]
            if len(texts) < 2:
                return None
            vectorizer = TfidfVectorizer(max_features=5000, token_pattern=r'(?u)\b\w+\b')
            vectorizer.fit(texts)
            self._tfidf_cache[cache_key] = vectorizer
            return vectorizer
        except Exception:
            return None

    def _invalidate_tfidf_cache(self, project_id: str):
        keys_to_remove = [k for k in self._tfidf_cache if k.startswith(f"{project_id}_")]
        for k in keys_to_remove:
            del self._tfidf_cache[k]

    def _persist_memory_to_db(self, project_id: str, memory: Dict, character_name: Optional[str] = None):
        """向后兼容：转调 _persist_memory_with_fresh_session"""
        self._persist_memory_with_fresh_session(project_id, memory, character_name)

    def _persist_memory_with_fresh_session(self, project_id: str, memory: Dict, character_name: Optional[str] = None):
        """使用临时 session 持久化记忆（每次创建新 session 并立即关闭）"""
        try:
            from database.database import SessionLocal
        except ImportError:
            return
        session = SessionLocal()
        try:
            from models.persistence import PersistedMemory
            record = PersistedMemory(
                project_id=project_id,
                content=memory["content"],
                memory_type=memory.get("type", "general"),
                extra_data=memory.get("metadata", {}),
                character_name=character_name
            )
            session.add(record)
            session.commit()
        except Exception as e:
            logger.warning(f"Failed to persist memory to DB: {e}")
            try:
                session.rollback()
            except Exception:
                pass
        finally:
            session.close()

    def load_from_db(self, session) -> None:
        try:
            from models.persistence import PersistedMemory
            records = session.query(PersistedMemory).all()
            for r in records:
                pid = r.project_id
                if pid not in self.memories:
                    self.memories[pid] = []
                memory = {
                    "content": r.content,
                    "type": r.memory_type,
                    "metadata": r.extra_data or {},
                    "created_at": r.created_at.isoformat() if r.created_at else ""
                }
                self.memories[pid].append(memory)
                if r.character_name:
                    if r.character_name not in self.character_memories:
                        self.character_memories[r.character_name] = []
                    self.character_memories[r.character_name].append(memory)
            logger.info(f"Loaded {len(records)} memories from DB")
        except Exception as e:
            logger.warning(f"Failed to load memories from DB: {e}")

    def add_character_memory(
        self,
        character_name: str,
        content: str,
        memory_type: str = "interaction",
        metadata: Optional[Dict[str, Any]] = None
    ) -> None:
        if character_name not in self.character_memories:
            self.character_memories[character_name] = []

        memory = {
            "content": content,
            "type": memory_type,
            "metadata": metadata or {},
            "created_at": datetime.now().isoformat()
        }
        self.character_memories[character_name].append(memory)

    def get_character_memory(
        self,
        character_name: str,
        memory_type: Optional[str] = None,
        limit: int = 10
    ) -> List[Dict[str, Any]]:
        memories = self.character_memories.get(character_name, [])
        if memory_type:
            memories = [m for m in memories if m.get("type") == memory_type]
        return memories[-limit:]

    def get_recent_memories(
        self,
        project_id: str,
        hours: int = 24
    ) -> List[Dict[str, Any]]:
        memories = self.memories.get(project_id, [])
        cutoff = datetime.now() - timedelta(hours=hours)
        cutoff_iso = cutoff.isoformat()
        return [m for m in memories if m["created_at"] > cutoff_iso]

    def clear_old_memories(self, project_id: str) -> int:
        if project_id not in self.memories:
            return 0
        cutoff = datetime.now() - timedelta(days=self.max_memory_age_days)
        cutoff_iso = cutoff.isoformat()
        original_count = len(self.memories[project_id])
        self.memories[project_id] = [
            m for m in self.memories[project_id]
            if m["created_at"] > cutoff_iso
        ]
        return original_count - len(self.memories[project_id])

    def clear_character_memories(self, character_name: str) -> None:
        if character_name in self.character_memories:
            del self.character_memories[character_name]

    def get_memory_stats(self, project_id: str) -> Dict[str, Any]:
        memories = self.memories.get(project_id, [])
        memory_types = {}
        for m in memories:
            mtype = m.get("type", "unknown")
            memory_types[mtype] = memory_types.get(mtype, 0) + 1

        return {
            "total": len(memories),
            "by_type": memory_types,
            "oldest": memories[0]["created_at"] if memories else None,
            "newest": memories[-1]["created_at"] if memories else None,
            "search_mode": "semantic_tfidf"
        }



