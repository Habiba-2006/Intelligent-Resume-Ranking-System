
import io
import json
import unittest

from unittest.mock import patch

from fastapi.testclient import TestClient

from backend.main import app


class TestRankingAPI(unittest.TestCase):

    def setUp(self):
        self.client = TestClient(app)

    def test_01_unknown_experience_metadata(self):
        """
        Unknown experience must remain identifiable
        in the API response.

        The ranking must be marked provisional when
        experience is required but cannot be verified.
        """

        resume_text = """
AYESHA KHAN
TECHNICAL SKILLS
Python, SQL
EDUCATION
BS Computer Science
"""

        job = {
            "title": "Python Developer",
            "requiredSkills": ["Python"],
            "requiredExperience": 2,
            "requiredEducation": "Bachelor"
        }

        def fake_ranking_engine(request):
            candidate = request.candidates[0]

            ranked_candidate = {
                "id": candidate.id,
                "name": candidate.name,
                "rank": 1,
                "score": 50.0,
                "breakdown": {
                    "skills": 100,
                    "experience": 0,
                    "projects": -1,
                    "education": 100,
                    "certifications": -1,
                    "additionalRequirements": -1
                }
            }

            return {
                "jobTitle": request.job.title,
                "totalCandidates": 1,
                "fullRanking": [
                    ranked_candidate.copy()
                ],
                "topCandidates": [
                    ranked_candidate.copy()
                ],
                "rankingConsistent": True
            }

        with patch(
            "backend.main.extract_resume_text",
            return_value={
                "filename": "unknown_experience.pdf",
                "fileType": ".pdf",
                "characterCount": len(resume_text),
                "extractedText": resume_text
            }
        ), patch(
            "backend.main.execute_ranking_engine",
            side_effect=fake_ranking_engine
        ):

            response = self.client.post(
                "/rank-uploaded-resumes",
                data={
                    "job": json.dumps(job),
                    "topK": "1"
                },
                files=[
                    (
                        "files",
                        (
                            "unknown_experience.pdf",
                            io.BytesIO(b"test resume"),
                            "application/pdf"
                        )
                    )
                ]
            )

        self.assertEqual(
            response.status_code,
            200,
            response.text
        )

        result = response.json()

        self.assertEqual(
            result["uploadedResumes"],
            1
        )

        # -----------------------------------
        # ORIGINAL EXPERIENCE INFORMATION
        # -----------------------------------

        metadata = result["candidateMetadata"][0]

        self.assertTrue(
            metadata["experienceUnknown"]
        )

        self.assertIsNone(
            metadata["originalExperience"]
        )

        self.assertEqual(
            metadata["experienceUsedForScoring"],
            0.0
        )

        self.assertEqual(
            metadata["experienceSource"],
            "unknown"
        )

        # -----------------------------------
        # NEW VERIFICATION INDICATORS
        # -----------------------------------

        self.assertTrue(
            metadata["requiresExperienceVerification"]
        )

        self.assertTrue(
            result["rankingProvisional"]
        )

        # -----------------------------------
        # RANKING METADATA
        # -----------------------------------

        ranked_candidate = (
            result["ranking"]["fullRanking"][0]
        )

        self.assertTrue(
            ranked_candidate["resumeMetadata"][
                "experienceUnknown"
            ]
        )

        self.assertTrue(
            ranked_candidate["resumeMetadata"][
                "requiresExperienceVerification"
            ]
        )

        self.assertEqual(
            ranked_candidate["breakdown"]["experience"],
            0
        )

        self.assertTrue(
            result["ranking"]["rankingConsistent"]
        )


if __name__ == "__main__":
    unittest.main()
