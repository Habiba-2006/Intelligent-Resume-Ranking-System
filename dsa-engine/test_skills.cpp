
#include <iostream>
#include <string>
#include <vector>

#include "Trie.h"
#include "HashTable.h"

using namespace std;

int main() {

    Trie skillDictionary;
    HashTable candidateSkills;

    vector<string> knownSkills = {
        "C",
        "C++",
        "C#",
        ".NET",
        "Node.js",
        "Python",
        "JavaScript"
    };

    // Insert all known skills into Trie
    for (const string& skill : knownSkills) {
        skillDictionary.insert(skill);
    }

    // Candidate possesses only these skills
    candidateSkills.insert("C++");
    candidateSkills.insert("C#");
    candidateSkills.insert("Node.js");

    cout << "===================================\n";
    cout << "    TECHNICAL SKILL MATCHING TEST\n";
    cout << "===================================\n\n";

    vector<string> testSkills = {
        "C",
        "C++",
        "C#",
        ".NET",
        "Node.js",
        "Python",
        "JavaScript"
    };

    bool allPassed = true;

    for (const string& skill : testSkills) {

        bool recognized = skillDictionary.search(skill);
        bool possessed = candidateSkills.search(skill);

        cout << "Skill: " << skill << "\n";
        cout << "Recognized: "
             << (recognized ? "YES" : "NO") << "\n";
        cout << "Candidate has skill: "
             << (possessed ? "YES" : "NO") << "\n\n";

        bool expected = (
            skill == "C++" ||
            skill == "C#" ||
            skill == "Node.js"
        );

        if (!recognized || possessed != expected) {
            allPassed = false;
        }
    }

    // Check case-insensitive matching
    if (!skillDictionary.search("c++") ||
        !candidateSkills.search("NODE.JS")) {
        allPassed = false;
    }

    // Check that punctuation changes the skill
    if (candidateSkills.search("C") ||
        candidateSkills.search(".NET")) {
        allPassed = false;
    }

    cout << "===================================\n";
    cout << "FINAL TEST RESULT: "
         << (allPassed ? "PASSED" : "FAILED")
         << "\n";

    return allPassed ? 0 : 1;
}
