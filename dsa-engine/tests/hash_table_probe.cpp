#include <iostream>
#include <string>
#include <stdexcept>
#include "../HashTable.h"

using namespace std;

// Decode hexadecimal input to preserve whitespace,
// empty strings and UTF-8 characters during testing.

string decodeHex(const string& hex) {
    if (hex.length() % 2 != 0) {
        throw runtime_error("Invalid hexadecimal input");
    }

    string result;

    for (size_t i = 0; i < hex.length(); i += 2) {
        unsigned int value = stoul(
            hex.substr(i, 2),
            nullptr,
            16
        );

        result += static_cast<char>(value);
    }

    return result;
}

int main() {
    try {
        HashTable table;

        string line;

        if (!getline(cin, line)) {
            return 1;
        }

        int candidateCount = stoi(line);

        if (candidateCount < 0 || candidateCount > 30) {
            return 1;
        }

        // Insert candidate skills.

        for (int i = 0; i < candidateCount; i++) {
            if (!getline(cin, line)) {
                return 1;
            }

            table.insert(decodeHex(line));
        }

        if (!getline(cin, line)) {
            return 1;
        }

        int queryCount = stoi(line);

        if (queryCount < 0 || queryCount > 30) {
            return 1;
        }

        // Search required skills using the actual
        // production C++ HashTable implementation.

        for (int i = 0; i < queryCount; i++) {
            if (!getline(cin, line)) {
                return 1;
            }

            string skill = decodeHex(line);

            cout << (table.search(skill) ? "1" : "0")
                 << "\n";
        }

        return 0;

    } catch (const exception& error) {
        cerr << error.what() << endl;
        return 1;
    }
}