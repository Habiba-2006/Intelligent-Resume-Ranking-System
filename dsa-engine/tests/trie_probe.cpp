#include <iostream>
#include <string>
#include <vector>
#include <stdexcept>

#include "../Trie.h"

using namespace std;

// ==========================================
// HEXADECIMAL DECODING
// ==========================================

string decodeHex(const string& hex) {

    if (hex.length() % 2 != 0) {
        throw runtime_error(
            "Invalid hexadecimal input."
        );
    }

    string result;

    for (size_t i = 0; i < hex.length(); i += 2) {

        string byte = hex.substr(i, 2);

        size_t processed = 0;

        unsigned long value = stoul(
            byte,
            &processed,
            16
        );

        if (processed != 2 || value > 255) {
            throw runtime_error(
                "Invalid hexadecimal byte."
            );
        }

        result += static_cast<char>(value);
    }

    return result;
}

// ==========================================
// HEXADECIMAL ENCODING
// ==========================================

string encodeHex(const string& value) {

    const char* digits = "0123456789abcdef";

    string result;

    for (unsigned char ch : value) {

        result += digits[ch >> 4];

        result += digits[ch & 15];
    }

    return result;
}

// ==========================================
// SAFE INPUT READING
// ==========================================

string readLine() {

    string line;

    if (!getline(cin, line)) {
        throw runtime_error(
            "Unexpected end of input."
        );
    }

    return line;
}

int readCount() {

    string line = readLine();

    size_t processed = 0;

    int count = stoi(line, &processed);

    if (
        processed != line.length() ||
        count < 0 ||
        count > 30
    ) {
        throw runtime_error(
            "Invalid entry count."
        );
    }

    return count;
}

// ==========================================
// MAIN TESTING PROGRAM
// ==========================================

int main() {

    try {

        Trie trie;

        // Read dictionary size

        int dictionaryCount = readCount();

        // Insert dictionary entries

        for (
            int i = 0;
            i < dictionaryCount;
            i++
        ) {

            string skill = decodeHex(
                readLine()
            );

            trie.insert(skill);
        }

        // Read query count

        int queryCount = readCount();

        // Execute each query

        for (
            int i = 0;
            i < queryCount;
            i++
        ) {

            string query = decodeHex(
                readLine()
            );

            // Exact search

            bool exactResult = trie.search(query);

            // Prefix search

            bool prefixResult = trie.startsWith(query);

            // Autocomplete suggestions

            vector<string> suggestions =
                trie.getSuggestions(query);

            // Output exact search result

            cout << (
                exactResult ? 1 : 0
            ) << '\n';

            // Output prefix search result

            cout << (
                prefixResult ? 1 : 0
            ) << '\n';

            // Output suggestion count

            cout << suggestions.size() << '\n';

            // Output suggestions in C++ order

            for (
                const string& suggestion :
                suggestions
            ) {

                cout << encodeHex(suggestion)
                     << '\n';
            }
        }

        return 0;

    } catch (const exception& error) {

        cerr << error.what() << '\n';

        return 1;
    }
}