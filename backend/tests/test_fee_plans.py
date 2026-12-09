import json
import unittest
from decimal import Decimal
from unittest.mock import patch
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlmodel import Session, select

from backend.agent.tools import get_course_fee
from backend.auth import create_access_token
from backend.db import get_session
from backend.main import app
from backend.models import AuditLog, CoursePlan, Student
from tests.base import test_engine


class FeePlanTests(unittest.TestCase):
    def setUp(self):
        connection = test_engine.connect()
        self.addCleanup(connection.close)
        transaction = connection.begin()
        self.addCleanup(transaction.rollback)

        def session_override():
            with Session(connection, join_transaction_mode="create_savepoint") as session:
                yield session

        self.connection = connection
        self.addCleanup(app.dependency_overrides.__setitem__, get_session, app.dependency_overrides[get_session])
        app.dependency_overrides[get_session] = session_override
        self.client = TestClient(app)
        self.addCleanup(self.client.close)
        self.owner = {"Authorization": f"Bearer {create_access_token('Fee tests')}"}
        self.editor = {"Authorization": f"Bearer {create_access_token('Fee tests', role='seo_editor')}"}

    def change(self, days, **body):
        return self.client.patch(f"/admin/fee-plans/{days}", headers=self.owner, json=body)

    def groups(self):
        response = self.client.get("/admin/fee-plans", headers=self.owner)
        self.assertEqual(response.status_code, 200)
        return {row["days_per_week"]: row for row in response.json()}

    def enroll(self, plan_id, price_version=None):
        identifier = uuid4().hex
        email = f"fees-{identifier}@example.com"
        with Session(self.connection, join_transaction_mode="create_savepoint") as session:
            session.add(Student(name="Fee test", email=email, registration_no=f"TEST-{identifier}"))
            session.commit()
        return self.client.post("/enrollments", headers=self.owner, json={
            "name": "Fee test", "email": email, "phone": "+1 555 555 0100", "country": "US",
            "course_plan_id": plan_id, "preferred_time": "12:30", "fee": "1.00", "currency": "EUR",
            "price_version": price_version,
        })

    def catalog(self):
        response = self.client.get("/fees")
        self.assertEqual(response.status_code, 200)
        return response.json()

    def test_snapshot_survives_group_edit_hidden_plan_and_activation(self):
        old_catalog = self.catalog()
        five = [row for row in old_catalog if row["days_per_week"] == 5]
        self.assertGreater(len(five), 1)
        plan = five[0]
        original_fee = Decimal(plan["fee"])
        new_fee = original_fee + 10

        created = self.enroll(plan["id"], plan["price_version"])
        self.assertEqual(created.status_code, 201, created.text)
        first = created.json()
        self.assertEqual(Decimal(first["fee"]), original_fee)
        self.assertEqual(first["currency"], plan["currency"])

        result = self.change(5, fee=str(new_fee))
        self.assertEqual(result.status_code, 200, result.text)
        self.assertEqual(result.json()["course_plan_count"], len(five))
        self.assertEqual(result.json()["enrollment_count"], 1)
        actual_catalog = self.catalog()
        self.assertEqual(len(old_catalog), len(actual_catalog))
        for before, after in zip(old_catalog, actual_catalog, strict=True):
            if before["days_per_week"] == 5:
                self.assertNotEqual(after["price_version"], before["price_version"])
                self.assertEqual(after, {**before, "fee": str(new_fee), "price_version": after["price_version"]})
            else:
                self.assertEqual(after, before)
        stale = self.enroll(plan["id"], plan["price_version"])
        self.assertEqual(stale.status_code, 422)
        self.assertIn("fee changed", stale.json()["detail"][0]["msg"])
        with Session(self.connection) as session:
            audit = session.exec(select(AuditLog).where(AuditLog.action == "fee_plan.update")).one()
            self.assertEqual(audit.actor_name, "Fee tests")
            self.assertEqual(audit.entity_id, "5")
            self.assertEqual(audit.before, {"days_per_week": 5, "fee": str(original_fee), "currency": plan["currency"], "is_active": True})
            self.assertEqual(audit.after, {**audit.before, "fee": str(new_fee)})

        latest_plan = next(row for row in actual_catalog if row["id"] == plan["id"])
        second = self.enroll(plan["id"], latest_plan["price_version"])
        self.assertEqual(second.status_code, 201, second.text)
        self.assertEqual(Decimal(second.json()["fee"]), new_fee)
        self.assertEqual(self.change(5, is_active=False).status_code, 200)

        activation = self.client.patch(f"/admin/enrollments/{first['id']}/status", headers=self.owner, json={"status": "active"})
        self.assertEqual(activation.status_code, 200, activation.text)
        self.assertEqual(Decimal(activation.json()["fee"]), original_fee)
        admin = self.client.get("/admin/enrollments", headers=self.owner).json()
        self.assertEqual({row["id"]: Decimal(row["fee"]) for row in admin}, {
            first["id"]: original_fee, second.json()["id"]: new_fee,
        })
        confirmation = self.client.get(f"/enrollments/confirmation/{first['confirmation_token']}").json()
        self.assertEqual(Decimal(confirmation["fee"]), original_fee)
        self.assertEqual(confirmation["currency"], plan["currency"])
        self.assertEqual(Decimal(confirmation["course_plan"]["fee"]), new_fee)
        self.assertEqual(confirmation["course_plan"]["course_id"], plan["course_id"])

    def test_hidden_plans_are_excluded_everywhere_and_last_hide_is_refused(self):
        plan = next(row for row in self.catalog() if row["days_per_week"] == 5)
        self.assertEqual(self.change(5, is_active=False).status_code, 200)
        self.assertNotIn(5, {row["days_per_week"] for row in self.catalog()})
        course = self.client.get(f"/courses/{plan['course_id']}").json()
        self.assertNotIn(5, {row["days_per_week"] for row in course["course_plans"]})
        with patch("backend.agent.tools.engine", self.connection):
            tools_result = json.loads(get_course_fee(course["name"]))
        self.assertNotIn(5, {row["days_per_week"] for row in tools_result["plans"]})
        rejected = self.enroll(plan["id"])
        self.assertEqual(rejected.status_code, 400)
        self.assertIn("no longer available", rejected.json()["detail"])
        self.assertEqual(self.change(2, is_active=False).status_code, 200)
        refused = self.change(3, is_active=False, fee="50.00")
        self.assertEqual(refused.status_code, 400)
        self.assertIn("at least one", refused.json()["detail"])
        self.assertEqual({row["days_per_week"] for row in self.catalog()}, {3})
        self.assertEqual(Decimal(self.groups()[3]["fee"]), Decimal("45.00"))

    def test_reports_mixed_values_and_changes_only_supplied_fields(self):
        before = self.groups()
        with Session(self.connection, join_transaction_mode="create_savepoint") as session:
            plan = session.exec(select(CoursePlan).where(CoursePlan.days_per_week == 2).limit(1)).one()
            plan.fee = Decimal("33.00")
            plan.is_active = False
            session.commit()
        mixed = self.groups()[2]
        self.assertTrue(mixed["inconsistent"])
        self.assertIsNone(mixed["fee"])
        self.assertIsNone(mixed["is_active"])
        fee_only = self.change(2, fee=before[2]["fee"])
        self.assertEqual(fee_only.status_code, 200)
        self.assertEqual(fee_only.json()["fee"], before[2]["fee"])
        self.assertIsNone(fee_only.json()["is_active"])
        self.assertTrue(fee_only.json()["inconsistent"])
        self.assertFalse(self.change(2, is_active=True).json()["inconsistent"])
        self.assertEqual(self.groups(), before)

    def test_owner_only_and_invalid_updates(self):
        self.assertEqual(self.client.get("/admin/fee-plans", headers=self.editor).status_code, 403)
        self.assertEqual(self.client.patch("/admin/fee-plans/5", headers=self.editor, json={"fee": "70"}).status_code, 403)
        self.assertEqual(self.change(4, fee="20").status_code, 404)
        before = self.groups()
        for body in ({}, {"fee": None}, {"is_active": None}, {"fee": "0"}, {"fee": "-1"},
                     {"fee": "10000.01"}, {"fee": "1.234"}, {"fee": "1.000"}, {"fee": "NaN"}, {"currency": "USD"}):
            with self.subTest(body=body):
                self.assertEqual(self.change(5, **body).status_code, 422)
        self.assertEqual(self.groups(), before)
