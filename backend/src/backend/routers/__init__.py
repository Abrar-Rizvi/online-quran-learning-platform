from .admin import me_router as admin_me_router
from .admin import router as admin_router
from .admin_courses import router as admin_courses_router
from .admin_fee_plans import router as admin_fee_plans_router
from .admin_users import router as admin_users_router
from .audit import router as audit_router
from .auth import router as auth_router
from .blog import admin_router as admin_blog_router
from .blog import cover_images_router as admin_blog_cover_images_router
from .blog import router as blog_router
from .chat import router as chat_router
from .courses import router as courses_router
from .enrollments import router as enrollments_router
from .fees import router as fees_router
from .image_alts import admin_router as admin_image_alts_router
from .image_alts import router as image_alts_router
from .redirects import admin_router as admin_redirects_router
from .redirects import router as redirects_router
from .trial_requests import admin_router as admin_trial_requests_router
from .trial_requests import router as trial_requests_router

__all__ = [
    "admin_blog_cover_images_router",
    "admin_blog_router",
    "admin_courses_router",
    "admin_fee_plans_router",
    "admin_image_alts_router",
    "admin_me_router",
    "admin_redirects_router",
    "admin_router",
    "admin_trial_requests_router",
    "admin_users_router",
    "audit_router",
    "auth_router",
    "blog_router",
    "chat_router",
    "courses_router",
    "enrollments_router",
    "fees_router",
    "image_alts_router",
    "redirects_router",
    "trial_requests_router",
]
