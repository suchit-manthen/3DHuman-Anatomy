"""
Bulk-seeds PostgreSQL/SQLite from seed_catalog.json (1,948+ concepts, 3,742+ real GLB organ instances).
Run: python manage.py seed_anatomy
"""
import json
from pathlib import Path

from django.core.management.base import BaseCommand
from django.db import transaction

from anatomy.models import (
    AnatomySystem,
    AssetRelease,
    BodyRegion,
    Quiz,
    QuizQuestion,
    StructureConcept,
    StructureContent,
    StructureInstance,
    StructureRelation,
    StructureSynonym,
)

DEFAULT_SYSTEMS = [
    ("skeletal", "Skeletal System", 10, "#C5B495"),
    ("articular", "Articular System (Joints & Ligaments)", 18, "#9EAAB5"),
    ("nervous", "Nervous System", 26, "#D1A12F"),
    ("cardiovascular", "Cardiovascular System", 34, "#BC363C"),
    ("circulatory", "Circulatory System (Alias)", 35, "#BC363C"),
    ("endocrine", "Endocrine System", 40, "#875DA8"),
    ("lymphatic", "Lymphatic System", 45, "#4E8D5E"),
    ("renal", "Urinary (Renal) System", 50, "#A66A38"),
    ("urinary", "Urinary System (Alias)", 51, "#A66A38"),
    ("reproductive", "Reproductive System", 54, "#B15D7B"),
    ("digestive", "Digestive System", 60, "#A66E51"),
    ("respiratory", "Respiratory System", 66, "#6D8DA6"),
    ("muscular", "Muscular System", 82, "#9F3E44"),
    ("regional", "Fascia & Regional Envelope", 94, "#B69C89"),
    ("integumentary", "Integumentary & Breast", 100, "#CFA58E"),
]

DEFAULT_REGIONS = [
    ("head-neck", "Head & Neck"),
    ("thorax", "Thorax"),
    ("abdomen", "Abdomen"),
    ("pelvis", "Pelvis"),
    ("upper-limb", "Upper Limb"),
    ("lower-limb", "Lower Limb"),
    ("back", "Back & Spine"),
]


