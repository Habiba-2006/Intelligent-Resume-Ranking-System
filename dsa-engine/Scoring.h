
#ifndef SCORING_H
#define SCORING_H

#include <string>
#include <vector>
#include <algorithm>
#include <cctype>
#include <cmath>
#include <stdexcept>

#include "HashTable.h"
#include "Trie.h"

using namespace std;


// ---------------------------------------
// SCORING WEIGHTS
// ---------------------------------------

struct ScoreWeights {
    double skills = 35;
    double experience = 25;
    double projects = 20;
    double education = 10;
    double certifications = 5;
    double additionalRequirements = 5;
};


// -1 means category was not evaluated
struct ScoreBreakdown {
    double skills = -1;
    double experience = -1;
    double projects = -1;
    double education = -1;
    double certifications = -1;
    double additionalRequirements = -1;
};


// ---------------------------------------
// CANDIDATE DATA
// ---------------------------------------

struct Candidate {
    int id;
    string name;
    vector<string> skills;
    double experience;
    string education;
    double score;

    vector<string> projects;
    vector<string> certifications;
    vector<string> additionalQualifications;

    ScoreBreakdown breakdown;
};


// ---------------------------------------
// JOB DATA
// ---------------------------------------

struct Job {
    string title;
    vector<string> requiredSkills;
    double requiredExperience;
    string requiredEducation;

    vector<string> preferredProjects;
    vector<string> preferredCertifications;
    vector<string> additionalRequirements;

    ScoreWeights weights;
};


// ---------------------------------------
// TEXT NORMALIZATION
// ---------------------------------------

string normalizeText(string value) {

    transform(
        value.begin(),
        value.end(),
        value.begin(),
        [](unsigned char c) {
            return (char)tolower(c);
        }
    );

    size_t first = value.find_first_not_of(" \t\n\r");

    if (first == string::npos) {
        return "";
    }

    size_t last = value.find_last_not_of(" \t\n\r");

    return value.substr(first, last - first + 1);
}


// ---------------------------------------
// EXTRACT TITLE BEFORE | SEPARATOR
// ---------------------------------------

string extractTitle(const string& value) {

    size_t separator = value.find('|');

    if (separator == string::npos) {
        return normalizeText(value);
    }

    return normalizeText(
        value.substr(0, separator)
    );
}


// ---------------------------------------
// CHECK FOR USABLE REQUIREMENTS
// ---------------------------------------

bool hasRequirements(const vector<string>& items) {

    for (const string& item : items) {

        if (!normalizeText(item).empty()) {
            return true;
        }
    }

    return false;
}


// ---------------------------------------
// EXACT MATCHING USING HASH TABLE
// ---------------------------------------

double matchPercentage(
    const vector<string>& candidateItems,
    const vector<string>& requiredItems
) {

    HashTable candidateTable;
    HashTable seenRequirements;

    for (const string& item : candidateItems) {
        candidateTable.insert(item);
    }

    int total = 0;
    int matched = 0;

    for (const string& item : requiredItems) {

        string normalized = normalizeText(item);

        if (normalized.empty()) {
            continue;
        }

        if (seenRequirements.search(normalized)) {
            continue;
        }

        seenRequirements.insert(normalized);
        total++;

        if (candidateTable.search(normalized)) {
            matched++;
        }
    }

    if (total == 0) {
        return -1;
    }

    return (double)matched / total * 100.0;
}


// ---------------------------------------
// TITLE MATCHING USING HASH TABLE
// ---------------------------------------

double matchTitlePercentage(
    const vector<string>& candidateItems,
    const vector<string>& requiredItems
) {

    vector<string> candidateTitles;
    vector<string> requiredTitles;

    // Extract titles from candidate entries.
    for (const string& item : candidateItems) {

        string title = extractTitle(item);

        if (!title.empty()) {
            candidateTitles.push_back(title);
        }
    }

    // Extract titles from job requirements.
    for (const string& item : requiredItems) {

        string title = extractTitle(item);

        if (!title.empty()) {
            requiredTitles.push_back(title);
        }
    }

    // Reuse our existing hash-table algorithm.
    return matchPercentage(
        candidateTitles,
        requiredTitles
    );
}


// ---------------------------------------
// EDUCATION LEVEL
// ---------------------------------------


// ---------------------------------------
// PROJECT TITLE AND ALIAS MATCHING
// ---------------------------------------

double matchProjectPercentage(
    const vector<string>& candidateItems,
    const vector<string>& requiredItems
) {
    vector<string> candidateTitles;
    vector<string> requiredTitles;

    for (const string& item : candidateItems) {

        string title = extractTitle(item);

        if (title.empty()) {
            continue;
        }

        candidateTitles.push_back(title);

        size_t separator = string::npos;

        for (const string& delimiter : {
            string(" - "),
            string(" \xE2\x80\x93 "),
            string(" \xE2\x80\x94 ")
        }) {
            size_t found = title.find(delimiter);

            if (found != string::npos &&
                (separator == string::npos ||
                 found < separator)) {
                separator = found;
            }
        }

        if (separator != string::npos) {

            string alias = normalizeText(
                title.substr(0, separator)
            );

            if (!alias.empty()) {
                candidateTitles.push_back(alias);
            }
        }
    }

    for (const string& item : requiredItems) {

        string title = extractTitle(item);

        if (!title.empty()) {
            requiredTitles.push_back(title);
        }
    }

    return matchPercentage(
        candidateTitles,
        requiredTitles
    );
}

