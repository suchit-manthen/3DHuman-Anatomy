import uuid
from django.conf import settings
from django.db import models


class AnatomySystem(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    slug = models.SlugField(unique=True, max_length=40)
    name = models.CharField(max_length=120)
    default_layer_order = models.PositiveSmallIntegerField()
    accent_hex = models.CharField(max_length=7)
    description = models.TextField(blank=True, default="")

    class Meta:
        ordering = ["default_layer_order"]

    def __str__(self) -> str:
        return self.name


class BodyRegion(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    slug = models.SlugField(unique=True, max_length=40)
    name = models.CharField(max_length=120)
    parent = models.ForeignKey("self", null=True, blank=True, on_delete=models.SET_NULL)
    camera_preset = models.JSONField(null=True, blank=True)

    def __str__(self) -> str:
        return self.name


class StructureConcept(models.Model):
    DIFFICULTY_CHOICES = [(1, "Foundational"), (2, "Intermediate"), (3, "Advanced")]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    slug = models.SlugField(unique=True, max_length=80)
    canonical_name = models.CharField(max_length=180)
    latin_name = models.CharField(max_length=180, blank=True, default="")
    primary_system = models.ForeignKey(AnatomySystem, on_delete=models.PROTECT, related_name="primary_concepts")
    secondary_systems = models.ManyToManyField(AnatomySystem, blank=True, related_name="secondary_concepts")
    regions = models.ManyToManyField(BodyRegion, blank=True, related_name="concepts")
    classification = models.CharField(max_length=120)
    difficulty_tier = models.PositiveSmallIntegerField(choices=DIFFICULTY_CHOICES, default=2)
    is_microscopic_ref = models.BooleanField(default=False)
    fma_id = models.CharField(max_length=40, null=True, blank=True)
    uberon_id = models.CharField(max_length=40, null=True, blank=True)
    ta_term_code = models.CharField(max_length=40, null=True, blank=True)
    layer_depth_rank = models.PositiveSmallIntegerField(default=50)
    micro_inset_slug = models.CharField(max_length=40, blank=True, default="")
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["layer_depth_rank", "canonical_name"]

    def __str__(self) -> str:
        return self.canonical_name


class StructureInstance(models.Model):
    LATERALITY_CHOICES = [("left", "Left"), ("right", "Right"), ("midline", "Midline"), ("bilateral", "Bilateral")]
    SEX_CHOICES = [("shared", "Shared"), ("male", "Male"), ("female", "Female")]
    PROVENANCE_CHOICES = [
        ("procedural_male", "Procedural Male"),
        ("procedural_female", "Procedural Female"),
        ("procedural_shared", "Procedural Shared"),
        ("cadaveric_male", "Cadaveric Male"),
        ("cadaveric_female", "Cadaveric Female"),
        ("adapted_registered", "Adapted / Registered"),
        ("macro_envelope", "Macro Envelope"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    concept = models.ForeignKey(StructureConcept, on_delete=models.CASCADE, related_name="instances")
    instance_key = models.CharField(max_length=100, unique=True)
    display_name = models.CharField(max_length=200)
    laterality = models.CharField(max_length=16, choices=LATERALITY_CHOICES)
    sex_specificity = models.CharField(max_length=12, choices=SEX_CHOICES, default="shared")
    provenance_type = models.CharField(max_length=32, choices=PROVENANCE_CHOICES, default="procedural_shared")
    source_dataset = models.CharField(max_length=120, default="Built-in Procedural Model (MIT)")
    anatomical_variant_note = models.TextField(blank=True, default="")
    bounding_box = models.JSONField(null=True, blank=True)
    centroid = models.JSONField(null=True, blank=True)

    def __str__(self) -> str:
        return self.display_name


class StructureSynonym(models.Model):
    TERM_TYPES = [
        ("english", "English"),
        ("latin", "Latin"),
        ("abbreviation", "Abbreviation"),
        ("eponym", "Eponym"),
        ("legacy", "Legacy"),
    ]
    concept = models.ForeignKey(StructureConcept, on_delete=models.CASCADE, related_name="synonyms")
    term = models.CharField(max_length=180, db_index=True)
    term_type = models.CharField(max_length=24, choices=TERM_TYPES, default="english")
    locale = models.CharField(max_length=12, default="en")


class StructureRelation(models.Model):
    RELATION_TYPES = [
        ("part_of", "Part of"),
        ("articulation", "Articulates with"),
        ("origin_at", "Origin at"),
        ("insertion_at", "Insertion at"),
        ("arterial_supply", "Arterial supply"),
        ("venous_drainage", "Venous drainage"),
        ("innervated_by", "Innervated by"),
        ("lymphatic_drainage", "Lymphatic drainage"),
        ("adjacent_to", "Adjacent to"),
        ("branches_from", "Branches from"),
        ("tributary_of", "Tributary of"),
    ]
    source = models.ForeignKey(StructureConcept, on_delete=models.CASCADE, related_name="outgoing_relations")
    target = models.ForeignKey(StructureConcept, on_delete=models.CASCADE, related_name="incoming_relations")
    relation_type = models.CharField(max_length=32, choices=RELATION_TYPES)
    notes = models.CharField(max_length=200, blank=True, default="")

    class Meta:
        unique_together = ("source", "target", "relation_type")


class StructureContent(models.Model):
    REVIEW_CHOICES = [
        ("seed_reference", "Seed Reference"),
        ("draft", "Draft"),
        ("clinically_reviewed", "Clinically Reviewed"),
        ("needs_revision", "Needs Revision"),
    ]
    concept = models.ForeignKey(StructureConcept, on_delete=models.CASCADE, related_name="contents")
    locale = models.CharField(max_length=12, default="en")
    location_summary = models.TextField(blank=True, default="")
    description_md = models.TextField(blank=True, default="")
    function_md = models.TextField(blank=True, default="")
    clinical_notes_md = models.TextField(blank=True, default="")
    source_attribution = models.CharField(max_length=200, default="Open Anatomy Learning Platform (Original)")
    content_license = models.CharField(max_length=40, default="CC-BY-4.0")
    review_status = models.CharField(max_length=24, choices=REVIEW_CHOICES, default="seed_reference")
    reviewed_by = models.CharField(max_length=120, blank=True, default="")
    reviewed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        unique_together = ("concept", "locale")


class AssetRelease(models.Model):
    version_tag = models.CharField(max_length=60, unique=True)
    sex_model = models.CharField(max_length=16, choices=[("male", "Male"), ("female", "Female"), ("both", "Both")])
    source_dataset = models.CharField(max_length=200)
    license_id = models.CharField(max_length=40)
    attribution_txt = models.TextField()
    derivative_archive_url = models.URLField(blank=True, default="")
    is_active = models.BooleanField(default=True)


class AssetBundle(models.Model):
    release = models.ForeignKey(AssetRelease, on_delete=models.CASCADE, related_name="bundles")
    system = models.ForeignKey(AnatomySystem, null=True, blank=True, on_delete=models.SET_NULL)
    bundle_key = models.CharField(max_length=60)
    tier = models.CharField(max_length=16, choices=[("desktop", "Desktop"), ("mobile", "Mobile"), ("proxy", "Proxy")])
    cdn_url = models.CharField(max_length=300)
    sha256 = models.CharField(max_length=64, blank=True, default="")
    byte_size = models.BigIntegerField(default=0)
    triangle_count = models.IntegerField(default=0)
    mesh_count = models.IntegerField(default=0)


class Quiz(models.Model):
    slug = models.SlugField(unique=True, max_length=80)
    title = models.CharField(max_length=160)
    system = models.ForeignKey(AnatomySystem, null=True, blank=True, on_delete=models.SET_NULL)
    difficulty_tier = models.PositiveSmallIntegerField(default=1)
    quiz_mode = models.CharField(max_length=24, default="mixed")
    is_published = models.BooleanField(default=True)


class QuizQuestion(models.Model):
    id = models.CharField(primary_key=True, max_length=64)
    quiz = models.ForeignKey(Quiz, on_delete=models.CASCADE, related_name="questions")
    question_type = models.CharField(max_length=24)
    prompt_text = models.TextField()
    target_concept = models.ForeignKey(StructureConcept, null=True, blank=True, on_delete=models.SET_NULL)
    target_instance_key = models.CharField(max_length=100, blank=True, default="")
    scene_preset = models.JSONField(null=True, blank=True)
    options_json = models.JSONField(null=True, blank=True)
    correct_key = models.CharField(max_length=100)
    explanation_md = models.TextField(default="")
    sex_scope = models.CharField(max_length=12, default="both")
    order_index = models.PositiveSmallIntegerField(default=0)


class QuizAttempt(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL)
    quiz = models.ForeignKey(Quiz, on_delete=models.CASCADE, related_name="attempts")
    score = models.PositiveSmallIntegerField()
    max_score = models.PositiveSmallIntegerField()
    answers_json = models.JSONField(default=list)
    completed_at = models.DateTimeField(auto_now_add=True)


class FSRSCardState(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="fsrs_cards")
    concept = models.ForeignKey(StructureConcept, on_delete=models.CASCADE)
    stability = models.FloatField(default=0.0)
    difficulty = models.FloatField(default=0.0)
    elapsed_days = models.IntegerField(default=0)
    scheduled_days = models.IntegerField(default=0)
    reps = models.IntegerField(default=0)
    lapses = models.IntegerField(default=0)
    state = models.PositiveSmallIntegerField(default=0)
    due_at = models.DateTimeField(auto_now_add=True)
    last_review_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        unique_together = ("user", "concept")


class SavedView(models.Model):
    short_code = models.CharField(max_length=16, unique=True)
    title = models.CharField(max_length=140, blank=True, default="")
    view_state_json = models.JSONField()
    created_at = models.DateTimeField(auto_now_add=True)


class ErrorReport(models.Model):
    concept_slug = models.CharField(max_length=80)
    description = models.TextField()
    status = models.CharField(max_length=20, default="open")
    created_at = models.DateTimeField(auto_now_add=True)
