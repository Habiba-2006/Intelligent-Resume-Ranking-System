
#ifndef HASH_TABLE_H
#define HASH_TABLE_H

#include <string>
#include <vector>
#include <algorithm>
#include <cctype>

using namespace std;

class HashTable {

private:

    static const int SIZE = 101;

    vector<string> table[SIZE];

    // Normalize skill names consistently with Trie
    string normalize(string value) {

        string result = "";

        for (unsigned char ch : value) {

            if (ch < 128) {
                result += (char)tolower(ch);
            }
        }

        size_t first = result.find_first_not_of(" \t\n\r");

        if (first == string::npos) {
            return "";
        }

        size_t last = result.find_last_not_of(" \t\n\r");

        return result.substr(first, last - first + 1);
    }

    // Custom polynomial hash function
    int hashFunction(const string& value) {

        unsigned long long hash = 0;

        for (unsigned char ch : value) {
            hash = (hash * 31 + ch) % SIZE;
        }

        return (int)hash;
    }

public:

    // Insert an item into the hash table
    void insert(string value) {

        value = normalize(value);

        if (value.empty()) {
            return;
        }

        int index = hashFunction(value);

        // Prevent duplicate entries
        for (const string& existing : table[index]) {
            if (existing == value) {
                return;
            }
        }

        table[index].push_back(value);
    }

    // Search for an exact item
    bool search(string value) {

        value = normalize(value);

        if (value.empty()) {
            return false;
        }

        int index = hashFunction(value);

        for (const string& existing : table[index]) {
            if (existing == value) {
                return true;
            }
        }

        return false;
    }
};

#endif
