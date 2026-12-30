from difflib import SequenceMatcher
import secrets
from typing import Any

from django.db import connection
from django.db.models import Q
from django.shortcuts import get_object_or_404
from ninja import NinjaAPI, Schema

from .models import (
    AnatomySystem,
    AssetRelease,
    BodyRegion,
    ErrorReport,
    Quiz,
    QuizAttempt,
    SavedView,
    StructureConcept,
)

api = NinjaAPI(
    title="Corpus Atlas — Open Anatomy API",
    version="2.0.0",
    description="Free, open-source 3D anatomy taxonomy (3,742 real segmented organs), fuzzy search, quiz grading, and view sharing.",
)


class QuizSubmitIn(Schema):
    answers: dict[str, str]


class SavedViewIn(Schema):
    title: str = ""
    view_state: dict[str, Any]


class ErrorReportIn(Schema):
    concept_slug: str
    description: str


@api.get("/health")
def health(request):
    return {
        "status": "ok",
        "database": connection.vendor,
        "concepts": StructureConcept.objects.count(),
    }


@api.get("/releases/active")
def active_release(request):
    releases = AssetRelease.objects.filter(is_active=True).prefetch_related("bundles")
    return [
        {
            "version_tag": r.version_tag,
            "sex_model": r.sex_model,
            "source_dataset": r.source_dataset,
            "license_id": r.license_id,
            "attribution": r.attribution_txt,
            "derivative_archive_url": r.derivative_archive_url,
            "bundles": [
                {
                    "bundle_key": b.bundle_key,
                    "tier": b.tier,
                    "cdn_url": b.cdn_url,
                    "sha256": b.sha256,
                    "byte_size": b.byte_size,
                    "triangle_count": b.triangle_count,
                    "mesh_count": b.mesh_count,
                }
                for b in r.bundles.all()
            ],
        }
        for r in releases
    ]


@api.get("/systems")
def list_systems(request):
    return [
        {
            "slug": s.slug,
            "name": s.name,
            "default_layer_order": s.default_layer_order,
            "accent_hex": s.accent_hex,
            "description": s.description,
            "concept_count": s.primary_concepts.count(),
        }
        for s in AnatomySystem.objects.all()
    ]


@api.get("/regions")
def list_regions(request):
    return [
        {"slug": r.slug, "name": r.name, "camera_preset": r.camera_preset}
        for r in BodyRegion.objects.all()
    ]


@api.get("/structures")
def list_structures(
    request,
    system: str | None = None,
    tier: int | None = None,
    q: str | None = None,
    limit: int = 50,
    offset: int = 0,
):
    limit = max(1, min(limit, 200))
    offset = max(0, offset)
    qs = StructureConcept.objects.select_related("primary_system").all()
    if system:
        qs = qs.filter(primary_system__slug=system)
    if tier:
        qs = qs.filter(difficulty_tier=tier)
    if q and q.strip():
        term = q.strip()
        qs = qs.filter(Q(canonical_name__icontains=term) | Q(latin_name__icontains=term))
    total = qs.count()
    page = qs[offset : offset + limit]
    return {
        "total": total,
        "limit": limit,
        "offset": offset,
        "items": [
            {
                "slug": c.slug,
                "canonical_name": c.canonical_name,
                "latin_name": c.latin_name,
                "primary_system": c.primary_system.slug,
                "classification": c.classification,
                "difficulty_tier": c.difficulty_tier,
                "layer_depth_rank": c.layer_depth_rank,
            }
            for c in page
        ],
    }


@api.get("/structures/{slug}")
def get_structure(request, slug: str):
    c = get_object_or_404(
        StructureConcept.objects.select_related("primary_system").prefetch_related(
            "synonyms", "contents", "instances", "outgoing_relations__target", "regions"
        ),
        slug=slug,
    )
    content = c.contents.filter(locale="en").first()
    return {
        "slug": c.slug,
        "canonical_name": c.canonical_name,
        "latin_name": c.latin_name,
        "primary_system": c.primary_system.slug,
        "regions": [r.slug for r in c.regions.all()],
        "classification": c.classification,
        "difficulty_tier": c.difficulty_tier,
        "layer_depth_rank": c.layer_depth_rank,
        "micro_inset": c.micro_inset_slug or None,
        "fma_id": c.fma_id,
        "uberon_id": c.uberon_id,
        "synonyms": [s.term for s in c.synonyms.all()],
        "location": content.location_summary if content else "",
        "description": content.description_md if content else "",
        "function": content.function_md if content else "",
        "clinical_notes": content.clinical_notes_md if content else "",
        "content_license": content.content_license if content else "CC-BY-4.0",
        "review_status": content.review_status if content else "seed_reference",
        "relations": [
            {
                "target_slug": rel.target.slug,
                "target_name": rel.target.canonical_name,
                "type": rel.relation_type,
                "label": rel.notes,
            }
            for rel in c.outgoing_relations.all()
        ],
        "instances": [
            {
                "instance_key": inst.instance_key,
                "display_name": inst.display_name,
                "laterality": inst.laterality,
                "sex_specificity": inst.sex_specificity,
                "provenance_type": inst.provenance_type,
                "source_dataset": inst.source_dataset,
                "variant_note": inst.anatomical_variant_note,
            }
            for inst in c.instances.all()
        ],
    }


