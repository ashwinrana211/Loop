"""Release 1 integration checks with an isolated database and a fake AI provider.

Run: python -m unittest discover -s tests -v
"""
import unittest
from unittest.mock import Mock, patch
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event, select
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.ai.providers.base import AIResponse, AIRetryableProviderError
from app.auth.security import create_access_token
from app.db.session import Base, get_db
from app.main import app
from app.models import Conversation, LearningSetup, Message, Subject, Topic, User


class LearningSetupTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
        def configure_sqlite(connection, _):
            connection.execute("PRAGMA foreign_keys=ON")
            # Existing streak queries use PostgreSQL timezone('UTC', timestamp).
            # These fixtures are UTC; emulate that function in the test DB only.
            connection.create_function("timezone", 2, lambda zone, value: value)
        event.listen(self.engine, "connect", configure_sqlite)
        Base.metadata.create_all(self.engine)
        self.sessions = sessionmaker(bind=self.engine)
        with self.sessions() as db:
            db.add_all([User(id=1, email="first@example.test", full_name="First", password_hash="unused"),
                        User(id=2, email="second@example.test", full_name="Second", password_hash="unused")])
            db.commit()

        def test_db():
            with self.sessions() as db:
                yield db

        app.dependency_overrides[get_db] = test_db
        self.client = TestClient(app)
        self.headers = {"Authorization": f"Bearer {create_access_token('1')}"}
        self.other_headers = {"Authorization": f"Bearer {create_access_token('2')}"}
        self.payload = {"request_id": str(uuid4()), "goal": "Learn Python", "experience": "beginner",
                        "outline": {"subject_name": "Python", "topics": ["Variables", "Loops", "Functions"], "first_topic_index": 1}}

    def tearDown(self):
        self.client.close()
        app.dependency_overrides.clear()
        self.engine.dispose()

    def confirm(self):
        response = self.client.post("/learning-setup", json=self.payload, headers=self.headers)
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()

    def counts(self):
        with self.sessions() as db:
            return tuple(db.query(model).count() for model in [Subject, Topic, Conversation, Message, LearningSetup])

    def test_preview_is_validated_and_does_not_save_learning_records(self):
        provider = Mock()
        provider.complete.return_value = AIResponse(content='```json\n{"subject_name":" Python ","topics":["Variables","Loops","Functions"],"first_topic_index":0}\n```', model="fake")
        with patch("app.learning_setup.service.get_provider", return_value=provider):
            response = self.client.post("/learning-setup/outline", json={"goal": "Learn Python"}, headers=self.headers)
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(response.json()["subject_name"], "Python")
        self.assertEqual(self.counts(), (0, 0, 0, 0, 0))

    def test_invalid_provider_output_and_outage_allow_manual_setup(self):
        for content in ["not json", '{"subject_name":"Python","topics":["Loops"],"first_topic_index":9}',
                        '{"subject_name":"Python","topics":["Loops","loops"]}']:
            with self.subTest(content=content):
                provider = Mock()
                provider.complete.return_value = AIResponse(content=content, model="fake")
                with self.assertLogs("app.learning_setup.router", level="ERROR"), patch("app.learning_setup.service.get_provider", return_value=provider):
                    response = self.client.post("/learning-setup/outline", json={"goal": "Python"}, headers=self.headers)
                self.assertEqual(response.status_code, 503)
                self.assertEqual(self.counts(), (0, 0, 0, 0, 0))
        # Confirmation is independent of provider availability.
        self.confirm()

    def test_confirmation_saves_chosen_topic_and_initial_request_atomically(self):
        result = self.confirm()
        with self.sessions() as db:
            topic = db.get(Topic, result["topic_id"])
            conversation = db.get(Conversation, result["conversation_id"])
            message = db.scalars(select(Message)).one()
            self.assertEqual(topic.name, "Loops")
            self.assertEqual(conversation.topic_id, topic.id)
            self.assertEqual(topic.subject_id, result["subject_id"])
            self.assertIn("Learn Python", message.content)
        self.assertEqual(self.counts(), (1, 3, 1, 1, 1))

    def test_repeated_confirmation_returns_same_records(self):
        first = self.confirm()
        self.assertEqual(self.confirm(), first)
        self.assertEqual(self.counts(), (1, 3, 1, 1, 1))

    def test_reusing_receipt_for_different_outline_is_rejected(self):
        self.confirm()
        self.payload["outline"]["subject_name"] = "Different"
        response = self.client.post("/learning-setup", json=self.payload, headers=self.headers)
        self.assertEqual(response.status_code, 409)
        self.assertEqual(self.counts(), (1, 3, 1, 1, 1))

    def test_receipt_is_scoped_to_user(self):
        first = self.confirm()
        response = self.client.post("/learning-setup", json=self.payload, headers=self.other_headers)
        self.assertEqual(response.status_code, 200)
        self.assertNotEqual(response.json()["subject_id"], first["subject_id"])

    def test_invalid_names_topics_and_selection_create_nothing(self):
        for outline in [{"subject_name": " ", "topics": ["Loops"]},
                        {"subject_name": "Python", "topics": []},
                        {"subject_name": "Python", "topics": [" "]},
                        {"subject_name": "Python", "topics": ["Loops", "loops"]},
                        {"subject_name": "Python", "topics": ["Loops"], "first_topic_index": 1},
                        {"subject_name": "Python", "topics": [str(i) for i in range(9)]}]:
            with self.subTest(outline=outline):
                response = self.client.post("/learning-setup", json={**self.payload, "outline": outline}, headers=self.headers)
                self.assertEqual(response.status_code, 422)
                self.assertEqual(self.counts(), (0, 0, 0, 0, 0))

    def test_deleted_setup_cannot_be_recreated_by_old_retry(self):
        result = self.confirm()
        response = self.client.delete(f"/subjects/{result['subject_id']}", headers=self.headers)
        self.assertEqual(response.status_code, 204)
        response = self.client.post("/learning-setup", json=self.payload, headers=self.headers)
        self.assertEqual(response.status_code, 410, response.text)
        self.assertEqual(self.counts(), (0, 0, 0, 0, 1))

    def test_context_and_reply_reject_other_users(self):
        result = self.confirm()
        path = f"/ai/conversations/{result['conversation_id']}"
        self.assertEqual(self.client.get(path + "/context", headers=self.other_headers).status_code, 404)
        self.assertEqual(self.client.post(path + "/reply", json={"user_message_id": 1}, headers=self.other_headers).status_code, 404)

    def test_context_preview_matches_topic_and_excludes_messages(self):
        result = self.confirm()
        response = self.client.get(f"/ai/conversations/{result['conversation_id']}/context", headers=self.headers)
        self.assertEqual(response.status_code, 200, response.text)
        context = response.json()
        self.assertEqual(context["scope"], "topic")
        self.assertEqual(context["topic"]["name"], "Loops")
        self.assertNotIn("recent_messages", context)
        self.assertEqual(context["topic_progress"]["direct_study_session_count"], 0)

    def test_failed_first_reply_can_be_retried_without_duplicate_messages(self):
        result = self.confirm()
        path = f"/ai/conversations/{result['conversation_id']}"
        message = self.client.get(path + "/messages", headers=self.headers).json()[0]
        provider = Mock()
        provider.complete.side_effect = AIRetryableProviderError("outage")
        with self.assertLogs("app.ai.router", level="ERROR"), patch("app.ai.service.get_provider", return_value=provider):
            response = self.client.post(path + "/reply", json={"user_message_id": message["id"]}, headers=self.headers)
        self.assertEqual(response.status_code, 503)
        self.assertEqual(self.counts()[3], 1)
        provider.complete.side_effect = None
        provider.complete.return_value = AIResponse(content="A loop repeats an action. What might you repeat?", model="fake")
        with patch("app.ai.service.get_provider", return_value=provider):
            reply = self.client.post(path + "/reply", json={"user_message_id": message["id"]}, headers=self.headers)
            repeated = self.client.post(path + "/reply", json={"user_message_id": message["id"]}, headers=self.headers)
        self.assertEqual(reply.status_code, 200, reply.text)
        self.assertEqual(reply.json()["id"], repeated.json()["id"])
        self.assertEqual(provider.complete.call_count, 2)  # one outage, one success
        self.assertEqual(self.counts()[3], 2)

    def test_reply_for_outdated_message_is_rejected(self):
        result = self.confirm()
        with self.sessions() as db:
            from app.models.enums import MessageRole
            db.add(Message(conversation_id=result["conversation_id"], role=MessageRole.USER, content="A newer question"))
            db.commit()
        response = self.client.post(f"/ai/conversations/{result['conversation_id']}/reply", json={"user_message_id": 1}, headers=self.headers)
        self.assertEqual(response.status_code, 409)

    def test_dashboard_has_starting_topic_without_study_sessions(self):
        empty = self.client.get("/dashboard", headers=self.headers).json()
        self.assertIsNone(empty["learning_start"])
        result = self.confirm()
        response = self.client.get("/dashboard", headers=self.headers)
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(response.json()["learning_start"]["conversation_id"], result["conversation_id"])
        self.assertEqual(response.json()["overview"]["total_study_sessions"], 0)
        other = self.client.get("/dashboard", headers=self.other_headers).json()
        self.assertIsNone(other["learning_start"])

    def test_new_endpoints_require_authentication(self):
        self.assertEqual(self.client.post("/learning-setup", json=self.payload).status_code, 401)
        self.assertEqual(self.client.post("/learning-setup/outline", json={"goal": "Python"}).status_code, 401)

    def test_failed_transaction_leaves_no_partial_setup(self):
        def fail_receipt(mapper, connection, receipt):
            raise RuntimeError("Simulated database write failure")
        event.listen(LearningSetup, "before_insert", fail_receipt)
        try:
            with self.assertRaises(RuntimeError):
                self.client.post("/learning-setup", json=self.payload, headers=self.headers)
        finally:
            event.remove(LearningSetup, "before_insert", fail_receipt)
        self.assertEqual(self.counts(), (0, 0, 0, 0, 0))

    def test_existing_general_chat_still_sends_and_persists_replies(self):
        conversation = self.client.post("/ai/conversations", json={}, headers=self.headers).json()
        path = f"/ai/conversations/{conversation['id']}"
        provider = Mock()
        provider.complete.return_value = AIResponse(content="Hello! What would you like to explore?", model="fake")
        with patch("app.ai.service.get_provider", return_value=provider):
            response = self.client.post(path + "/messages", json={"content": "Hello"}, headers=self.headers)
        self.assertEqual(response.status_code, 201, response.text)
        messages = self.client.get(path + "/messages", headers=self.headers).json()
        self.assertEqual([message["role"] for message in messages], ["user", "assistant"])
        preview = self.client.get(path + "/context", headers=self.headers).json()
        self.assertEqual(preview["scope"], "general")
        self.assertIsNone(preview["subject"])


if __name__ == "__main__":
    unittest.main()
