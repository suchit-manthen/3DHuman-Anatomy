import json
import time
from django.core.management import call_command
from django.test import Client, TestCase

from anatomy.models import StructureConcept, StructureInstance


class AnatomyScaleApiTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_anatomy", verbosity=0)

    def test_bulk_seed_ingests_full_real_glb_catalog(self):
        self.assertGreaterEqual(StructureConcept.objects.count(), 1800)
        self.assertGreaterEqual(StructureInstance.objects.count(), 3500)

    def test_paginated_structures_and_fast_search(self):
        client = Client(HTTP_HOST="localhost")
        res = client.get("/api/v1/structures?system=skeletal&limit=25&offset=0")
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertIn("items", body)
        self.assertIn("total", body)
        self.assertEqual(len(body["items"]), 25)

        t0 = time.perf_counter()
        sres = client.get("/api/v1/search?q=femur&limit=10")
        elapsed_ms = (time.perf_counter() - t0) * 1000
        self.assertEqual(sres.status_code, 200)
        hits = sres.json()
        self.assertTrue(any("femur" in h["slug"] for h in hits))
        self.assertLess(elapsed_ms, 250, f"Search too slow: {elapsed_ms:.1f}ms")

    def test_quiz_submit_grades_real_organ_ids(self):
        client = Client(HTTP_HOST="localhost")
        res = client.post(
            "/api/v1/quizzes/core-skeletal-1/submit",
            data=json.dumps({"answers": {"q-pin-femur-r": "femur_r", "q-pin-mandible": "mandible"}}),
            content_type="application/json",
        )
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["score"], 2)
        self.assertEqual(data["max_score"], 2)
