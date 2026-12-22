
import unittest

from backend.main import (
    CandidateData,
    JobData,
    RankingRequest,
    execute_ranking_engine,
)


class TestRankingEngine(unittest.TestCase):

    def make_candidate(self, candidate_id, name, skills, experience):
        return CandidateData(
            id=candidate_id,
            name=name,
            skills=skills,
            experience=experience,
            education="Bachelor"
        )

    def make_job(self):
        return JobData(
            title="Python Developer",
            requiredSkills=["Python", "SQL"],
            requiredExperience=2,
            requiredEducation="Bachelor"
        )

    def test_01_direct_cpp_ranking(self):
        request = RankingRequest(
            job=self.make_job(),
            candidates=[
                self.make_candidate(
                    1, "Ayesha Khan", ["Python", "SQL"], 2
                ),
                self.make_candidate(
                    2, "Ali Ahmed", ["Python"], 1
                )
            ],
            topK=2
        )

        result = execute_ranking_engine(request)

        self.assertEqual(result["totalCandidates"], 2)
        self.assertTrue(result["rankingConsistent"])

        ranking = result["fullRanking"]

        self.assertEqual(ranking[0]["name"], "Ayesha Khan")
        self.assertEqual(ranking[1]["name"], "Ali Ahmed")

        self.assertAlmostEqual(
            ranking[0]["score"], 100.0, places=2
        )
        self.assertAlmostEqual(
            ranking[1]["score"], 57.142857, places=4
        )

        self.assertEqual(len(result["topCandidates"]), 2)

        self.assertEqual(
            [candidate["id"] for candidate in ranking],
            [candidate["id"] for candidate in result["topCandidates"]]
        )

    def test_02_tied_scores_smaller_id_first(self):
        request = RankingRequest(
            job=self.make_job(),
            candidates=[
                self.make_candidate(
                    2, "Ayesha Khan", ["Python", "SQL"], 2
                ),
                self.make_candidate(
                    1, "Ali Ahmed", ["Python", "SQL"], 2
                )
            ],
            topK=1
        )

        result = execute_ranking_engine(request)
        ranking = result["fullRanking"]

        self.assertTrue(result["rankingConsistent"])

        self.assertEqual(
            [candidate["id"] for candidate in ranking],
            [1, 2]
        )

        self.assertEqual(ranking[0]["rank"], 1)
        self.assertEqual(ranking[1]["rank"], 1)

        self.assertAlmostEqual(ranking[0]["score"], 100.0)
        self.assertAlmostEqual(ranking[1]["score"], 100.0)

        self.assertEqual(len(result["topCandidates"]), 1)
        self.assertEqual(result["topCandidates"][0]["id"], 1)

    def test_03_top_k_consistency(self):
        request = RankingRequest(
            job=self.make_job(),
            candidates=[
                self.make_candidate(
                    3, "Candidate C", ["Python"], 1
                ),
                self.make_candidate(
                    1, "Candidate A", ["Python", "SQL"], 2
                ),
                self.make_candidate(
                    2, "Candidate B", ["Python", "SQL"], 2
                )
            ],
            topK=2
        )

        result = execute_ranking_engine(request)

        self.assertEqual(result["totalCandidates"], 3)
        self.assertTrue(result["rankingConsistent"])

        self.assertEqual(
            [candidate["id"] for candidate in result["fullRanking"]],
            [1, 2, 3]
        )

        self.assertEqual(
            [candidate["id"] for candidate in result["topCandidates"]],
            [1, 2]
        )

    def test_04_top_k_zero(self):
        request = RankingRequest(
            job=self.make_job(),
            candidates=[
                self.make_candidate(
                    1, "Ayesha Khan", ["Python", "SQL"], 2
                ),
                self.make_candidate(
                    2, "Ali Ahmed", ["Python"], 1
                )
            ],
            topK=0
        )

        result = execute_ranking_engine(request)

        self.assertEqual(result["totalCandidates"], 2)
        self.assertEqual(len(result["fullRanking"]), 2)
        self.assertEqual(result["topCandidates"], [])
        self.assertTrue(result["rankingConsistent"])

        self.assertEqual(
            result["fullRanking"][0]["id"], 1
        )

        self.assertAlmostEqual(
            result["fullRanking"][0]["score"],
            100.0,
            places=2
        )

        self.assertAlmostEqual(
            result["fullRanking"][1]["score"],
            57.142857,
            places=4
        )

    def test_05_duplicate_candidate_skills(self):
        request = RankingRequest(
            job=JobData(
                title="Python Developer",
                requiredSkills=["Python", "SQL"],
                requiredExperience=0,
                requiredEducation=""
            ),
            candidates=[
                self.make_candidate(
                    1,
                    "Ayesha Khan",
                    ["Python", "Python", "Python"],
                    0
                ),
                self.make_candidate(
                    2,
                    "Ali Ahmed",
                    ["Python", "SQL"],
                    0
                )
            ],
            topK=2
        )

        result = execute_ranking_engine(request)

        self.assertTrue(result["rankingConsistent"])

        ranking = result["fullRanking"]

        self.assertEqual(
            [candidate["id"] for candidate in ranking],
            [2, 1]
        )

        self.assertAlmostEqual(
            ranking[0]["breakdown"]["skills"],
            100.0
        )

        self.assertAlmostEqual(
            ranking[1]["breakdown"]["skills"],
            50.0
        )

        self.assertAlmostEqual(ranking[0]["score"], 100.0)
        self.assertAlmostEqual(ranking[1]["score"], 50.0)

    def test_06_duplicate_job_requirements(self):
        request = RankingRequest(
            job=JobData(
                title="Python Developer",
                requiredSkills=["Python", "Python", "SQL"],
                requiredExperience=0,
                requiredEducation=""
            ),
            candidates=[
                self.make_candidate(
                    1,
                    "Ayesha Khan",
                    ["Python"],
                    0
                ),
                self.make_candidate(
                    2,
                    "Ali Ahmed",
                    ["Python", "SQL"],
                    0
                )
            ],
            topK=2
        )

        result = execute_ranking_engine(request)

        self.assertTrue(result["rankingConsistent"])

        ranking = result["fullRanking"]

        self.assertEqual(
            [candidate["id"] for candidate in ranking],
            [2, 1]
        )

        self.assertAlmostEqual(
            ranking[0]["breakdown"]["skills"],
            100.0
        )

        self.assertAlmostEqual(
            ranking[1]["breakdown"]["skills"],
            50.0
        )

        self.assertAlmostEqual(ranking[0]["score"], 100.0)
        self.assertAlmostEqual(ranking[1]["score"], 50.0)


if __name__ == "__main__":
    unittest.main()
