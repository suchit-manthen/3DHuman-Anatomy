from django.contrib import admin
from .models import (
    AnatomySystem,
    AssetBundle,
    AssetRelease,
    BodyRegion,
    ErrorReport,
    Quiz,
    QuizQuestion,
    StructureConcept,
    StructureContent,
    StructureInstance,
    StructureRelation,
    StructureSynonym,
)

admin.site.register(AnatomySystem)
admin.site.register(BodyRegion)


@admin.register(StructureConcept)
class StructureConceptAdmin(admin.ModelAdmin):
    list_display = ("canonical_name", "latin_name", "primary_system", "classification", "difficulty_tier", "layer_depth_rank")
    list_filter = ("primary_system", "difficulty_tier")
    search_fields = ("canonical_name", "latin_name", "slug")


@admin.register(StructureContent)
class StructureContentAdmin(admin.ModelAdmin):
    list_display = ("concept", "locale", "content_license", "review_status", "reviewed_by")
    list_filter = ("review_status", "content_license", "locale")


admin.site.register(StructureInstance)
admin.site.register(StructureSynonym)
admin.site.register(StructureRelation)
admin.site.register(AssetRelease)
admin.site.register(AssetBundle)
admin.site.register(Quiz)
admin.site.register(QuizQuestion)


@admin.register(ErrorReport)
class ErrorReportAdmin(admin.ModelAdmin):
    list_display = ("concept_slug", "status", "created_at")
    list_filter = ("status",)
