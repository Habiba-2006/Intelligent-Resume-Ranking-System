
#ifndef TRIE_H
#define TRIE_H

#include <string>
#include <vector>
#include <algorithm>
#include <cctype>

using namespace std;

class Trie {

private:

    static const int CHAR_COUNT = 128;

    struct TrieNode {
        TrieNode* children[CHAR_COUNT];
        bool isEnd;

        TrieNode() {
            isEnd = false;

            for (int i = 0; i < CHAR_COUNT; i++) {
                children[i] = nullptr;
            }
        }
    };

    TrieNode* root;

    // Convert uppercase letters to lowercase
    // Preserve punctuation in technical skill names
    string normalize(string skill) {

        string result = "";

        for (unsigned char ch : skill) {

            if (ch < CHAR_COUNT) {
                result += (char)tolower(ch);
            }
        }

        // Remove leading and trailing whitespace
        size_t first = result.find_first_not_of(" \t\n\r");

        if (first == string::npos) {
            return "";
        }

        size_t last = result.find_last_not_of(" \t\n\r");

        return result.substr(first, last - first + 1);
    }

    // Recursively release allocated memory
    void clear(TrieNode* node) {

        if (node == nullptr) {
            return;
        }

        for (int i = 0; i < CHAR_COUNT; i++) {
            clear(node->children[i]);
        }

        delete node;
    }

    // Collect words matching a prefix
    void collectWords(
        TrieNode* node,
        string current,
        vector<string>& results
    ) {

        if (node == nullptr) {
            return;
        }

        if (node->isEnd) {
            results.push_back(current);
        }

        for (int i = 0; i < CHAR_COUNT; i++) {

            if (node->children[i] != nullptr) {

                collectWords(
                    node->children[i],
                    current + (char)i,
                    results
                );
            }
        }
    }

public:

    Trie() {
        root = new TrieNode();
    }

    // Prevent accidental shallow copying
    Trie(const Trie&) = delete;
    Trie& operator=(const Trie&) = delete;

    ~Trie() {
        clear(root);
    }

    // Insert a skill
    void insert(string skill) {

        skill = normalize(skill);

        if (skill.empty()) {
            return;
        }

        TrieNode* current = root;

        for (unsigned char ch : skill) {

            int index = (int)ch;

            if (current->children[index] == nullptr) {
                current->children[index] = new TrieNode();
            }

            current = current->children[index];
        }

        current->isEnd = true;
    }

    // Search for an exact skill
    bool search(string skill) {

        skill = normalize(skill);

        if (skill.empty()) {
            return false;
        }

        TrieNode* current = root;

        for (unsigned char ch : skill) {

            int index = (int)ch;

            if (current->children[index] == nullptr) {
                return false;
            }

            current = current->children[index];
        }

        return current->isEnd;
    }

    // Check whether a prefix exists
    bool startsWith(string prefix) {

        prefix = normalize(prefix);

        if (prefix.empty()) {
            return false;
        }

        TrieNode* current = root;

        for (unsigned char ch : prefix) {

            int index = (int)ch;

            if (current->children[index] == nullptr) {
                return false;
            }

            current = current->children[index];
        }

        return true;
    }

    // Return skills matching a prefix
    vector<string> getSuggestions(string prefix) {

        vector<string> suggestions;

        prefix = normalize(prefix);

        if (prefix.empty()) {
            return suggestions;
        }

        TrieNode* current = root;

        for (unsigned char ch : prefix) {

            int index = (int)ch;

            if (current->children[index] == nullptr) {
                return suggestions;
            }

            current = current->children[index];
        }

        collectWords(current, prefix, suggestions);

        return suggestions;
    }
};

#endif