class Command(BaseCommand):
    help = "Bulk-seeds anatomy systems, regions, 3,700+ real GLB structures, quizzes, and releases."

    @transaction.atomic
    def handle(self, *args, **options):
        sys_objs = {}
        for slug, name, order, color in DEFAULT_SYSTEMS:
            obj, _ = AnatomySystem.objects.update_or_create(
                slug=slug,
                defaults={"name": name, "default_layer_order": order, "accent_hex": color},
            )
            sys_objs[slug] = obj

        for slug, name in DEFAULT_REGIONS:
            BodyRegion.objects.update_or_create(slug=slug, defaults={"name": name})

        AssetRelease.objects.update_or_create(
            version_tag="z-anatomy-male-2.0",
            defaults={
                "sex_model": "male",
                "source_dataset": "Z-Anatomy (derived from BodyParts3D, DBCLS)",
                "license_id": "CC-BY-SA-4.0",
                "attribution_txt": "Z-Anatomy (Kousaku Okubo, Gauthier Kervyn, Colline Brassard, Christophe Céleste) derived from BodyParts3D © DBCLS. Licensed CC BY-SA 4.0.",
                "is_active": True,
            },
        )
        AssetRelease.objects.update_or_create(
            version_tag="hubmap-hra-female-v1.5",
            defaults={
                "sex_model": "female",
                "source_dataset": "NIH Human Reference Atlas (HuBMAP) / Visible Human Female (NLM)",
                "license_id": "CC-BY-4.0",
                "attribution_txt": "Human Reference Atlas 3D Reference Organ Library (HuBMAP Consortium / NIH), derived from NLM Visible Human Female. Licensed CC BY 4.0.",
                "is_active": True,
            },
        )

        seed_path = Path(__file__).resolve().parents[2] / "seed_catalog.json"
        if not seed_path.exists():
            self.stdout.write(self.style.WARNING("seed_catalog.json not found; seeded systems only."))
            return

        data = json.loads(seed_path.read_text(encoding="utf-8"))

        # Bulk-upsert concepts
        existing_concepts = {c.slug: c for c in StructureConcept.objects.all()}
        to_create = []
        to_update = []
        for item in data.get("concepts", []):
            slug = item["slug"][:80]
            sys_slug = item["primarySystem"]
            sys_obj = sys_objs.get(sys_slug) or sys_objs["skeletal"]
            if slug in existing_concepts:
                c = existing_concepts[slug]
                c.canonical_name = item["canonicalName"][:180]
                c.latin_name = (item.get("latinName") or "")[:180]
                c.primary_system = sys_obj
                c.classification = (item.get("classification") or "Anatomical structure")[:120]
                c.difficulty_tier = item.get("difficultyTier", 2)
                c.layer_depth_rank = item.get("layerDepthRank", 50)
                c.micro_inset_slug = (item.get("microInset") or "")[:40]
                to_update.append(c)
            else:
                to_create.append(
                    StructureConcept(
                        slug=slug,
                        canonical_name=item["canonicalName"][:180],
                        latin_name=(item.get("latinName") or "")[:180],
                        primary_system=sys_obj,
                        classification=(item.get("classification") or "Anatomical structure")[:120],
                        difficulty_tier=item.get("difficultyTier", 2),
                        layer_depth_rank=item.get("layerDepthRank", 50),
                        micro_inset_slug=(item.get("microInset") or "")[:40],
                        fma_id=item.get("fmaId"),
                        uberon_id=item.get("uberonId"),
                    )
                )

        if to_create:
            StructureConcept.objects.bulk_create(to_create, batch_size=500, ignore_conflicts=True)
        if to_update:
            StructureConcept.objects.bulk_update(
                to_update,
                ["canonical_name", "latin_name", "primary_system", "classification", "difficulty_tier", "layer_depth_rank", "micro_inset_slug"],
                batch_size=500,
            )

        concept_objs = {c.slug: c for c in StructureConcept.objects.all()}

        # Bulk-insert contents & synonyms cleanly
        StructureContent.objects.all().delete()
        StructureSynonym.objects.all().delete()
        contents = []
        synonyms = []
        for item in data.get("concepts", []):
            c = concept_objs.get(item["slug"][:80])
            if not c:
                continue
            contents.append(
                StructureContent(
                    concept=c,
                    locale="en",
                    location_summary=item.get("location", ""),
                    description_md=item.get("description", ""),
                    function_md=item.get("function", ""),
                    clinical_notes_md=item.get("clinicalNotes", ""),
                    content_license=item.get("contentLicense", "CC-BY-4.0"),
                    review_status=item.get("reviewStatus", "seed_reference"),
                )
            )
            for syn in item.get("synonyms", [])[:8]:
                if syn:
                    synonyms.append(StructureSynonym(concept=c, term=syn[:180], term_type="english"))

        StructureContent.objects.bulk_create(contents, batch_size=500, ignore_conflicts=True)
        StructureSynonym.objects.bulk_create(synonyms, batch_size=1000)

        # Relations
        rels = []
        for item in data.get("concepts", []):
            src = concept_objs.get(item["slug"][:80])
            for rel in item.get("relations", []):
                tgt = concept_objs.get(rel["targetSlug"][:80])
                if src and tgt:
                    rels.append(StructureRelation(source=src, target=tgt, relation_type=rel["type"], notes=rel.get("label", "")[:200]))
        if rels:
            StructureRelation.objects.bulk_create(rels, batch_size=500, ignore_conflicts=True)

        # Physical 3D instances (3,742 real organs!)
        StructureInstance.objects.all().delete()
        inst_rows = []
        seen_keys = set()
        for inst in data.get("instances", []):
            key = inst["instanceKey"][:100]
            c = concept_objs.get(inst["conceptSlug"][:80])
            if not c or key in seen_keys:
                continue
            seen_keys.add(key)
            inst_rows.append(
                StructureInstance(
                    concept=c,
                    instance_key=key,
                    display_name=inst["displayName"][:200],
                    laterality=inst.get("laterality", "midline"),
                    sex_specificity=inst.get("sexSpecificity", "shared"),
                    provenance_type=inst.get("provenanceType", "cadaveric_male"),
                    source_dataset=inst.get("sourceDataset", "Z-Anatomy")[:120],
                    anatomical_variant_note=inst.get("variantNote", ""),
                )
            )
        StructureInstance.objects.bulk_create(inst_rows, batch_size=500, ignore_conflicts=True)

        # Quizzes
        for q in data.get("quizzes", []):
            qobj, _ = Quiz.objects.update_or_create(
                slug=q["quizId"],
                defaults={
                    "title": q["quizId"].replace("-", " ").title(),
                    "system": sys_objs.get(q["system"]),
                    "difficulty_tier": q.get("difficulty", 1),
                    "quiz_mode": q.get("type", "mixed"),
                    "is_published": True,
                },
            )
            QuizQuestion.objects.update_or_create(
                id=q["id"],
                defaults={
                    "quiz": qobj,
                    "question_type": q["type"],
                    "prompt_text": q["prompt"],
                    "target_concept": concept_objs.get(q.get("targetConceptSlug")),
                    "target_instance_key": (q.get("targetOrganIds") or [""])[0],
                    "options_json": q.get("options") or [],
                    "correct_key": q["correctKey"],
                    "explanation_md": q.get("explanation", ""),
                    "sex_scope": q.get("sexScope", "both"),
                    "scene_preset": {"systems": q.get("presetSystems", ["skeletal"])},
                },
            )

        self.stdout.write(
            self.style.SUCCESS(
                f"Seeded {len(concept_objs)} concepts and {len(inst_rows)} physical 3D instances from seed_catalog.json"
            )
        )
