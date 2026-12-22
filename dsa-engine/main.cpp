
#include <iostream>
#include <string>
#include <vector>
#include <cmath>
#include <exception>

#include "external/json.hpp"
#include "MergeSort.h"
#include "MaxHeap.h"

using namespace std;
using json = nlohmann::json;

// Convert JSON into a candidate
Candidate parseCandidate(const json& data) {

    Candidate candidate{};

    candidate.id = data.at("id").get<int>();
    candidate.name = data.value("name", string("Unknown"));

    candidate.skills =
        data.value("skills", vector<string>{});

    candidate.experience =
        data.value("experience", 0.0);

    candidate.education =
        data.value("education", string(""));

    candidate.projects =
        data.value("projects", vector<string>{});

    candidate.certifications =
        data.value("certifications", vector<string>{});

    candidate.additionalQualifications =
        data.value(
            "additionalQualifications",
            vector<string>{}
        );

    return candidate;
}

// Convert JSON into job requirements
Job parseJob(const json& data) {

    Job job{};

    job.title = data.value("title", string("Untitled Job"));

    job.requiredSkills =
        data.value("requiredSkills", vector<string>{});

    job.requiredExperience =
        data.value("requiredExperience", 0.0);

    job.requiredEducation =
        data.value("requiredEducation", string(""));

    job.preferredProjects =
        data.value("preferredProjects", vector<string>{});

    job.preferredCertifications =
        data.value("preferredCertifications", vector<string>{});

    job.additionalRequirements =
        data.value(
            "additionalRequirements",
            vector<string>{}
        );

    // Default weights are defined in Scoring.h
    if (data.contains("weights")) {

        const json& weights = data.at("weights");

        job.weights.skills =
            weights.value("skills", job.weights.skills);

        job.weights.experience =
            weights.value("experience", job.weights.experience);

        job.weights.projects =
            weights.value("projects", job.weights.projects);

        job.weights.education =
            weights.value("education", job.weights.education);

        job.weights.certifications =
            weights.value(
                "certifications",
                job.weights.certifications
            );

        job.weights.additionalRequirements =
            weights.value(
                "additionalRequirements",
                job.weights.additionalRequirements
            );
    }

    return job;
}

// Explain which required skills matched
json analyzeSkills(const Candidate& candidate, const Job& job) {

    HashTable candidateSkills;
    HashTable seenRequirements;

    for (const string& skill : candidate.skills) {
        candidateSkills.insert(normalizeText(skill));
    }

    json matched = json::array();
    json missing = json::array();

    for (const string& requiredSkill : job.requiredSkills) {

        string normalized = normalizeText(requiredSkill);

        if (normalized.empty()) {
            continue;
        }

        if (seenRequirements.search(normalized)) {
            continue;
        }

        seenRequirements.insert(normalized);

        if (candidateSkills.search(normalized)) {
            matched.push_back(requiredSkill);
        } else {
            missing.push_back(requiredSkill);
        }
    }

    return {
        {"matchedSkills", matched},
        {"missingSkills", missing},
        {"matchedCount", matched.size()},
        {"requiredCount", matched.size() + missing.size()}
    };
}

// Convert candidate results into JSON
json candidateToJson(
    const Candidate& candidate,
    int rank,
    const Job& job
) {

    return {
        {"id", candidate.id},
        {"name", candidate.name},
        {"rank", rank},
        {"score", candidate.score},

        {"breakdown", {
            {"skills", candidate.breakdown.skills},
            {"experience", candidate.breakdown.experience},
            {"projects", candidate.breakdown.projects},
            {"education", candidate.breakdown.education},
            {"certifications",
             candidate.breakdown.certifications},
            {"additionalRequirements",
             candidate.breakdown.additionalRequirements}
        }},

        {"skillAnalysis", analyzeSkills(candidate, job)}
    };
}

// Convert sorted candidates into dense ranking
// Example: 100, 100, 80, 70 -> ranks 1, 1, 2, 3
json buildRanking(
    const vector<Candidate>& candidates,
    const Job& job
) {

    json ranking = json::array();

    int displayedRank = 0;

    for (int i = 0; i < (int)candidates.size(); i++) {

        // Increase rank only when the score changes
        if (i == 0 ||
            fabs(candidates[i].score -
                 candidates[i - 1].score) > 0.000001) {

            displayedRank++;
        }

        ranking.push_back(
            candidateToJson(
                candidates[i],
                displayedRank,
                job
            )
        );
    }

    return ranking;
}

int main() {

    try {

        // Read one JSON request from standard input
        json request;
        cin >> request;

        Job job = parseJob(request.at("job"));

        vector<Candidate> candidates;

        for (const auto& item : request.at("candidates")) {
            candidates.push_back(parseCandidate(item));
        }

        // Build the Trie dictionary from supplied skills
        Trie skillDictionary;

        for (const string& skill : job.requiredSkills) {
            skillDictionary.insert(skill);
        }

        for (const Candidate& candidate : candidates) {
            for (const string& skill : candidate.skills) {
                skillDictionary.insert(skill);
            }
        }

        // Calculate candidate scores
        for (Candidate& candidate : candidates) {
            calculateScore(candidate, job, skillDictionary);
        }

        // Full ranking using Merge Sort
        vector<Candidate> sortedCandidates = candidates;

        if (!sortedCandidates.empty()) {
            mergeSort(
                sortedCandidates,
                0,
                (int)sortedCandidates.size() - 1
            );
        }

        // Top-K ranking using Max-Heap
        MaxHeap rankingHeap;

        for (const Candidate& candidate : candidates) {
            rankingHeap.insert(candidate);
        }

        int topK = request.value("topK", 3);

        if (topK < 0) {
            topK = 0;
        }

        vector<Candidate> topCandidates =
            rankingHeap.getTopK(topK);

        // Verify both ranking algorithms agree
        bool consistent = true;

        for (int i = 0; i < (int)topCandidates.size(); i++) {

            if (topCandidates[i].id != sortedCandidates[i].id) {
                consistent = false;
                break;
            }
        }

        json response = {
            {"jobTitle", job.title},
            {"totalCandidates", candidates.size()},
            {"fullRanking", buildRanking(sortedCandidates, job)},
            {"topCandidates", buildRanking(topCandidates, job)},
            {"rankingConsistent", consistent}
        };

        cout << response.dump(2) << endl;

        return 0;

    }
    catch (const exception& error) {

        json response = {
            {"error", error.what()}
        };

        cerr << response.dump() << endl;

        return 1;
    }
}
