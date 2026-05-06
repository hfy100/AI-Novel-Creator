from typing import Any, Dict, List, Optional
from datetime import datetime
import logging

logger = logging.getLogger("context_manager")


class ContextManager:
    MAX_CONTEXTS = 500
    MAX_HISTORY_PER_PROJECT = 1000

    def __init__(self):
        self.contexts: Dict[str, Dict[str, Any]] = {}
        self.histories: Dict[str, List[Dict[str, Any]]] = {}
        self._db_session = None

    def _enforce_limits(self) -> None:
        if len(self.contexts) > self.MAX_CONTEXTS:
            sorted_keys = sorted(
                self.contexts.keys(),
                key=lambda k: self.contexts[k].get('updated_at', '')
            )
            for key in sorted_keys[:len(self.contexts) - self.MAX_CONTEXTS]:
                del self.contexts[key]
                self.histories.pop(key, None)

    def _trim_history(self, project_id: str) -> None:
        if project_id in self.histories:
            history = self.histories[project_id]
            if len(history) > self.MAX_HISTORY_PER_PROJECT:
                self.histories[project_id] = history[-self.MAX_HISTORY_PER_PROJECT:]

    def set_db_session(self, session):
        self._db_session = session

    def create_context(self, project_id: str) -> None:
        if project_id not in self.contexts:
            self.contexts[project_id] = {
                "project_id": project_id,
                "created_at": datetime.now().isoformat(),
                "updated_at": datetime.now().isoformat(),
                "world_state": {},
                "character_states": {},
                "story_state": {},
                "metadata": {}
            }
            self.histories[project_id] = []

    def update_context(
        self,
        project_id: str,
        content: str,
        content_type: str,
        metadata: Optional[Dict[str, Any]] = None
    ) -> None:
        if project_id not in self.contexts:
            self.create_context(project_id)

        self.contexts[project_id]["updated_at"] = datetime.now().isoformat()

        self.histories[project_id].append({
            "content": content,
            "content_type": content_type,
            "metadata": metadata or {},
            "timestamp": datetime.now().isoformat()
        })

        self._trim_history(project_id)
        self._enforce_limits()
        self._persist_history_to_db(project_id, content, content_type, metadata)

    def get_context(self, project_id: str) -> Optional[Dict[str, Any]]:
        return self.contexts.get(project_id)

    def get_history(
        self,
        project_id: str,
        content_type: Optional[str] = None,
        limit: int = 10
    ) -> List[Dict[str, Any]]:
        history = self.histories.get(project_id, [])
        if content_type:
            history = [h for h in history if h.get("content_type") == content_type]
        return history[-limit:]

    def update_world_state(self, project_id: str, world_state: Dict[str, Any]) -> None:
        if project_id not in self.contexts:
            self.create_context(project_id)
        self.contexts[project_id]["world_state"] = world_state
        self.contexts[project_id]["updated_at"] = datetime.now().isoformat()
        self._persist_context_to_db(project_id)

    def update_character_state(
        self,
        project_id: str,
        character_name: str,
        state_update: Dict[str, Any]
    ) -> None:
        if project_id not in self.contexts:
            self.create_context(project_id)
        if "character_states" not in self.contexts[project_id]:
            self.contexts[project_id]["character_states"] = {}
        self.contexts[project_id]["character_states"][character_name] = state_update
        self.contexts[project_id]["updated_at"] = datetime.now().isoformat()
        self._persist_context_to_db(project_id)

    def get_character_state(self, project_id: str, character_name: str) -> Optional[Dict[str, Any]]:
        context = self.contexts.get(project_id)
        if context and "character_states" in context:
            return context["character_states"].get(character_name)
        return None

    def update_story_state(self, project_id: str, story_state: Dict[str, Any]) -> None:
        if project_id not in self.contexts:
            self.create_context(project_id)
        self.contexts[project_id]["story_state"] = story_state
        self.contexts[project_id]["updated_at"] = datetime.now().isoformat()
        self._persist_context_to_db(project_id)

    def clear_context(self, project_id: str) -> None:
        if project_id in self.contexts:
            del self.contexts[project_id]
        if project_id in self.histories:
            del self.histories[project_id]

    def get_all_contexts(self) -> Dict[str, Dict[str, Any]]:
        return self.contexts

    def _persist_context_to_db(self, project_id: str):
        if not self._db_session:
            return
        try:
            from models.persistence import PersistedContext
            ctx = self.contexts.get(project_id)
            if not ctx:
                return
            existing = self._db_session.query(PersistedContext).filter(
                PersistedContext.project_id == project_id
            ).first()
            if existing:
                existing.world_state = ctx.get("world_state", {})
                existing.character_states = ctx.get("character_states", {})
                existing.story_state = ctx.get("story_state", {})
                existing.extra_data = ctx.get("metadata", {})
            else:
                record = PersistedContext(
                    project_id=project_id,
                    world_state=ctx.get("world_state", {}),
                    character_states=ctx.get("character_states", {}),
                    story_state=ctx.get("story_state", {}),
                    extra_data=ctx.get("metadata", {})
                )
                self._db_session.add(record)
            self._db_session.commit()
        except Exception as e:
            logger.warning(f"Failed to persist context to DB: {e}")
            try:
                self._db_session.rollback()
            except Exception:
                pass

    def _persist_history_to_db(self, project_id: str, content: str, content_type: str, metadata: Optional[Dict] = None):
        if not self._db_session:
            return
        try:
            from models.persistence import PersistedHistory
            record = PersistedHistory(
                project_id=project_id,
                content=content,
                content_type=content_type,
                extra_data=metadata or {}
            )
            self._db_session.add(record)
            self._db_session.commit()
        except Exception as e:
            logger.warning(f"Failed to persist history to DB: {e}")
            try:
                self._db_session.rollback()
            except Exception:
                pass

    def load_from_db(self, session) -> None:
        try:
            from models.persistence import PersistedContext, PersistedHistory
            contexts = session.query(PersistedContext).all()
            for c in contexts:
                pid = c.project_id
                self.contexts[pid] = {
                    "project_id": pid,
                    "created_at": c.created_at.isoformat() if c.created_at else "",
                    "updated_at": c.updated_at.isoformat() if c.updated_at else "",
                    "world_state": c.world_state or {},
                    "character_states": c.character_states or {},
                    "story_state": c.story_state or {},
                    "metadata": c.extra_data or {}
                }
                self.histories[pid] = []

            histories = session.query(PersistedHistory).order_by(PersistedHistory.created_at).all()
            for h in histories:
                pid = h.project_id
                if pid not in self.histories:
                    self.histories[pid] = []
                self.histories[pid].append({
                    "content": h.content,
                    "content_type": h.content_type,
                    "metadata": h.extra_data or {},
                    "timestamp": h.created_at.isoformat() if h.created_at else ""
                })

            logger.info(f"Loaded {len(contexts)} contexts and {len(histories)} history records from DB")
        except Exception as e:
            logger.warning(f"Failed to load contexts from DB: {e}")