@api.get("/search")
def search_structures(request, q: str, system: str | None = None, limit: int = 15):
    query = q.strip().lower()
    if not query:
        return []
    limit = max(1, min(limit, 50))

    qs = StructureConcept.objects.select_related("primary_system")
    if system:
        qs = qs.filter(primary_system__slug=system)

    if connection.vendor == "postgresql":
        from django.contrib.postgres.search import TrigramSimilarity
        from django.db.models.functions import Greatest

        hits = (
            qs.annotate(
                score=Greatest(
                    TrigramSimilarity("canonical_name", query),
                    TrigramSimilarity("latin_name", query),
                )
            )
            .filter(score__gt=0.18)
            .order_by("-score")[:limit]
        )
        return [
            {
                "slug": c.slug,
                "canonical_name": c.canonical_name,
                "latin_name": c.latin_name,
                "primary_system": c.primary_system.slug,
                "score": round(float(c.score), 3),
            }
            for c in hits
        ]

    # Fast two-pass SQLite search: indexed substring filter first, fallback fuzzy scan if sparse
    prefix_hits = list(
        qs.filter(Q(canonical_name__icontains=query) | Q(latin_name__icontains=query))[:120]
    )
    pool = prefix_hits if len(prefix_hits) >= limit else list(qs.only("slug", "canonical_name", "latin_name", "primary_system__slug"))

    scored = []
    for c in pool:
        cname = c.canonical_name.lower()
        lname = c.latin_name.lower()
        if cname == query:
            best = 1.0
        elif cname.startswith(query):
            best = 0.94
        elif query in cname:
            best = 0.84
        elif lname and query in lname:
            best = 0.78
        else:
            best = max(SequenceMatcher(None, query, cname).ratio(), SequenceMatcher(None, query, lname).ratio() if lname else 0.0)
        if best >= 0.42:
            scored.append((best, c))

    scored.sort(key=lambda item: item[0], reverse=True)
    return [
        {
            "slug": c.slug,
            "canonical_name": c.canonical_name,
            "latin_name": c.latin_name,
            "primary_system": c.primary_system.slug,
            "score": round(score, 3),
        }
        for score, c in scored[:limit]
    ]


@api.get("/quizzes")
def list_quizzes(request):
    return [
        {
            "slug": q.slug,
            "title": q.title,
            "difficulty_tier": q.difficulty_tier,
            "quiz_mode": q.quiz_mode,
            "question_count": q.questions.count(),
        }
        for q in Quiz.objects.filter(is_published=True)
    ]


@api.get("/quizzes/{slug}")
def get_quiz(request, slug: str):
    q = get_object_or_404(Quiz.objects.prefetch_related("questions"), slug=slug, is_published=True)
    return {
        "slug": q.slug,
        "title": q.title,
        "questions": [
            {
                "id": item.id,
                "type": item.question_type,
                "prompt": item.prompt_text,
                "target_concept_slug": item.target_concept.slug if item.target_concept else None,
                "target_instance_key": item.target_instance_key or None,
                "options": item.options_json or [],
                "scene_preset": item.scene_preset,
                "sex_scope": item.sex_scope,
            }
            for item in q.questions.order_by("order_index")
        ],
    }


@api.post("/quizzes/{slug}/submit")
def submit_quiz(request, slug: str, payload: QuizSubmitIn):
    q = get_object_or_404(Quiz.objects.prefetch_related("questions"), slug=slug)
    results = []
    score = 0
    for item in q.questions.all():
        user_answer = payload.answers.get(item.id, "")
        is_correct = user_answer == item.correct_key
        if is_correct:
            score += 1
        results.append(
            {
                "question_id": item.id,
                "submitted": user_answer,
                "correct_key": item.correct_key,
                "correct": is_correct,
                "explanation": item.explanation_md,
            }
        )
    max_score = q.questions.count()
    QuizAttempt.objects.create(
        user=request.user if request.user.is_authenticated else None,
        quiz=q,
        score=score,
        max_score=max_score,
        answers_json=results,
    )
    return {"score": score, "max_score": max_score, "results": results}


@api.post("/views")
def save_view(request, payload: SavedViewIn):
    code = secrets.token_urlsafe(6)
    view = SavedView.objects.create(short_code=code, title=payload.title, view_state_json=payload.view_state)
    return {"short_code": view.short_code, "title": view.title}


@api.get("/views/{short_code}")
def get_view(request, short_code: str):
    view = get_object_or_404(SavedView, short_code=short_code)
    return {"short_code": view.short_code, "title": view.title, "view_state": view.view_state_json}


@api.post("/feedback/error-report")
def report_error(request, payload: ErrorReportIn):
    report = ErrorReport.objects.create(
        concept_slug=payload.concept_slug[:80],
        description=payload.description[:2000],
    )
    return {"id": report.id, "status": report.status}
