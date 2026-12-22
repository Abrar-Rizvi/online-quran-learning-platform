from fastapi import APIRouter, Depends, HTTPException, Path, Request
from sqlmodel import Session, select

from ..audit import snapshot, write_audit
from ..auth import AdminPrincipal, require_roles
from ..db import get_session
from ..models import Page
from ..models.student import utcnow
from ..schemas.page import AdminPage, AdminPageSummary, PageSummary, PageWrite, PublicPage

router = APIRouter(prefix="/pages", tags=["pages"])
_editor = require_roles("owner", "seo_editor")
admin_router = APIRouter(prefix="/admin/pages", tags=["admin"], dependencies=[Depends(_editor)])
_state = Page.page_type == "state"
_state_pages = select(Page).where(_state)
_order = (Page.sort_order, Page.id)
_published = Page.status == "published"


@router.get("", response_model=list[PageSummary])
def list_pages(session: Session = Depends(get_session)) -> list[PageSummary]:
    query = select(Page.slug, Page.title, Page.updated_at).where(_state, _published).order_by(*_order)
    return [PageSummary.model_validate(row) for row in session.exec(query)]


@router.get("/{slug}", response_model=PublicPage)
def get_page(slug: str, session: Session = Depends(get_session)) -> Page:
    page = session.exec(_state_pages.where(_published, Page.slug == slug)).first()
    if page is None:
        raise HTTPException(status_code=404, detail="Page not found.")
    return page


@admin_router.get("", response_model=list[AdminPageSummary])
def admin_list_pages(session: Session = Depends(get_session)) -> list[AdminPageSummary]:
    query = select(Page.id, Page.slug, Page.title, Page.status, Page.updated_at).where(_state).order_by(*_order)
    return [AdminPageSummary.model_validate(row) for row in session.exec(query)]


@admin_router.get("/{page_id}", response_model=AdminPage)
def admin_get_page(
    page_id: int = Path(ge=1, le=2_147_483_647),
    session: Session = Depends(get_session),
) -> Page:
    page = session.exec(_state_pages.where(Page.id == page_id)).first()
    if page is None:
        raise HTTPException(status_code=404, detail="Page not found.")
    return page


@admin_router.put("/{page_id}", response_model=AdminPage)
def admin_update_page(
    payload: PageWrite,
    request: Request,
    page_id: int = Path(ge=1, le=2_147_483_647),
    actor: AdminPrincipal = Depends(_editor),
    session: Session = Depends(get_session),
) -> AdminPage:
    page = session.exec(_state_pages.where(Page.id == page_id).with_for_update()).first()
    if page is None:
        raise HTTPException(status_code=404, detail="Page not found.")

    changes = payload.model_dump()
    if any(getattr(page, field) != value for field, value in changes.items()):
        before = snapshot(page)
        page.sqlmodel_update(changes)
        page.updated_at = utcnow()
        write_audit(session, actor, "page.update", "page", str(page_id), before, snapshot(page), request)
    result = AdminPage.model_validate(page)
    session.commit()
    return result
