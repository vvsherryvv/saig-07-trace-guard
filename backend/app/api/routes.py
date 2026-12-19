"""Keep optional visual inference out of the review desk startup path."""

from fastapi import APIRouter

from ..compat.evidence import bundle

router = APIRouter()
router.post("/api/bundle")(bundle)


@router.post("/search")
def search(data: dict):
    from ..services.retrieval import search as retrieve

    return retrieve(data)


@router.post("/observe")
def observe(data: dict):
    from ..compat.observation import observe as classify

    return classify(data)