int degreeLevel(const string& education) {

    string degree = normalizeText(education);

    if (
        degree.find("phd") != string::npos ||
        degree.find("doctorate") != string::npos
    ) {
        return 4;
    }

    if (
        degree.find("master") != string::npos ||
        degree.find("msc") != string::npos
    ) {
        return 3;
    }

    if (
        degree.find("bachelor") != string::npos ||
        degree.find("bsc") != string::npos ||
        degree.find("bs ") != string::npos
    ) {
        return 2;
    }

    if (degree.find("diploma") != string::npos) {
        return 1;
    }

    return 0;
}


// ---------------------------------------
// EDUCATION MATCHING
// ---------------------------------------

double educationMatch(
    const string& candidateEducation,
    const string& requiredEducation
) {

    if (normalizeText(requiredEducation).empty()) {
        return -1;
    }

    if (
        normalizeText(candidateEducation) ==
        normalizeText(requiredEducation)
    ) {
        return 100;
    }

    int candidateRank = degreeLevel(
        candidateEducation
    );

    int requiredRank = degreeLevel(
        requiredEducation
    );

    if (
        candidateRank > 0 &&
        requiredRank > 0 &&
        candidateRank >= requiredRank
    ) {
        return 100;
    }

    return 0;
}


// ---------------------------------------
// MAIN WEIGHTED SCORING FUNCTION
// ---------------------------------------

double calculateScore(
    Candidate& candidate,
    const Job& job,
    Trie& skillDictionary
) {

    const ScoreWeights& w = job.weights;

    vector<double> weights = {
        w.skills,
        w.experience,
        w.projects,
        w.education,
        w.certifications,
        w.additionalRequirements
    };

    // Validate scoring weights.
    for (double weight : weights) {

        if (!isfinite(weight) || weight < 0) {

            throw invalid_argument(
                "Scoring weights must be finite "
                "and non-negative."
            );
        }
    }

    // Validate experience values.
    if (
        !isfinite(candidate.experience) ||
        candidate.experience < 0 ||
        !isfinite(job.requiredExperience) ||
        job.requiredExperience < 0
    ) {

        throw invalid_argument(
            "Experience values must be finite "
            "and non-negative."
        );
    }

    // Reset previous category scores.
    candidate.breakdown = ScoreBreakdown{};


    // -----------------------------------
    // SKILL RECOGNITION USING TRIE
    // -----------------------------------

    vector<string> recognizedSkills;

    for (const string& skill : candidate.skills) {

        if (skillDictionary.search(skill)) {
            recognizedSkills.push_back(skill);
        }
    }


    // -----------------------------------
    // SKILLS
    // -----------------------------------

    if (hasRequirements(job.requiredSkills)) {

        candidate.breakdown.skills = matchPercentage(
            recognizedSkills,
            job.requiredSkills
        );
    }


    // -----------------------------------
    // EXPERIENCE
    // -----------------------------------

    if (job.requiredExperience > 0) {

        candidate.breakdown.experience = min(
            100.0,
            candidate.experience /
            job.requiredExperience * 100.0
        );
    }


    // -----------------------------------
    // PROJECTS
    // -----------------------------------

    if (hasRequirements(job.preferredProjects)) {

        candidate.breakdown.projects =
            matchProjectPercentage(
                candidate.projects,
                job.preferredProjects
            );
    }


    // -----------------------------------
    // EDUCATION
    // -----------------------------------

    if (!normalizeText(job.requiredEducation).empty()) {

        candidate.breakdown.education =
            educationMatch(
                candidate.education,
                job.requiredEducation
            );
    }


    // -----------------------------------
    // CERTIFICATIONS
    // -----------------------------------

    if (hasRequirements(job.preferredCertifications)) {

        candidate.breakdown.certifications =
            matchTitlePercentage(
                candidate.certifications,
                job.preferredCertifications
            );
    }


    // -----------------------------------
    // ADDITIONAL REQUIREMENTS
    // -----------------------------------

    if (hasRequirements(job.additionalRequirements)) {

        candidate.breakdown.additionalRequirements =
            matchPercentage(
                candidate.additionalQualifications,
                job.additionalRequirements
            );
    }


    // -----------------------------------
    // WEIGHTED SCORE CALCULATION
    // -----------------------------------

    double weightedScore = 0;
    double activeWeight = 0;

    auto addCategory = [&](double score, double weight) {

        if (score >= 0 && weight > 0) {

            weightedScore += score * weight;
            activeWeight += weight;
        }
    };

    addCategory(
        candidate.breakdown.skills,
        w.skills
    );

    addCategory(
        candidate.breakdown.experience,
        w.experience
    );

    addCategory(
        candidate.breakdown.projects,
        w.projects
    );

    addCategory(
        candidate.breakdown.education,
        w.education
    );

    addCategory(
        candidate.breakdown.certifications,
        w.certifications
    );

    addCategory(
        candidate.breakdown.additionalRequirements,
        w.additionalRequirements
    );


    // Normalize by active category weights.
    if (activeWeight <= 0) {

        candidate.score = 0;

    } else {

        candidate.score =
            weightedScore / activeWeight;
    }

    return candidate.score;
}

#endif
