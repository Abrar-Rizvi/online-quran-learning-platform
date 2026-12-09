import unittest
from datetime import timedelta
from io import BytesIO
from unittest.mock import patch
from uuid import uuid4

from cloudinary.exceptions import NotAllowed
from fastapi.testclient import TestClient
from PIL import Image
from sqlmodel import Session

from backend.auth import create_access_token
from backend.blog_images import MAX_COVER_BYTES
from backend.db import get_session
from backend.main import app
from backend.models import AdminUser
from tests.base import test_engine

UPLOAD = "/admin/blog/cover-image"
TOKEN = f"{UPLOAD}/token"
FIRST_URL = "https://res.cloudinary.com/example/image/upload/blog-images/first.png"
SECOND_URL = "https://res.cloudinary.com/example/image/upload/blog-images/second.webp"


def image_bytes(format: str) -> bytes:
    image = BytesIO()
    Image.new("RGB", (24, 16), "green").save(image, format)
    return image.getvalue()


def auth(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


class BlogCoverImageTests(unittest.TestCase):
    def setUp(self):
        connection = test_engine.connect()
        self.addCleanup(connection.close)
        transaction = connection.begin()
        self.addCleanup(transaction.rollback)

        def test_session():
            with Session(connection, join_transaction_mode="create_savepoint") as session:
                yield session

        self.enterContext(patch.dict(app.dependency_overrides, {get_session: test_session}))
        self.client = self.enterContext(TestClient(app))
        self.enterContext(patch(
            "backend.routers.blog.require_cloudinary_settings",
            return_value=("example", "test-key", "test-secret"),
        ))
        self.provider = self.enterContext(patch(
            "backend.blog_images.uploader.upload", return_value={"secure_url": FIRST_URL},
        ))
        self.owner = auth(create_access_token("Blog tests"))
        with Session(connection, join_transaction_mode="create_savepoint") as session:
            self.editor_user = AdminUser(
                name="Blog editor test", email=f"{uuid4().hex}@example.com",
                password_hash="unused-test-hash", role="seo_editor", is_active=True,
            )
            session.add(self.editor_user)
            session.commit()
            self.editor_id = self.editor_user.id
            self.editor = auth(create_access_token(
                self.editor_user.email, role="seo_editor", user_id=self.editor_id,
            ))
        self.connection = connection

    def grant(self, headers):
        result = self.client.post(TOKEN, headers=headers)
        self.assertEqual(result.status_code, 200, result.text)
        self.assertEqual(result.headers["cache-control"], "no-store")
        return auth(result.json()["token"])

    def upload(self, data, headers=None, content_type="application/octet-stream"):
        return self.client.post(
            UPLOAD, content=data, headers={**(headers or {}), "Content-Type": content_type},
        )

    def test_upload_and_use_cover_on_create_edit_and_public_reads(self):
        png = image_bytes("PNG")
        uploaded = self.upload(png, self.grant(self.owner))
        self.assertEqual(uploaded.status_code, 201)
        self.assertEqual(uploaded.json(), {"url": FIRST_URL})
        self.assertEqual(self.provider.call_args.args[0], png)
        self.assertEqual(self.provider.call_args.kwargs["folder"], "blog-images")
        self.assertFalse(self.provider.call_args.kwargs["overwrite"])

        post = self.client.post("/admin/blog", headers=self.owner, json={
            "title": "Cover upload integration", "excerpt": "A summary", "content": "Article.",
            "status": "published", "cover_image_url": uploaded.json()["url"],
        })
        self.assertEqual(post.status_code, 201, post.text)
        post_data = post.json()
        admin_path = f"/admin/blog/{post_data['id']}"
        public_path = f"/blog/{post_data['slug']}"
        self.assertEqual(self.client.get(public_path).json()["cover_image_url"], FIRST_URL)

        self.provider.return_value = {"secure_url": SECOND_URL}
        replacement = self.upload(image_bytes("WEBP"), self.grant(self.editor))
        self.assertEqual(replacement.status_code, 201)
        saved = self.client.patch(admin_path, headers=self.editor, json={"cover_image_url": replacement.json()["url"]})
        self.assertEqual(saved.status_code, 200, saved.text)
        changed = self.client.patch(admin_path, headers=self.editor, json={"excerpt": "Updated summary"})
        self.assertEqual(changed.json()["cover_image_url"], SECOND_URL)
        self.assertEqual(self.client.get(public_path).json()["cover_image_url"], SECOND_URL)

    def test_upload_permissions_and_scope(self):
        data = image_bytes("JPEG")
        self.assertEqual(self.client.post(TOKEN).status_code, 401)
        self.assertEqual(self.client.post(TOKEN, headers=auth(create_access_token("Other", role="viewer"))).status_code, 403)
        self.assertEqual(self.upload(data).status_code, 401)
        self.assertEqual(self.upload(data, self.owner).status_code, 401)
        expired = create_access_token("Blog tests", timedelta(seconds=-1), audience="blog-cover-upload")
        self.assertEqual(self.upload(data, auth(expired)).status_code, 401)
        upload_token = self.grant(self.editor)
        self.assertEqual(self.client.get("/admin/blog", headers=upload_token).status_code, 401)
        self.assertEqual(self.client.post(TOKEN, headers=upload_token).status_code, 401)
        self.assertEqual(self.upload(data, upload_token).status_code, 201)
        with Session(self.connection, join_transaction_mode="create_savepoint") as session:
            editor = session.get(AdminUser, self.editor_id)
            editor.is_active = False
            session.commit()
        self.assertEqual(self.upload(data, upload_token).status_code, 401)

    def test_validates_contents_transport_and_streaming_limit(self):
        headers = self.grant(self.owner)
        for data in (b"", b"<svg></svg>", image_bytes("GIF"), image_bytes("JPEG")[:-5]):
            with self.subTest(size=len(data)):
                self.assertEqual(self.upload(data, headers).status_code, 415)
        self.assertEqual(self.upload(image_bytes("PNG"), headers, "text/plain").status_code, 415)
        self.assertEqual(self.upload(b"0" * (MAX_COVER_BYTES + 1), headers).status_code, 413)
        chunks = (b"0" * size for size in (MAX_COVER_BYTES, 1))
        self.assertEqual(self.upload(chunks, headers).status_code, 413)
        self.provider.assert_not_called()

    def test_hides_cloudinary_failures_and_rejects_insecure_urls(self):
        headers = self.grant(self.owner)
        data = image_bytes("PNG")
        self.provider.side_effect = NotAllowed("provider details containing sensitive information")
        result = self.upload(data, headers)
        self.assertEqual(result.status_code, 502)
        self.assertNotIn("sensitive information", result.text)
        self.provider.side_effect = None
        self.provider.return_value = {"secure_url": "http://example.com/image.png"}
        self.assertEqual(self.upload(data, headers).status_code, 502)
